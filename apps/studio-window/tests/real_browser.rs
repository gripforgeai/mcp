//! One window of a real Chrome or Chromium, on a page of this computer that tries to get out. It needs a
//! screen, so it only runs when asked: `cargo test --test real_browser -- --ignored --nocapture`.

mod support;

use std::io::{BufRead, BufReader};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use support::{Home, Server, check, respond, start};

/// Each attempt leaves the page in place, and the last one asks for a file that is allowed.
const PAGE: &str = r#"<!doctype html><title>Test page</title><h1>GripForge</h1>
<iframe src="OTHER/frame"></iframe>
<script>
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const click = (values) => {
	const link = Object.assign(document.createElement('a'), values)
	document.body.append(link)
	link.click()
}
onload = async () => {
	while (!(await (await fetch('/ready')).text()).startsWith('yes')) await wait(100)
	location.href = 'OTHER/navigation?token=SECRET'
	await wait(500)
	location.href = '/redirect'
	await wait(500)
	window.open('OTHER/window')
	await wait(500)
	window.open('/same-origin-window')
	await wait(500)
	click({ href: 'OTHER/link', target: '_blank' })
	await wait(500)
	click({ href: 'OTHER/file', download: 'other.bin' })
	await wait(500)
	click({ href: URL.createObjectURL(new Blob(['content'])), download: 'model.glb' })
	await wait(1000)
	fetch('/still-here')
}
</script>"#;

#[test]
#[ignore = "opens a real window"]
fn a_real_browser_stays_where_it_is_told() {
	let other = Server::start(|_, stream| respond(stream, "200 OK", b"other"));
	let (page, elsewhere) = (PAGE.replace("OTHER", &other.origin), other.origin.clone());
	let ready = Arc::new(AtomicBool::new(false));
	let is_ready = ready.clone();
	let server = Server::start(move |request, stream| {
		if request.path == "/redirect" {
			respond(
				stream,
				&format!("302 Found\r\nLocation: {elsewhere}/redirected"),
				b"",
			);
		} else if request.path == "/ready" {
			let answer: &[u8] = if is_ready.load(Ordering::SeqCst) {
				b"yes"
			} else {
				b"no"
			};
			respond(stream, "200 OK", answer);
		} else {
			respond(stream, "200 OK\r\nContent-Type: text/html", page.as_bytes());
		}
	});
	let home = Home::new();
	let folder = home.path().join("saved");
	let origin = server.origin.as_str();
	let mut args = vec![
		"open",
		"--url-stdin",
		"--close-with-stdin",
		"--allow-local-origin",
		origin,
	];
	args.extend([
		"--download-dir",
		folder.to_str().unwrap(),
		"--size",
		"640x480",
	]);
	let gpu = std::env::var("studio_window_gpu").unwrap_or("auto".into());
	args.extend(["--gpu", &gpu]);
	// A page only opens a window after a click. Without that rule of the browser, ours is what is tested.
	let eager = cfg!(unix).then(|| eager_browser(&home));
	if let Some(path) = &eager {
		args.extend(["--browser-path", path]);
	}
	let mut command = home.command(&args);
	let trace = home.path().join("trace");
	command.env("studio_window_trace", &trace);
	let mut child = start(command, &format!("{origin}/embed?token=SECRET\n"));

	let stop = child.stdin.take();
	let paths = server.paths.clone();
	let closing = std::thread::spawn(move || {
		// Bounded by the time that the continuous integration gives to the job.
		for _ in 0..600 {
			if paths
				.lock()
				.unwrap()
				.iter()
				.any(|path| path == "/still-here")
			{
				break;
			}
			std::thread::sleep(std::time::Duration::from_millis(100));
		}
		drop(stop);
	});
	let mut events = Vec::new();
	let mut leaks = Vec::new();
	for line in BufReader::new(child.stdout.take().unwrap())
		.lines()
		.map_while(Result::ok)
	{
		println!("{line}");
		let event = check(&line);
		assert!(!line.contains("SECRET"));
		if event["type"] == "loaded" {
			leaks = command_lines_with("SECRET");
			ready.store(true, Ordering::SeqCst);
		}
		events.push(event);
	}
	closing.join().unwrap();
	let status = child.wait().unwrap();
	println!("other origin received: {:?}", other.paths());
	println!("exit code: {status}, profiles left: {}", home.profiles());

	let of = |name: &str| {
		events
			.iter()
			.filter(|event| event["type"] == name)
			.collect::<Vec<_>>()
	};
	if of("loaded").is_empty() {
		println!("page asked for: {:?}", server.paths());
		println!("{}", std::fs::read_to_string(&trace).unwrap());
	}
	assert!(status.success());
	assert_eq!(leaks, Vec::<String>::new());
	assert_eq!(of("opened").len(), 1);
	assert_eq!(of("loaded")[0]["http_status"], 200);
	assert_eq!(of("closed")[0]["by"], "caller");
	assert!(
		server.paths().contains(&"/still-here".to_string()),
		"the page is still in place"
	);
	assert_eq!(
		other.paths(),
		Vec::<String>::new(),
		"nothing reached the other origin"
	);
	assert!(!server.paths().contains(&"/same-origin-window".to_string()));
	for what in ["navigation", "frame", "window"] {
		if what == "window" && eager.is_none() {
			continue;
		}
		assert!(
			of("refused").iter().any(|event| event["what"] == what),
			"{what}"
		);
	}
	assert_eq!(
		std::fs::read_to_string(folder.join("model.glb")).unwrap(),
		"content"
	);
	assert_eq!(std::fs::read_dir(&folder).unwrap().count(), 1);
	assert_eq!(home.profiles(), 0);
	assert_eq!(
		command_lines_with(home.path().to_str().unwrap()),
		Vec::<String>::new()
	);
}

/// The browser of this computer, started with one more option.
fn eager_browser(home: &Home) -> String {
	let outcome = support::run(home.command(&["doctor"]), "");
	let browser = outcome.events[0]["browser"]["selected"]["path"]
		.as_str()
		.expect("a browser");
	let script = home.path().join("browser");
	let text = format!("#!/bin/sh\nexec '{browser}' --disable-popup-blocking \"$@\"\n");
	std::fs::write(&script, text).unwrap();
	#[cfg(unix)]
	{
		use std::os::unix::fs::PermissionsExt;
		std::fs::set_permissions(&script, std::fs::Permissions::from_mode(0o700)).unwrap();
	}
	script.to_str().unwrap().to_string()
}

/// The processes whose arguments hold this text. Only read on Linux.
fn command_lines_with(text: &str) -> Vec<String> {
	std::fs::read_dir("/proc")
		.into_iter()
		.flatten()
		.flatten()
		.filter_map(|entry| std::fs::read(entry.path().join("cmdline")).ok())
		.map(|bytes| String::from_utf8_lossy(&bytes).replace('\0', " "))
		.filter(|line| line.contains(text))
		.collect()
}

#[test]
#[ignore = "opens a real window"]
fn doctor_reads_the_real_card() {
	let outcome = support::run(Home::new().command(&["doctor", "--probe"]), "");
	println!("{}", outcome.text);
	assert_eq!(outcome.events[0]["ready"], true);
	assert!(outcome.events[0]["probe"].is_object());
}
