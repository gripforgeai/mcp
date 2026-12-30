//! Shared by the tests: the program with its own folders, and a server of this computer.
#![allow(dead_code)]

use serde_json::Value;
use std::collections::HashMap;
use std::env::consts::EXE_SUFFIX;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Output, Stdio};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};

/// Beside the test, not where it was compiled: a compiled test can then be run on another computer.
fn built(name: &str) -> PathBuf {
	let test = std::env::current_exe().unwrap();
	let folder = test.parent().unwrap().parent().unwrap();
	folder.join(format!("{name}{EXE_SUFFIX}"))
}

pub fn program() -> PathBuf {
	built("gripforge-studio-window")
}

pub fn fake_browser() -> PathBuf {
	built("examples/fake_browser")
}

/// A graphical session reached by the network, as far as the program can tell: something accepts its connections.
pub fn display() -> &'static str {
	static NAME: OnceLock<String> = OnceLock::new();
	NAME.get_or_init(|| {
		let server = TcpListener::bind("127.0.0.1:0").unwrap();
		let number = server.local_addr().unwrap().port() - 6000;
		std::thread::spawn(move || server.incoming().for_each(drop));
		format!("127.0.0.1:{number}")
	})
}

/// A user with an empty home folder.
pub struct Home(tempfile::TempDir);

impl Home {
	pub fn new() -> Self {
		Self(tempfile::tempdir().unwrap())
	}

	pub fn path(&self) -> &Path {
		self.0.path()
	}

	pub fn command(&self, args: &[&str]) -> Command {
		let mut command = Command::new(program());
		command.args(args).arg("--json");
		self.dress(&mut command);
		command
	}

	pub fn dress(&self, command: &mut Command) {
		for name in ["HOME", "XDG_DATA_HOME", "LOCALAPPDATA"] {
			command.env(name, self.path());
		}
		command.env_remove("GRIPFORGE_BROWSERS_DIR");
	}

	/// Opens the fake browser on an address of the embedded pages.
	pub fn open(&self, incident: &str, more: &[&str]) -> Command {
		let browser = fake_browser();
		let mut args = vec![
			"open",
			"--url-stdin",
			"--gpu",
			"default",
			"--browser-path",
			browser.to_str().unwrap(),
		];
		args.extend(more);
		let mut command = self.command(&args);
		command
			.env("FAKE_BROWSER", incident)
			.env("FAKE_BROWSER_LOG", self.path().join("log"));
		command
			.env_remove("WAYLAND_DISPLAY")
			.env("DISPLAY", display());
		command
	}

	/// What the fake browser received.
	pub fn log(&self) -> Vec<Value> {
		let text = std::fs::read_to_string(self.path().join("log")).unwrap_or_default();
		text.lines()
			.filter_map(|line| serde_json::from_str(line).ok())
			.collect()
	}

	pub fn received(&self, method: &str) -> Vec<Value> {
		self.log()
			.into_iter()
			.filter(|message| message["method"] == method)
			.collect()
	}

	/// The profiles left behind.
	pub fn profiles(&self) -> usize {
		let mut folder = self.path().to_path_buf();
		if cfg!(target_os = "macos") {
			folder.push("Library/Application Support");
		}
		std::fs::read_dir(folder.join("gripforge/studio-window")).map_or(0, Iterator::count)
	}
}

pub fn start(mut command: Command, input: &str) -> Child {
	let mut child = command
		.stdin(Stdio::piped())
		.stdout(Stdio::piped())
		.stderr(Stdio::piped())
		.spawn()
		.expect("the program starts");
	// Some commands end without reading it.
	let _ = child.stdin.as_mut().unwrap().write_all(input.as_bytes());
	child
}

pub struct Outcome {
	pub code: Option<i32>,
	pub events: Vec<Value>,
	pub text: String,
}

impl Outcome {
	pub fn types(&self) -> Vec<&str> {
		self.events
			.iter()
			.map(|event| event["type"].as_str().unwrap())
			.collect()
	}

	pub fn error(&self) -> &str {
		self.events
			.last()
			.and_then(|event| event["code"].as_str())
			.unwrap_or("none")
	}
}

/// Every line is checked against the published schema.
pub fn read(output: Output) -> Outcome {
	let text = String::from_utf8(output.stdout).unwrap();
	let events: Vec<Value> = text.lines().map(check).collect();
	let text = text + &String::from_utf8_lossy(&output.stderr);
	Outcome {
		code: output.status.code(),
		events,
		text,
	}
}

pub fn check(line: &str) -> Value {
	let schema: Value = serde_json::from_str(include_str!(concat!(
		env!("CARGO_MANIFEST_DIR"),
		"/schema/output.schema.json"
	)))
	.unwrap();
	let event: Value = serde_json::from_str(line).unwrap_or_else(|_| panic!("not JSON: {line}"));
	let validator = jsonschema::validator_for(&schema).unwrap();
	let errors: Vec<String> = validator
		.iter_errors(&event)
		.map(|error| error.to_string())
		.collect();
	assert!(errors.is_empty(), "{line}\n{errors:?}");
	event
}

pub fn run(command: Command, input: &str) -> Outcome {
	read(start(command, input).wait_with_output().unwrap())
}

/// Waits for something that another process does.
pub fn eventually(what: &str, mut done: impl FnMut() -> bool) {
	let end = Instant::now() + Duration::from_secs(20);
	while !done() {
		assert!(Instant::now() < end, "never happened: {what}");
		std::thread::sleep(Duration::from_millis(50));
	}
}

pub struct Request {
	pub path: String,
	pub headers: HashMap<String, String>,
}

/// A web server that only this computer reaches.
pub struct Server {
	pub origin: String,
	pub paths: Arc<Mutex<Vec<String>>>,
}

impl Server {
	pub fn start(answer: impl Fn(&Request, &mut TcpStream) + Send + Sync + 'static) -> Self {
		let listener = TcpListener::bind("127.0.0.1:0").unwrap();
		let origin = format!("http://127.0.0.1:{}", listener.local_addr().unwrap().port());
		let paths = Arc::new(Mutex::new(Vec::new()));
		let (seen, answer) = (paths.clone(), Arc::new(answer));
		std::thread::spawn(move || {
			for mut stream in listener.incoming().flatten() {
				let (seen, answer) = (seen.clone(), answer.clone());
				std::thread::spawn(move || {
					let _ = stream.set_read_timeout(Some(Duration::from_secs(10)));
					if let Some(request) = read_request(&stream) {
						seen.lock().unwrap().push(request.path.clone());
						answer(&request, &mut stream);
					}
				});
			}
		});
		Self { origin, paths }
	}

	pub fn paths(&self) -> Vec<String> {
		self.paths.lock().unwrap().clone()
	}
}

fn read_request(stream: &TcpStream) -> Option<Request> {
	let mut lines = BufReader::new(stream.take(16 * 1024))
		.lines()
		.map_while(Result::ok);
	let path = lines.next()?.split_whitespace().nth(1)?.to_string();
	let headers = lines
		.take_while(|line| !line.is_empty())
		.filter_map(|line| {
			let (name, value) = line.split_once(':')?;
			Some((name.to_lowercase(), value.trim().to_string()))
		})
		.collect();
	Some(Request { path, headers })
}

pub fn respond(stream: &mut TcpStream, head: &str, body: &[u8]) {
	let head = format!(
		"HTTP/1.1 {head}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
		body.len()
	);
	let _ = stream
		.write_all(head.as_bytes())
		.and_then(|()| stream.write_all(body));
}
