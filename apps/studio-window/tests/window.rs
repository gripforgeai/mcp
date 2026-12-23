//! The window, with a fake browser that plays one incident at a time.

mod support;

use support::{Home, eventually, read, run, start};

const ADDRESS: &str = "https://embed.gripforge.ai/embed/studio/1/?token=SECRET\n";

#[test]
fn opened_loaded_then_closed_by_the_user() {
	let home = Home::new();
	let outcome = run(home.open("user-closes", &[]), ADDRESS);
	assert_eq!(
		(outcome.code, outcome.types()),
		(Some(0), vec!["opened", "loaded", "closed"])
	);
	assert_eq!(outcome.events[0]["browser"]["version"], "159.0.8100.0");
	assert_eq!(outcome.events[1]["adapter"]["nvidia"], true);
	assert_eq!(outcome.events[1]["origin"], "https://embed.gripforge.ai");
	assert_eq!(outcome.events[2]["by"], "user");
	assert_eq!(home.profiles(), 0);

	// The address went through the pipe, and nowhere else.
	assert!(!outcome.text.contains("SECRET"));
	assert!(!home.log()[0].to_string().contains("SECRET"));
	assert_eq!(
		home.received("Page.navigate")[0]["params"]["url"],
		ADDRESS.trim()
	);
	// Every restriction was in place before.
	let methods: Vec<String> = home
		.log()
		.iter()
		.filter_map(|line| Some(line["method"].as_str()?.to_string()))
		.collect();
	let place = |method: &str| methods.iter().position(|name| name == method).unwrap();
	for restriction in [
		"Fetch.enable",
		"Browser.setDownloadBehavior",
		"Target.setAutoAttach",
	] {
		assert!(place(restriction) < place("Page.navigate"), "{restriction}");
	}
	assert_eq!(
		home.received("Browser.setDownloadBehavior")[0]["params"]["behavior"],
		"deny"
	);
}

#[test]
fn a_card_that_does_not_answer_does_not_hide_the_page() {
	let home = Home::new();
	let outcome = run(home.open("silent-card", &[]), ADDRESS);
	assert_eq!(
		(outcome.code, outcome.types()),
		(Some(0), vec!["opened", "loaded", "closed"])
	);
	assert_eq!(outcome.events[1]["http_status"], 200);
	assert!(outcome.events[1]["adapter"]["browser"].is_null());
}

#[test]
fn the_address_waits_for_a_page_that_is_slow_to_start() {
	let home = Home::new();
	let outcome = run(home.open("slow-page", &[]), ADDRESS);
	assert_eq!(
		(outcome.code, outcome.types()),
		(Some(0), vec!["opened", "loaded", "closed"])
	);
}

#[test]
fn nothing_leads_outside() {
	let home = Home::new();
	let outcome = run(home.open("wanders", &[]), ADDRESS);
	assert_eq!(outcome.code, Some(0));
	let refused: Vec<_> = outcome
		.events
		.iter()
		.filter(|event| event["type"] == "refused")
		.collect();
	let what: Vec<_> = refused
		.iter()
		.map(|event| event["what"].as_str().unwrap())
		.collect();
	assert_eq!(what, ["navigation", "frame", "window", "download"]);
	assert!(
		refused
			.iter()
			.all(|event| event["origin"] == "https://gripforge.ai")
	);
	assert!(!outcome.text.contains("SECRET"));
	assert_eq!(
		home.received("Target.closeTarget")[0]["params"]["targetId"],
		"page-2"
	);
	let stopped = home.received("Fetch.failRequest");
	assert_eq!(stopped[0]["params"]["requestId"], "second");
	assert_eq!(stopped[1]["params"]["requestId"], "third");
}

#[test]
fn a_page_that_gets_away_closes_the_window() {
	let home = Home::new();
	let outcome = run(home.open("escapes", &[]), ADDRESS);
	assert_eq!(
		(outcome.code, outcome.error()),
		(Some(17), "page.left_origin")
	);
	assert_eq!(home.received("Browser.close").len(), 1);
	assert!(!outcome.text.contains("SECRET"));
}

#[test]
fn failures_are_told() {
	for (incident, exit, code) in [
		("crashes", 12, "browser.crashed"),
		("no-sandbox", 12, "browser.unusable"),
		("unreachable", 17, "page.unreachable"),
	] {
		let home = Home::new();
		let outcome = run(home.open(incident, &[]), ADDRESS);
		assert_eq!(
			(outcome.code, outcome.error()),
			(Some(exit), code),
			"{incident}"
		);
		assert!(!outcome.text.contains("SECRET"), "{incident}");
		assert_eq!(home.profiles(), 0);
	}
}

#[test]
fn a_file_is_only_saved_where_the_caller_says() {
	let home = Home::new();
	let folder = home.path().join("saved");
	let options = [
		"--close-with-stdin",
		"--download-dir",
		folder.to_str().unwrap(),
	];
	let mut child = start(home.open("saves", &options), ADDRESS);
	eventually("the file is saved", || folder.join("_model.glb").exists());
	drop(child.stdin.take());
	let outcome = read(child.wait_with_output().unwrap());
	assert_eq!(
		outcome.types(),
		["opened", "loaded", "downloaded", "closed"]
	);
	assert_eq!(
		std::fs::read_to_string(folder.join("_model.glb")).unwrap(),
		"content"
	);
}

#[test]
fn the_caller_closes_with_the_standard_input() {
	let home = Home::new();
	let mut child = start(home.open("stays", &["--close-with-stdin"]), ADDRESS);
	eventually("the page is loaded", || {
		!home.received("SystemInfo.getInfo").is_empty()
	});
	drop(child.stdin.take());
	let outcome = read(child.wait_with_output().unwrap());
	assert_eq!(
		(outcome.code, outcome.types().pop()),
		(Some(0), Some("closed"))
	);
	assert_eq!(outcome.events.last().unwrap()["by"], "caller");
	assert_eq!(home.received("Browser.close").len(), 1);
	assert_eq!(home.profiles(), 0);
}

#[test]
fn without_that_option_the_window_outlives_the_standard_input() {
	let home = Home::new();
	let mut child = start(home.open("stays", &[]), ADDRESS);
	drop(child.stdin.take());
	eventually("the page is loaded", || {
		!home.received("SystemInfo.getInfo").is_empty()
	});
	std::thread::sleep(std::time::Duration::from_millis(300));
	assert!(child.try_wait().unwrap().is_none());
	child.kill().unwrap();
	child.wait().unwrap();
}

/// On Windows the job ends the browser at once: it writes nothing more.
#[cfg(unix)]
#[test]
fn a_program_that_is_killed_leaves_no_browser() {
	let home = Home::new();
	let mut child = start(home.open("stays", &[]), ADDRESS);
	eventually("the page is loaded", || {
		!home.received("SystemInfo.getInfo").is_empty()
	});
	child.kill().unwrap();
	child.wait().unwrap();
	eventually("the browser notices", || {
		!home.received("hung up").is_empty()
	});
	assert!(home.profiles() > 0);

	// The next window clears what the first one left.
	run(home.open("user-closes", &[]), ADDRESS);
	assert_eq!(home.profiles(), 0);
}

#[cfg(unix)]
#[test]
fn the_window_closes_when_the_program_that_started_it_dies() {
	let home = Home::new();
	let window = home.open("stays", &[]);
	let mut shell = std::process::Command::new("sh");
	shell.args([
		"-c",
		"read address; echo \"$address\" | \"$0\" \"$@\"; true",
	]);
	shell.arg(window.get_program()).args(window.get_args());
	for (name, value) in window.get_envs() {
		match value {
			Some(value) => shell.env(name, value),
			None => shell.env_remove(name),
		};
	}
	let mut shell = start(shell, ADDRESS);
	eventually("the page is loaded", || {
		!home.received("SystemInfo.getInfo").is_empty()
	});
	shell.kill().unwrap();
	let output = shell.wait_with_output().unwrap();
	let last = String::from_utf8(output.stdout)
		.unwrap()
		.lines()
		.last()
		.map(support::check)
		.unwrap();
	assert_eq!(
		(&last["type"], &last["by"]),
		(&"closed".into(), &"caller".into())
	);
	assert_eq!(home.received("Browser.close").len(), 1);
}

#[cfg(unix)]
#[test]
fn a_request_to_stop_closes_the_window_properly() {
	let home = Home::new();
	let child = start(home.open("stays", &[]), ADDRESS);
	eventually("the page is loaded", || {
		!home.received("SystemInfo.getInfo").is_empty()
	});
	let process = rustix::process::Pid::from_child(&child);
	rustix::process::kill_process(process, rustix::process::Signal::TERM).unwrap();
	let outcome = read(child.wait_with_output().unwrap());
	assert_eq!(
		(outcome.code, &outcome.events.last().unwrap()["by"]),
		(Some(0), &"caller".into())
	);
	assert_eq!(home.profiles(), 0);
}
