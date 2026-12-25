//! Alone in its file: a process that starts holds the locks of the others for a moment, and would disturb them.
#![cfg(target_os = "linux")]

use std::io::Write;
use std::sync::{Arc, Mutex};
use studio_window::manifest::platform;
use studio_window::{args::BrowserOptions, doctor, report::Reporter, store::Store, system::System};

const VERSION: &str = "159.0.8100.0";

#[derive(Clone, Default)]
struct Output(Arc<Mutex<Vec<u8>>>);

impl Write for Output {
	fn write(&mut self, bytes: &[u8]) -> std::io::Result<usize> {
		self.0.lock().unwrap().write(bytes)
	}
	fn flush(&mut self) -> std::io::Result<()> {
		Ok(())
	}
}

/// A window opened to check the card uses the shared browser as any other window does.
#[test]
fn doctor_does_not_open_a_browser_that_is_being_removed() {
	let home = tempfile::tempdir().unwrap();
	let folder = home.path().to_str().unwrap();
	let server = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
	let screen = format!("127.0.0.1:{}", server.local_addr().unwrap().port() - 6000);
	let vars = [
		("GRIPFORGE_BROWSERS_DIR", folder),
		("HOME", folder),
		("DISPLAY", &screen),
	];
	let system = System::simulated(home.path(), &vars);
	let store = Store::locate(&system).unwrap();
	let place = store.folder().join(VERSION).join(platform().unwrap());
	std::fs::create_dir_all(&place).unwrap();
	std::fs::write(place.join("chrome"), "not a program").unwrap();
	let mark = serde_json::json!({
		"schema": "gripforge.shared-browser/1", "name": "Test", "version": VERSION,
		"platform": platform().unwrap(), "executable": "chrome", "sha256": "",
	});
	std::fs::write(place.join("browser.json"), mark.to_string()).unwrap();

	let probe = || {
		let output = Output::default();
		let mut reporter = Reporter::new(true, Box::new(output.clone()));
		doctor::examine(&system, &BrowserOptions::default(), true, &mut reporter);
		let event: serde_json::Value = serde_json::from_slice(&output.0.lock().unwrap()).unwrap();
		assert_eq!(event["browser"]["selected"]["source"], "gripforge");
		(event["probe"]["code"].clone(), event["ready"].clone())
	};
	let removal = std::fs::File::create(store.folder().join(".in-use")).unwrap();
	removal.lock().unwrap();
	assert_eq!(probe(), ("store.busy".into(), false.into()));
	drop(removal);
	assert_eq!(probe(), ("browser.start_failed".into(), false.into()));
}
