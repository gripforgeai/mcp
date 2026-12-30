//! The window, with a fake browser that plays one incident at a time.

mod support;

use std::io::{BufRead, BufReader};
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

/// The answer of the server is known long before the card says its name: a refused page must be told as refused.
#[test]
fn a_card_that_answers_too_late_does_not_hide_the_status_of_the_page() {
	for (incident, status) in [("late-card", 200), ("late-card-refused", 403)] {
		let home = Home::new();
		let told = home.path().join("card");
		let mut command = home.open(incident, &["--close-with-stdin"]);
		command.env("FAKE_BROWSER_CARD", &told);
		let mut child = start(command, ADDRESS);
		let mut types = Vec::new();
		for line in BufReader::new(child.stdout.take().unwrap()).lines() {
			let event = support::check(&line.unwrap());
			if event["type"] == "loaded" {
				assert_eq!(event["http_status"], status, "{incident}");
				assert!(event["adapter"]["webgl"].is_null(), "{incident}");
				// Only now does the card answer. Nothing more must be told.
				std::fs::write(&told, "").unwrap();
				eventually("the card answers", || {
					!home.received("card told").is_empty()
				});
				drop(child.stdin.take());
			}
			types.push(event["type"].as_str().unwrap().to_string());
		}
		assert!(child.wait().unwrap().success(), "{incident}");
		assert_eq!(types, ["opened", "loaded", "closed"], "{incident}");
	}
}

/// The delay is for the card: it does not start before the page has answered.
#[test]
fn a_page_that_is_busy_once_loaded_still_tells_its_status() {
	let home = Home::new();
	let outcome = run(home.open("busy-page", &[]), ADDRESS);
	assert_eq!(
		(outcome.code, outcome.types()),
		(Some(0), vec!["opened", "loaded", "closed"])
	);
	assert_eq!(outcome.events[1]["http_status"], 200);
	assert_eq!(outcome.events[1]["adapter"]["nvidia"], true);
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
	assert_eq!(
		what,
		["navigation", "frame", "window", "application", "download"]
	);
	for event in &refused {
		let origin = match event["what"].as_str() {
			Some("application") => "mailto:",
			_ => "https://gripforge.ai",
		};
		assert_eq!(event["origin"], origin);
	}
	assert!(!outcome.text.contains("SECRET"));
	assert_eq!(
		home.received("Target.closeTarget")[0]["params"]["targetId"],
		"page-2"
	);
	// Closed while it is still paused, it would leave the page frozen.
	let log = home.log();
	let place = |method: &str| log.iter().position(|line| line["method"] == method);
	let closed = place("Target.closeTarget").unwrap();
	assert!(
		place("resumed").is_some_and(|resumed| resumed < closed),
		"closed while it is paused"
	);
	assert_eq!(home.received("Target.closeTarget").len(), 1);
	let stopped = home.received("Fetch.failRequest");
	assert_eq!(stopped[0]["params"]["requestId"], "second");
	assert_eq!(stopped[1]["params"]["requestId"], "third");
	assert_eq!(stopped[2]["params"]["requestId"], "fourth");
	// A frame with its own process is guarded as the page is, before it starts.
	for session in ["session-1", "session-3"] {
		let asked: Vec<_> = home
			.log()
			.into_iter()
			.filter(|line| line["sessionId"] == session)
			.collect();
		let place = |method: &str| asked.iter().position(|line| line["method"] == method);
		let start = place("Runtime.runIfWaitingForDebugger").unwrap();
		for method in ["Target.setAutoAttach", "Runtime.addBinding"] {
			assert!(
				place(method).is_some_and(|place| place < start),
				"{session}: {method}"
			);
		}
	}
}

#[test]
fn a_refused_window_that_does_not_answer_is_closed_too() {
	let home = Home::new();
	let outcome = run(home.open("mute-window", &[]), ADDRESS);
	assert_eq!(
		(outcome.code, outcome.types()),
		(Some(0), vec!["opened", "loaded", "refused", "closed"])
	);
	let closed = home.received("Target.closeTarget");
	assert_eq!(closed.len(), 1);
	assert_eq!(closed[0]["params"]["targetId"], "page-2");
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
fn the_window_says_what_became_of_a_file() {
	let shown = |home: &Home| {
		let scripts = home.received("Runtime.evaluate");
		scripts.last().unwrap()["params"]["expression"]
			.as_str()
			.unwrap()
			.lines()
			.last()
			.unwrap()
			.to_string()
	};
	let home = Home::new();
	let folder = home.path().join("saved");
	let options = ["--download-dir", folder.to_str().unwrap()];
	let outcome = run(home.open("interrupts", &options), ADDRESS);
	assert_eq!(
		outcome.types(),
		["opened", "loaded", "download_failed", "closed"]
	);
	assert!(!folder.exists());
	assert_eq!(
		shown(&home),
		r#"gripforgeNotice({"name":"model.glb","reason":"interrupted","what":"failed"})"#
	);

	let home = Home::new();
	let mut child = start(home.open("wanders", &["--close-with-stdin"]), ADDRESS);
	eventually("it is told", || home.received("Runtime.evaluate").len() > 1);
	drop(child.stdin.take());
	child.wait().unwrap();
	assert_eq!(shown(&home), r#"gripforgeNotice({"what":"off"})"#);
}

#[test]
fn the_headers_of_access_go_to_the_chosen_server_only() {
	let home = Home::new();
	let mut command = home.open("asks", &["--allow-origin", "https://embed.example.com"]);
	command
		.env("GRIPFORGE_STUDIO_HEADERS", "X-Key: SECRET")
		.env("GRIPFORGE_API_KEY", "SECRET");
	let outcome = run(command, "https://embed.example.com/embed/studio/1/\n");
	assert_eq!(
		(outcome.code, outcome.types()),
		(Some(0), vec!["opened", "loaded", "closed"])
	);
	assert!(!outcome.text.contains("SECRET"));
	assert_eq!(home.log()[0]["secrets"], 0);
	assert!(!home.log()[0].to_string().contains("X-Key"));
	let sent = home.received("Fetch.continueRequest");
	let headers = |id: &str| {
		let answer = sent.iter().find(|line| line["params"]["requestId"] == id);
		answer.unwrap()["params"]["headers"].clone()
	};
	let own = serde_json::json!({ "name": "X-Key", "value": "SECRET" });
	assert_eq!(headers("first"), serde_json::json!([own]));
	assert_eq!(
		headers("script"),
		serde_json::json!([{ "name": "Accept", "value": "*/*" }, own])
	);
	assert!(headers("elsewhere").is_null());

	// Without a server that the user chose, or badly written: nothing starts, and nothing is repeated.
	for (option, value) in [
		(&[][..], "X-Key: SECRET"),
		(
			&["--allow-origin", "https://embed.example.com"][..],
			"SECRET",
		),
	] {
		let home = Home::new();
		let mut command = home.open("stays", option);
		command.env("GRIPFORGE_STUDIO_HEADERS", value);
		let outcome = run(command, ADDRESS);
		assert_eq!((outcome.code, outcome.error()), (Some(2), "usage.invalid"));
		assert!(!outcome.text.contains("SECRET"));
		assert!(home.log().is_empty());
	}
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

	// Whatever is asked next clears what the window left, which may hold the address.
	run(home.command(&["doctor"]), "");
	assert_eq!(home.profiles(), 0);
	for next in [
		home.command(&["browser", "remove"]),
		home.open("user-closes", &[]),
	] {
		let mut child = start(home.open("stays", &[]), ADDRESS);
		eventually("there is a profile", || home.profiles() > 1);
		child.kill().unwrap();
		child.wait().unwrap();
		run(next, ADDRESS);
		assert_eq!(home.profiles(), 0);
	}
}

/// The parent stops before the address is even there: nobody would close the window.
#[cfg(unix)]
#[test]
fn a_parent_that_dies_early_is_noticed_too() {
	let home = Home::new();
	let window = home.open("stays", &["--close-with-stdin"]);
	let mut shell = std::process::Command::new("sh");
	shell.args(["-c", "exec 3<&0; \"$0\" \"$@\" <&3 3<&- & wait"]);
	shell.arg(window.get_program()).args(window.get_args());
	copy_variables(&window, &mut shell);
	let mut shell = start(shell, "");
	// Long enough for the program to start: it then waits for the address.
	std::thread::sleep(std::time::Duration::from_secs(2));
	let mut address = shell.stdin.take().unwrap();
	shell.kill().unwrap();
	shell.wait().unwrap();
	std::io::Write::write_all(&mut address, ADDRESS.as_bytes()).unwrap();
	eventually("the window closes", || {
		!home.received("Browser.close").is_empty()
	});
	drop(address);
}

/// What `--gpu` decides reaches the process of the browser, and nothing is there when it changes nothing.
#[test]
fn the_card_is_chosen_by_the_variables_of_the_browser() {
	use studio_window::browser::{Browser, Source};
	use studio_window::display::{Display, Kind, XServer};
	use studio_window::gpu::{Card, Cards, GpuRequest};
	use studio_window::{launch::Running, system::System};
	let card = |vendor, driver: &str, boot| Card {
		address: String::new(),
		vendor,
		device: 0x1f15,
		driver: Some(driver.into()),
		boot,
	};
	let intel = || card(0x8086, "i915", true);
	let nvidia = || card(0x10de, "nvidia", false);
	let display = Display {
		kind: Some(Kind::X11),
		x11: XServer::Local,
		reason: String::new(),
	};
	let browser = Browser {
		source: Source::Given,
		path: support::fake_browser(),
		version: None,
		problem: None,
	};
	for (request, list, expected) in [
		(
			GpuRequest::Nvidia,
			vec![intel(), nvidia()],
			serde_json::json!({
				"__NV_PRIME_RENDER_OFFLOAD": "1",
				"__GLX_VENDOR_LIBRARY_NAME": "nvidia",
				"__VK_LAYER_NV_optimus": "NVIDIA_only",
				"MESA_VK_DEVICE_SELECT": "10de:1f15",
			}),
		),
		(
			GpuRequest::Auto,
			vec![intel(), nvidia()],
			serde_json::json!({}),
		),
		(GpuRequest::Auto, vec![intel()], serde_json::json!({})),
	] {
		let home = Home::new();
		let path = home.path().to_str().unwrap();
		let system = System::simulated(home.path(), &[("HOME", path), ("LOCALAPPDATA", path)]);
		let cards = Cards {
			supported: true,
			list,
			nvidia_driver: Some("595.1".into()),
		};
		let mut plan = cards.plan(request, &display).unwrap();
		let log = home.path().join("log").to_str().unwrap().to_string();
		plan.vars.push(("FAKE_BROWSER_LOG", log));
		let running = Running::start(&system, &browser, (800, 600), &plan).unwrap();
		eventually("the browser starts", || !home.log().is_empty());
		assert_eq!(home.log()[0]["offload"], expected);
		drop(running);
	}
}

#[cfg(unix)]
fn copy_variables(from: &std::process::Command, to: &mut std::process::Command) {
	for (name, value) in from.get_envs() {
		match value {
			Some(value) => to.env(name, value),
			None => to.env_remove(name),
		};
	}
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
	copy_variables(&window, &mut shell);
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
