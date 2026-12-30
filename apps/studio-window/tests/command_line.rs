//! The program from the outside, without any window.

mod support;

use support::{Home, check, run};

#[test]
fn the_address_is_refused_as_an_argument() {
	let outcome = run(
		Home::new().command(&["open", "https://embed.gripforge.ai/?token=SECRET"]),
		"",
	);
	assert_eq!((outcome.code, outcome.error()), (Some(2), "usage.invalid"));
	assert!(!outcome.text.contains("SECRET"));
}

#[test]
fn an_address_that_is_not_admitted_opens_nothing() {
	for (address, code) in [
		(
			"https://gripforge.ai/?token=SECRET\n",
			"address.origin_refused",
		),
		(
			"http://127.0.0.1:1/?token=SECRET\n",
			"address.origin_refused",
		),
		("SECRET\n", "address.invalid"),
		("", "address.invalid"),
	] {
		let home = Home::new();
		let outcome = run(home.open("stays", &[]), address);
		assert_eq!((outcome.code, outcome.error()), (Some(2), code));
		assert!(!outcome.text.contains("SECRET"));
		assert!(home.log().is_empty());
	}
}

#[cfg(target_os = "linux")]
#[test]
fn without_a_graphical_session_nothing_is_tried() {
	let home = Home::new();
	let mut command = home.open("stays", &["--fallback", "default-browser"]);
	for name in ["DISPLAY", "WAYLAND_DISPLAY", "XDG_RUNTIME_DIR"] {
		command.env_remove(name);
	}
	let outcome = run(command, "https://embed.gripforge.ai/?token=SECRET\n");
	assert_eq!(
		(outcome.code, outcome.error()),
		(Some(10), "display.missing")
	);
	assert!(home.log().is_empty());

	let mut command = home.command(&["doctor"]);
	for name in ["DISPLAY", "WAYLAND_DISPLAY", "XDG_RUNTIME_DIR"] {
		command.env_remove(name);
	}
	let outcome = run(command, "");
	assert_eq!(outcome.code, Some(0));
	assert_eq!(outcome.events[0]["ready"], false);
	assert_eq!(outcome.events[0]["display"]["available"], false);
	assert_eq!(
		outcome.events[0]["gpu"]["nvidia_option"]["available"],
		false
	);
}

#[test]
fn doctor_describes_the_computer() {
	let outcome = run(Home::new().command(&["doctor"]), "");
	assert_eq!((outcome.code, outcome.types()), (Some(0), vec!["doctor"]));
	assert_eq!(outcome.events[0]["install"]["version"], "159.0.8154.112");
}

#[test]
fn a_browser_that_is_not_there_is_an_error() {
	let home = Home::new();
	let outcome = run(home.command(&["browser", "path"]), "");
	assert_eq!(
		(outcome.code, outcome.error()),
		(Some(11), "browser.missing")
	);
	let outcome = run(home.command(&["browser", "remove"]), "");
	assert_eq!(
		(outcome.code, &outcome.events[0]["removed"]),
		(Some(0), &false.into())
	);
}

#[cfg(unix)]
#[test]
fn a_file_that_others_can_read_is_refused() {
	use std::os::unix::fs::PermissionsExt;
	let home = Home::new();
	let file = home.path().join("address");
	std::fs::write(&file, "https://gripforge.ai/?token=SECRET").unwrap();
	for (mode, code) in [
		(0o644, "address.file_unsafe"),
		(0o600, "address.origin_refused"),
	] {
		std::fs::set_permissions(&file, std::fs::Permissions::from_mode(mode)).unwrap();
		let outcome = run(
			home.command(&["open", "--url-file", file.to_str().unwrap()]),
			"",
		);
		assert_eq!(outcome.error(), code);
	}
}

#[cfg(target_os = "linux")]
#[test]
fn a_download_that_could_not_help_is_not_advised() {
	let home = Home::new();
	let doctor = run(home.command(&["doctor"]), "");
	let install = &doctor.events[0]["install"];
	assert_eq!(install["available"], false);
	let outcome = run(home.command(&["browser", "path"]), "");
	assert_eq!(outcome.error(), "browser.missing");
	let advice = outcome.events[0]["how_to_fix"].as_str().unwrap();
	assert!(!advice.contains("--accept-download"), "{advice}");
	assert!(advice.contains("Install Google Chrome"), "{advice}");
}

/// The opener is found with PATH: a test can give its own.
#[cfg(unix)]
#[test]
fn the_default_browser_gets_a_single_use_address() {
	use std::io::{Read, Write};
	use std::os::unix::fs::PermissionsExt;
	let home = Home::new();
	let folder = home.path().join("bin");
	std::fs::create_dir(&folder).unwrap();
	let opener = folder.join(if cfg!(target_os = "macos") {
		"osascript"
	} else {
		"xdg-open"
	});
	std::fs::write(
		&opener,
		"#!/bin/sh\nread -r script\necho \"$*|$script\" > \"$HOME/opened.tmp\"\n/bin/mv \"$HOME/opened.tmp\" \"$HOME/opened\"\n",
	)
	.unwrap();
	std::fs::set_permissions(&opener, std::fs::Permissions::from_mode(0o755)).unwrap();
	let mut command = home.command(&[
		"open",
		"--url-stdin",
		"--fallback",
		"default-browser",
		"--browser-path",
		"absent",
	]);
	command
		.env("PATH", &folder)
		.env("DISPLAY", support::display());
	let child = support::start(command, "https://embed.gripforge.ai/a?token=SECRET\n");
	let opened = home.path().join("opened");
	support::eventually("the opener is called", || opened.exists());
	let address = std::fs::read_to_string(opened).unwrap();
	assert!(!address.contains("SECRET"));
	let (arguments, script) = address.trim().split_once('|').unwrap();
	let ours = if cfg!(target_os = "macos") {
		// "ps" would show an argument to everyone.
		assert_eq!(arguments, "-");
		script
			.strip_prefix("open location \"")
			.unwrap()
			.trim_end_matches('"')
	} else {
		arguments
	};
	let (host, path) = ours
		.strip_prefix("http://")
		.unwrap()
		.split_once('/')
		.unwrap();
	let visit = |path: &str| {
		let mut stream = std::net::TcpStream::connect(host).unwrap();
		write!(stream, "GET /{path} HTTP/1.1\r\n\r\n").unwrap();
		let mut answer = String::new();
		let _ = stream.read_to_string(&mut answer);
		answer
	};
	assert!(visit("other").starts_with("HTTP/1.1 404"));
	assert!(visit(path).contains("Location: https://embed.gripforge.ai/a?token=SECRET"));
	let outcome = support::read(child.wait_with_output().unwrap());
	assert_eq!(
		(outcome.code, outcome.types()),
		(Some(0), vec!["handed_over"])
	);
	assert!(!outcome.text.contains("SECRET"));
}

#[test]
fn every_error_follows_the_schema() {
	use studio_window::report::{Code, Failure, SCHEMA};
	for code in [
		Code::Usage,
		Code::AddressInvalid,
		Code::AddressRefused,
		Code::AddressFile,
		Code::DisplayMissing,
		Code::BrowserMissing,
		Code::BrowserUnusable,
		Code::BrowserStart,
		Code::BrowserCrashed,
		Code::Consent,
		Code::NotPinned,
		Code::Unsupported,
		Code::DownloadUnusable,
		Code::Download,
		Code::Checksum,
		Code::DiskFull,
		Code::StoreBusy,
		Code::Store,
		Code::Gpu,
		Code::PageUnreachable,
		Code::PageLeft,
		Code::PageCrashed,
	] {
		let mut event = Failure::new(code, "x").to_json();
		event["schema"] = SCHEMA.into();
		check(&event.to_string());
	}
}
