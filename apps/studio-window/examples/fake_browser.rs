//! Plays the part of Chromium in the tests: the same pipes, the few commands that the program sends, and
//! one incident chosen by the variable `FAKE_BROWSER`. It writes down all it receives.

use serde_json::{Map, Value, json};
use std::fs::{File, OpenOptions};
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

const PAGE: &str = "page-1";
const ELSEWHERE: &str = "https://gripforge.ai/elsewhere?token=SECRET";

struct Fake {
	incident: String,
	log: File,
	output: File,
	address: String,
	downloads: Option<PathBuf>,
	/// The page tells its events: a real one only does once it has answered.
	listens: Arc<AtomicBool>,
	/// The busy page has made the program wait once.
	listened: bool,
	/// What the program must still do before the user closes the window.
	expected: Vec<&'static str>,
}

fn main() {
	let args: Vec<String> = std::env::args().collect();
	let incident = std::env::var("FAKE_BROWSER").unwrap_or_default();
	let log = std::env::var_os("FAKE_BROWSER_LOG").expect("a file");
	let mut log = OpenOptions::new()
		.create(true)
		.append(true)
		.open(log)
		.unwrap();
	let offload: Map<String, Value> = [
		"__NV_PRIME_RENDER_OFFLOAD",
		"__GLX_VENDOR_LIBRARY_NAME",
		"__VK_LAYER_NV_optimus",
		"MESA_VK_DEVICE_SELECT",
		"DRI_PRIME",
	]
	.into_iter()
	.filter_map(|name| Some((name.to_string(), std::env::var(name).ok()?.into())))
	.collect();
	let secrets = std::env::vars()
		.filter(|(_, value)| value.contains("SECRET"))
		.count();
	let line = json!({ "args": args, "offload": offload, "secrets": secrets });
	writeln!(log, "{line}").unwrap();
	if incident == "no-sandbox" {
		eprintln!("[1:1:FATAL:zygote_host_impl_linux.cc(128)] No usable sandbox! token=SECRET");
		std::process::exit(1);
	}
	let (input, output) = pipes(&args);
	let mut fake = Fake {
		incident,
		log,
		output,
		address: String::new(),
		downloads: None,
		listens: Arc::default(),
		listened: false,
		expected: vec![],
	};
	let mut input = BufReader::new(input);
	loop {
		let mut bytes = Vec::new();
		if input.read_until(0, &mut bytes).unwrap_or(0) == 0 {
			writeln!(fake.log, "{}", json!({ "method": "hung up" })).unwrap();
			return;
		}
		bytes.pop();
		let message: Value = serde_json::from_slice(&bytes).unwrap();
		writeln!(fake.log, "{message}").unwrap();
		fake.receive(&message);
	}
}

#[cfg(unix)]
fn pipes(args: &[String]) -> (File, File) {
	use std::os::fd::FromRawFd;
	assert!(args.iter().any(|arg| arg == "--remote-debugging-pipe"));
	// SAFETY: the program that starts this one gives it these two pipes, and nothing else uses them.
	unsafe { (File::from_raw_fd(3), File::from_raw_fd(4)) }
}

#[cfg(windows)]
fn pipes(args: &[String]) -> (File, File) {
	use std::os::windows::io::FromRawHandle;
	let numbers = args
		.iter()
		.find_map(|arg| arg.strip_prefix("--remote-debugging-io-pipes="));
	let (input, output) = numbers.unwrap().split_once(',').unwrap();
	let file = |number: &str| {
		// SAFETY: the program that starts this one gives it these two pipes, and nothing else uses them.
		unsafe { File::from_raw_handle(number.parse::<usize>().unwrap() as _) }
	};
	(file(input), file(output))
}

/// What the page sees of the card.
fn card() -> Value {
	json!({ "result": { "value": {
		"webgpu": { "vendor": "nvidia", "architecture": "a", "description": "", "software": false },
		"webgl": "ANGLE (NVIDIA)",
	} } })
}

impl Fake {
	fn write(&mut self, message: Value) {
		let mut bytes = message.to_string().into_bytes();
		bytes.push(0);
		// The program may already be gone.
		let _ = self.output.write_all(&bytes);
	}

	fn event(&mut self, method: &str, params: Value) {
		self.write(json!({ "method": method, "params": params }));
	}

	fn page_event(&mut self, method: &str, params: Value) {
		self.write(json!({ "method": method, "params": params, "sessionId": "session-1" }));
	}

	fn paused(&mut self, id: &str, frame: &str, url: &str) {
		let request = json!({
			"requestId": id, "frameId": frame, "resourceType": "Document", "request": { "url": url },
		});
		self.event("Fetch.requestPaused", request);
	}

	fn attached(&mut self, kind: &str, target: &str, session: &str, url: &str) {
		let info = json!({ "targetId": target, "type": kind, "url": url });
		let attached =
			json!({ "sessionId": session, "targetInfo": info, "waitingForDebugger": true });
		self.event("Target.attachedToTarget", attached);
	}

	fn receive(&mut self, message: &Value) {
		let method = message["method"].as_str().unwrap();
		if method == "Page.addScriptToEvaluateOnNewDocument" {
			if self.incident == "slow-page" {
				self.answers_later(&message["id"]);
				return;
			}
			self.listens.store(true, Ordering::SeqCst);
		}
		if self.incident == "silent-card" && method == "SystemInfo.getInfo" {
			self.closes_later();
			return;
		}
		let expression = message["params"]["expression"].as_str().unwrap_or_default();
		let asks_card = expression.contains("requestAdapter");
		if self.incident.starts_with("late-card") && asks_card {
			self.answers_when_told(message);
			return;
		}
		if self.incident == "busy-page" && method == "Runtime.evaluate" && !self.listened {
			self.listened = true;
			// Longer than what the program waits for the card.
			std::thread::sleep(std::time::Duration::from_secs(6));
			// The end, if the program gave up before this answer.
			self.closes_later();
		}
		// A refused window. A real one that is closed before this answer leaves the page frozen.
		if method == "Runtime.runIfWaitingForDebugger" && message["sessionId"] == "session-2" {
			if self.incident == "wanders" {
				self.resumes_later(message);
			}
			return;
		}
		let params = &message["params"];
		let result = match method {
			"Browser.getVersion" => json!({ "product": "Chrome/159.0.8100.0" }),
			"Page.navigate" if self.incident == "unreachable" => json!({ "errorText": "net::ERR" }),
			"Page.createIsolatedWorld" => json!({ "executionContextId": 7 }),
			"Runtime.evaluate" if asks_card => card(),
			"Runtime.evaluate" if expression.contains("responseStatus") => {
				let status = if self.incident == "late-card-refused" {
					403
				} else {
					200
				};
				json!({ "result": { "value": status } })
			}
			"SystemInfo.getInfo" => {
				json!({ "gpu": { "auxAttributes": { "glRenderer": "ANGLE" } } })
			}
			_ => json!({}),
		};
		self.write(json!({ "id": message["id"], "result": result }));
		match method {
			"Browser.setDownloadBehavior" => {
				self.downloads = params["downloadPath"].as_str().map(PathBuf::from);
			}
			// The pages also ask, each for its frames.
			"Target.setAutoAttach" if message["sessionId"].is_null() => {
				self.attached("page", PAGE, "session-1", "data:text/html,x");
			}
			"Page.navigate" if self.incident != "unreachable" => {
				self.address = params["url"].as_str().unwrap().to_string();
				self.paused("first", PAGE, &self.address.clone());
			}
			"Fetch.continueRequest" if params["requestId"] == "first" => {
				if !self.listens.load(Ordering::SeqCst) {
					self.closes_later();
					return;
				}
				let frame = json!({ "id": PAGE, "url": self.address });
				self.page_event("Page.frameNavigated", json!({ "frame": frame }));
				self.page_event("Page.loadEventFired", json!({}));
			}
			"SystemInfo.getInfo" => self.act(),
			"Browser.close" => std::process::exit(0),
			_ => {}
		}
		if let Some(place) = self
			.expected
			.iter()
			.position(|expected| *expected == method)
		{
			self.expected.remove(place);
			if self.expected.is_empty() {
				self.user_closes();
			}
		}
	}

	fn answers_later(&self, id: &Value) {
		let (mut output, listens) = (self.output.try_clone().unwrap(), self.listens.clone());
		let message = json!({ "id": id, "result": {} });
		std::thread::spawn(move || {
			std::thread::sleep(std::time::Duration::from_millis(500));
			listens.store(true, Ordering::SeqCst);
			let _ = output.write_all(format!("{message}\0").as_bytes());
		});
	}

	/// The card answers once the test has put a file there, and not after a delay: whatever the speed of the computer,
	/// it is too late.
	fn answers_when_told(&self, asked: &Value) {
		let (mut output, mut log) = (
			self.output.try_clone().unwrap(),
			self.log.try_clone().unwrap(),
		);
		let log_file = std::env::var_os("FAKE_BROWSER_LOG").expect("a file");
		let told = PathBuf::from(log_file).with_file_name("card");
		let message =
			json!({ "id": asked["id"], "sessionId": asked["sessionId"], "result": card() });
		std::thread::spawn(move || {
			while !told.exists() {
				std::thread::sleep(std::time::Duration::from_millis(20));
			}
			let _ = output.write_all(format!("{message}\0").as_bytes());
			writeln!(log, "{}", json!({ "method": "card told" })).unwrap();
		});
	}

	/// Written down too: what the program does before and after is what matters.
	fn resumes_later(&self, asked: &Value) {
		let (mut output, mut log) = (
			self.output.try_clone().unwrap(),
			self.log.try_clone().unwrap(),
		);
		let message = json!({ "id": asked["id"], "sessionId": asked["sessionId"], "result": {} });
		std::thread::spawn(move || {
			std::thread::sleep(std::time::Duration::from_millis(300));
			writeln!(log, "{}", json!({ "method": "resumed" })).unwrap();
			let _ = output.write_all(format!("{message}\0").as_bytes());
		});
	}

	/// Goes on reading meanwhile. Longer than what the program waits for the card.
	fn closes_later(&self) {
		let mut output = self.output.try_clone().unwrap();
		std::thread::spawn(move || {
			std::thread::sleep(std::time::Duration::from_secs(8));
			let params = json!({ "targetId": PAGE });
			let message = json!({ "method": "Target.targetDestroyed", "params": params });
			let _ = output.write_all(format!("{message}\0").as_bytes());
			std::process::exit(0);
		});
	}

	fn user_closes(&mut self) {
		self.event("Target.targetDestroyed", json!({ "targetId": PAGE }));
		std::process::exit(0);
	}

	/// The incident, once the page is loaded.
	fn act(&mut self) {
		match self.incident.as_str() {
			"wanders" => {
				// The end, if the program does not do all that is expected.
				self.closes_later();
				self.expected = vec![
					"Fetch.failRequest",
					"Fetch.failRequest",
					"Fetch.failRequest",
					"Runtime.releaseObjectGroup",
					"Target.closeTarget",
					"Browser.cancelDownload",
				];
				self.paused("second", PAGE, ELSEWHERE);
				self.paused("third", "frame-1", ELSEWHERE);
				self.attached("page", "page-2", "session-2", ELSEWHERE);
				// The refused window asks for an admitted page before it disappears.
				self.paused("fourth", "page-2", &self.address.clone());
				let frame = self.address.clone();
				self.attached("iframe", "frame-2", "session-3", &frame);
				let download = json!({ "guid": "g1", "url": ELSEWHERE, "suggestedFilename": "a" });
				self.page_event("Runtime.consoleAPICalled", json!({ "type": "log" }));
				let link = json!({ "name": "gripforgeRefused", "payload": "mailto:" });
				self.page_event("Runtime.bindingCalled", link);
				self.event("Browser.downloadWillBegin", download);
			}
			"mute-window" => {
				self.closes_later();
				self.expected = vec!["Target.closeTarget"];
				self.attached("page", "page-2", "session-2", ELSEWHERE);
			}
			"escapes" => {
				let frame = json!({ "id": PAGE, "url": ELSEWHERE });
				self.page_event("Page.frameNavigated", json!({ "frame": frame }));
			}
			"crashes" => std::process::exit(3),
			"saves" => {
				let origin = self.address.split("/embed/").next().unwrap();
				let url = format!("blob:{origin}/1");
				let folder = self.downloads.clone().unwrap();
				std::fs::create_dir_all(&folder).unwrap();
				std::fs::write(folder.join("g2"), "content").unwrap();
				let name = "../model.glb";
				let begin = json!({ "guid": "g2", "url": url, "suggestedFilename": name });
				self.event("Browser.downloadWillBegin", begin);
				self.event(
					"Browser.downloadProgress",
					json!({ "guid": "g2", "state": "completed" }),
				);
				// Left running: the program is asked to close once the file is there.
			}
			"interrupts" => {
				self.closes_later();
				self.expected = vec!["Page.createIsolatedWorld", "Runtime.evaluate"];
				let origin = self.address.split("/embed/").next().unwrap();
				let url = format!("blob:{origin}/1");
				let begin = json!({ "guid": "g3", "url": url, "suggestedFilename": "model.glb" });
				self.event("Browser.downloadWillBegin", begin);
				let end = json!({ "guid": "g3", "state": "canceled" });
				self.event("Browser.downloadProgress", end);
			}
			"asks" => {
				self.closes_later();
				self.expected = vec!["Fetch.continueRequest", "Fetch.continueRequest"];
				let origin = self.address.split("/embed/").next().unwrap();
				for (id, url) in [
					("script", format!("{origin}/a.js")),
					("elsewhere", ELSEWHERE.to_string()),
				] {
					self.event(
						"Fetch.requestPaused",
						json!({
							"requestId": id, "frameId": PAGE, "resourceType": "Script",
							"request": { "url": url, "headers": { "Accept": "*/*" } },
						}),
					);
				}
			}
			"stays" => {}
			_ => self.user_closes(),
		}
	}
}
