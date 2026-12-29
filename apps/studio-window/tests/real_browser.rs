//! One window of a real Chrome or Chromium, on a page of this computer that tries to get out. It needs a
//! screen, so it only runs when asked: `cargo test --test real_browser -- --ignored --nocapture`.

mod support;

use std::io::{BufRead, BufReader};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use support::{Home, Server, check, respond, start};

/// Each attempt leaves the page in place. It has no title at first, and then gives itself one.
const PAGE: &str = r#"<!doctype html><h1>GripForge</h1>
<iframe src="OTHER/frame"></iframe>
<iframe src="FRIEND/frame"></iframe>
<script>
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const click = (values) => {
	const link = Object.assign(document.createElement('a'), values)
	document.body.append(link)
	link.click()
}
onload = async () => {
	while (!(await (await fetch('/ready')).text()).startsWith('yes')) await wait(100)
	await fetch('/title?' + encodeURIComponent(document.title))
	document.head.append(Object.assign(document.createElement('title'), { textContent: 'Mine' }))
	await wait(500)
	await fetch('/title?' + encodeURIComponent(document.title))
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
	click({ href: 'mailto:SECRET' })
	await wait(500)
	click({ href: 'mailto:SECRET', target: '_blank' })
	await wait(500)
	location.href = 'mailto:SECRET'
	await wait(500)
	fetch('/still-here')
}
</script>"#;

/// An admitted frame of another site, which the browser runs in another process.
const FRAME: &str =
	"<!doctype html><script>onload = () => { location.href = 'tel:SECRET' }</script>";

#[test]
#[ignore = "opens a real window"]
fn a_real_browser_stays_where_it_is_told() {
	let other = Server::start(|_, stream| respond(stream, "200 OK", b"other"));
	let html = "200 OK\r\nContent-Type: text/html";
	let friend = Server::start(move |_, stream| respond(stream, html, FRAME.as_bytes()));
	let friend_origin = friend.origin.replace("127.0.0.1", "localhost");
	let page = PAGE
		.replace("OTHER", &other.origin)
		.replace("FRIEND", &friend_origin);
	let elsewhere = other.origin.clone();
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
			respond(stream, html, page.as_bytes());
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
		"--allow-local-origin",
		&friend_origin,
	];
	args.extend([
		"--download-dir",
		folder.to_str().unwrap(),
		"--size",
		"640x480",
	]);
	let gpu = gpu();
	args.extend(["--gpu", &gpu]);
	// A page only opens a window after a click. Without that rule of the browser, ours is what is tested.
	let eager = cfg!(unix).then(|| eager_browser(&home));
	if let Some(path) = &eager {
		args.extend(["--browser-path", path]);
	}
	let mut command = home.command(&args);
	let trace = home.path().join("trace");
	command.env("STUDIO_WINDOW_TRACE", &trace);
	let called = watch_openers(&home, &mut command);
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
	let is_there = server.paths().contains(&"/still-here".to_string());
	if of("loaded").is_empty() || !is_there {
		println!("page asked for: {:?}", server.paths());
		println!("{}", std::fs::read_to_string(&trace).unwrap());
	}
	assert!(status.success());
	assert_eq!(leaks, Vec::<String>::new());
	assert_eq!(of("opened").len(), 1);
	assert_eq!(of("loaded")[0]["http_status"], 200);
	assert_eq!(of("closed")[0]["by"], "caller");
	assert!(is_there, "the page is still in place");
	assert_eq!(
		other.paths(),
		Vec::<String>::new(),
		"nothing reached the other origin"
	);
	assert!(!server.paths().contains(&"/same-origin-window".to_string()));
	for what in ["navigation", "frame", "window", "application"] {
		if what == "window" && eager.is_none() {
			continue;
		}
		assert!(
			of("refused").iter().any(|event| event["what"] == what),
			"{what}"
		);
	}
	for link in ["mailto:", "tel:"] {
		assert!(
			of("refused").iter().any(|event| event["origin"] == link),
			"{link}"
		);
	}
	assert!(!called.exists(), "an application was opened");
	let titles: Vec<_> = server
		.paths()
		.into_iter()
		.filter(|path| path.starts_with("/title"))
		.collect();
	assert_eq!(titles, ["/title?GripForge", "/title?Mine"]);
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

/// Opens a page that asks for `/done` once it has done all it had to, and closes the window.
fn visit(
	home: &Home,
	server: &Server,
	args: &[&str],
	variables: &[(&str, &str)],
) -> support::Outcome {
	let gpu = gpu();
	let mut all = vec!["open", "--url-stdin", "--close-with-stdin", "--gpu", &gpu];
	all.extend(args);
	let mut command = home.command(&all);
	command.envs(variables.iter().copied());
	let mut child = start(command, &format!("{}/embed\n", server.origin));
	let stop = child.stdin.take();
	let paths = server.paths.clone();
	let closing = std::thread::spawn(move || {
		for _ in 0..200 {
			if paths.lock().unwrap().iter().any(|path| path == "/done") {
				break;
			}
			std::thread::sleep(std::time::Duration::from_millis(100));
		}
		drop(stop);
	});
	let outcome = support::read(child.wait_with_output().unwrap());
	closing.join().unwrap();
	println!("{}\nasked for: {:?}", outcome.text, server.paths());
	outcome
}

/// A worker that never starts leaves a page waiting for ever, without any error.
#[test]
#[ignore = "opens a real window"]
fn the_workers_of_a_page_run() {
	const PAGE: &str = r#"<!doctype html><script>
new Worker('/worker.js').onmessage = () => fetch('/done')
</script>"#;
	const ALL: &str = r#"<!doctype html><iframe src="FRIEND/frame"></iframe><script>
const answer = (worker) => new Promise((resolve) => { (worker.port ?? worker).onmessage = resolve })
onload = async () => {
	const blob = new Blob(["postMessage(1)"], { type: 'text/javascript' })
	await answer(new Worker(URL.createObjectURL(blob)))
	await answer(new Worker('/worker.js', { type: 'module' }))
	await answer(new Worker('/parent.js'))
	await answer(new SharedWorker('/shared.js'))
	while (!(await (await fetch('/framed')).text()).startsWith('yes')) await new Promise((r) => setTimeout(r, 100))
	fetch('/done')
}
</script>"#;
	const FRAME: &str = r#"<!doctype html><script>
new Worker('/worker.js').onmessage = () => fetch('/frame-done')
</script>"#;
	fn answer(request: &support::Request, stream: &mut std::net::TcpStream, page: &str) {
		let script = "200 OK\r\nContent-Type: text/javascript";
		match request.path.as_str() {
			"/worker.js" => respond(stream, script, b"postMessage(1)"),
			"/parent.js" => {
				let child = b"new Worker('/worker.js').onmessage = () => postMessage(1)";
				respond(stream, script, child);
			}
			"/shared.js" => {
				respond(
					stream,
					script,
					b"onconnect = ({ ports }) => ports[0].postMessage(1)",
				);
			}
			_ => respond(stream, "200 OK\r\nContent-Type: text/html", page.as_bytes()),
		}
	}
	let home = Home::new();
	let server = Server::start(|request, stream| answer(request, stream, PAGE));
	visit(
		&home,
		&server,
		&["--allow-local-origin", &server.origin],
		&[],
	);
	assert!(server.paths().contains(&"/done".to_string()), "the worker");

	let friend = Server::start(|request, stream| answer(request, stream, FRAME));
	let friend_origin = friend.origin.replace("127.0.0.1", "embed.localhost");
	let (page, framed) = (ALL.replace("FRIEND", &friend_origin), friend.paths.clone());
	let server = Server::start(move |request, stream| {
		if request.path == "/framed" {
			let is_done = framed
				.lock()
				.unwrap()
				.iter()
				.any(|path| path == "/frame-done");
			return respond(stream, "200 OK", if is_done { b"yes" } else { b"no" });
		}
		answer(request, stream, &page);
	});
	let origins = [
		"--allow-local-origin",
		&server.origin,
		"--allow-local-origin",
		&friend_origin,
	];
	visit(&home, &server, &origins, &[]);
	assert!(
		server.paths().contains(&"/done".to_string()),
		"every worker"
	);
}

/// Whatever asks for it, and never after a redirect to another server.
#[test]
#[ignore = "opens a real window"]
fn the_headers_of_access_stay_with_their_server() {
	const PAGE: &str = r#"<!doctype html><link rel="stylesheet" href="/style.css"><script src="/script.js"></script>
<img src="OTHER/image"><script>
onload = async () => {
	await fetch('/data', { method: 'POST', body: 'content' })
	await fetch('/leaves').catch(() => {})
	await fetch('OTHER/data').catch(() => {})
	const worker = new Worker('/worker.js')
	await new Promise((resolve) => { worker.onmessage = resolve })
	const { serviceWorker } = navigator
	const ready = new Promise((resolve) => { serviceWorker.onmessage = resolve })
	await serviceWorker.register('/service.js')
	;(await serviceWorker.ready).active.postMessage(1)
	await ready
	fetch('/done')
}
</script>"#;
	type Seen = Arc<std::sync::Mutex<Vec<(String, Option<String>)>>>;
	let note = |seen: &Seen, request: &support::Request| {
		let header = request.headers.get("x-key").cloned();
		seen.lock().unwrap().push((request.path.clone(), header));
	};
	let (inside, outside) = (Seen::default(), Seen::default());
	let there = outside.clone();
	let other = Server::start(move |request, stream| {
		note(&there, request);
		respond(stream, "200 OK\r\nAccess-Control-Allow-Origin: *", b"other");
	});
	let (page, here) = (PAGE.replace("OTHER", &other.origin), inside.clone());
	let elsewhere = other.origin.clone();
	let server = Server::start(move |request, stream| {
		note(&here, request);
		let script = "200 OK\r\nContent-Type: text/javascript";
		match request.path.as_str() {
			"/leaves" => {
				let head = format!("302 Found\r\nLocation: {elsewhere}/redirected");
				respond(stream, &head, b"");
			}
			"/worker.js" => {
				respond(
					stream,
					script,
					b"fetch('/by-worker').then(() => postMessage(1))",
				);
			}
			"/service.js" => {
				let text = b"onmessage = ({ source }) => fetch('/by-service').then(() => source.postMessage(1))";
				respond(stream, script, text);
			}
			"/script.js" => respond(stream, script, b""),
			"/embed" => respond(stream, "200 OK\r\nContent-Type: text/html", page.as_bytes()),
			_ => respond(stream, "200 OK", b""),
		}
	});
	let home = Home::new();
	let variables = [("GRIPFORGE_STUDIO_HEADERS", "X-Key: SECRET")];
	let outcome = visit(
		&home,
		&server,
		&["--allow-origin", &server.origin],
		&variables,
	);
	assert!(!outcome.text.contains("SECRET"));
	let (inside, outside) = (inside.lock().unwrap(), outside.lock().unwrap());
	println!("{inside:?}\n{outside:?}");
	for path in [
		"/embed",
		"/style.css",
		"/script.js",
		"/data",
		"/leaves",
		"/worker.js",
		"/by-worker",
		"/service.js",
		"/by-service",
		"/done",
	] {
		let received = inside.iter().find(|(seen, _)| seen == path);
		let (_, header) = received.unwrap_or_else(|| panic!("{path} was not asked for"));
		assert_eq!(header.as_deref(), Some("SECRET"), "{path}");
	}
	for path in ["/image", "/redirected", "/data"] {
		assert!(outside.iter().any(|(seen, _)| seen == path), "{path}");
	}
	assert!(outside.iter().all(|(_, header)| header.is_none()));
}

/// A page that takes long to come has no title of its own yet, and the window would show its address.
#[test]
#[ignore = "opens a real window"]
fn a_slow_page_does_not_leave_its_token_in_the_title() {
	use serde_json::json;
	use std::io::Write;
	use std::time::Duration;
	use studio_window::browser::{Browser, Source};
	use studio_window::devtools::Message;
	use studio_window::{display::Display, gpu::Cards, gpu::GpuRequest};
	use studio_window::{launch::Running, system::System};
	const START: Duration = Duration::from_secs(30);
	let server = Server::start(|request, stream| {
		if !request.path.starts_with("/embed") {
			return respond(stream, "200 OK", b"");
		}
		let head = "HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nConnection: close\r\n\r\n";
		let _ = stream.write_all(format!("{head}<!--{}-->", " ".repeat(4096)).as_bytes());
		let _ = stream.flush();
		std::thread::sleep(Duration::from_secs(3));
		let page =
			"<!doctype html><script>fetch('/seen?' + encodeURIComponent(location.search))</script>";
		let _ = stream.write_all(page.as_bytes());
	});

	let home = Home::new();
	let path = home.path().to_str().unwrap();
	let system = System::simulated(home.path(), &[("HOME", path), ("LOCALAPPDATA", path)]);
	let browser = Browser {
		source: Source::Given,
		path: installed_browser(&home).into(),
		version: None,
		problem: None,
	};
	let gpu = Cards::detect(&system)
		.plan(GpuRequest::Default, &Display::detect(&system))
		.unwrap();
	let (running, mut tools) = Running::start(&system, &browser, (640, 480), &gpu).unwrap();
	let attach = json!({ "autoAttach": true, "waitForDebuggerOnStart": false, "flatten": true });
	tools.call("Target.setAutoAttach", attach, START).unwrap();
	let page = loop {
		if let Message::Event { method, params, .. } = tools.next(Some(START)).expect("a page")
			&& method == "Target.attachedToTarget"
			&& params["targetInfo"]["type"] == "page"
		{
			break params;
		}
	};
	let session = page["sessionId"].as_str();
	tools.send(session, "Page.enable", json!({}));
	let script = json!({ "source": include_str!("../src/title.js"), "worldName": "gripforge" });
	let ready = tools.send(session, "Page.addScriptToEvaluateOnNewDocument", script);
	// As the program does: before this answer, the page would come without the script.
	while !matches!(
		tools.next(Some(START)).expect("an answer"),
		Message::Answer { id, .. } if id == ready
	) {}
	let address = format!("{}/embed?token=SECRET", server.origin);
	tools.send(session, "Page.navigate", json!({ "url": address }));

	let mut titles = Vec::new();
	support::eventually("the page runs", || {
		let target = json!({ "targetId": page["targetInfo"]["targetId"] });
		let info = tools.call("Target.getTargetInfo", target, START).unwrap();
		titles.push(info["targetInfo"]["title"].as_str().unwrap().to_string());
		server.paths().iter().any(|path| path.starts_with("/seen"))
	});
	drop(running);
	titles.dedup();
	println!("titles: {titles:?}");
	// While it waits, and not only before or after.
	let short = address.replace("http://", "").replace("?token=SECRET", "");
	let hidden = titles.iter().position(|title| *title == short);
	let hidden = hidden.expect("the short address");
	// The browser knows the whole address an instant before the script runs, and never again.
	assert!(
		!titles[hidden..]
			.iter()
			.any(|title| title.contains("SECRET"))
	);
	assert_eq!(titles.last().unwrap(), "GripForge");
	// The page itself has its whole address.
	assert!(
		server
			.paths()
			.contains(&"/seen?%3Ftoken%3DSECRET".to_string())
	);
}

fn gpu() -> String {
	std::env::var("STUDIO_WINDOW_GPU").unwrap_or("auto".into())
}

/// Takes the place of the programs that open a link on Linux. Elsewhere, only the events tell.
fn watch_openers(home: &Home, command: &mut std::process::Command) -> std::path::PathBuf {
	let called = home.path().join("called");
	#[cfg(target_os = "linux")]
	{
		use std::os::unix::fs::PermissionsExt;
		let folder = home.path().join("openers");
		std::fs::create_dir(&folder).unwrap();
		for name in ["xdg-open", "xdg-email"] {
			let script = folder.join(name);
			std::fs::write(&script, format!("#!/bin/sh\n: > '{}'\n", called.display())).unwrap();
			std::fs::set_permissions(&script, std::fs::Permissions::from_mode(0o700)).unwrap();
		}
		let path = std::env::var("PATH").unwrap();
		command.env("PATH", format!("{}:{path}", folder.display()));
	}
	let _ = command;
	called
}

/// The default browser of this computer receives the address without any argument that shows it.
#[cfg(target_os = "macos")]
#[test]
#[ignore = "opens a real window"]
fn the_default_browser_visits_the_page() {
	let server = Server::start(|_, stream| respond(stream, "200 OK", b"page"));
	let origin = server.origin.as_str();
	let mut args = vec!["open", "--url-stdin", "--allow-local-origin", origin];
	args.extend(["--browser-path", "absent", "--fallback", "default-browser"]);
	let input = format!("{origin}/embed?token=SECRET\n");
	let outcome = support::run(Home::new().command(&args), &input);
	println!("{}", outcome.text);
	assert_eq!(outcome.types(), ["handed_over"]);
	support::eventually("the page is asked for", || {
		server.paths().iter().any(|path| path.starts_with("/embed"))
	});
}

fn installed_browser(home: &Home) -> String {
	let outcome = support::run(home.command(&["doctor"]), "");
	let path = outcome.events[0]["browser"]["selected"]["path"].as_str();
	path.expect("a browser").to_string()
}

/// The browser of this computer, started with one more option.
fn eager_browser(home: &Home) -> String {
	let browser = installed_browser(home);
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
	let outcome = support::run(
		Home::new().command(&["doctor", "--probe", "--gpu", &gpu()]),
		"",
	);
	println!("{}", outcome.text);
	assert_eq!(outcome.events[0]["ready"], true);
	assert!(outcome.events[0]["probe"].is_object());
}
