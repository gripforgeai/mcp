//! One window on one address: what it may show, what it tells, and when it stops.

use crate::address::{Access, Address, Origins, origin_name};
use crate::args::OpenOptions;
use crate::browser::Browser;
use crate::devtools::{DevTools, Message};
use crate::gpu::GpuPlan;
use crate::launch::{Running, START_PAGE};
use crate::report::{Code, Failure, Reporter};
use crate::system::System;
use serde_json::{Value, json};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::mpsc::Sender;
use std::time::{Duration, Instant};

const START: Duration = Duration::from_secs(30);
/// For the graphics card to say its name, once the page has told what its server answered. Some never do.
const CARD: Duration = Duration::from_secs(5);
/// For a refused window to say that it is no longer paused. It is closed after that, even without an answer.
const RESUME: Duration = Duration::from_secs(2);

/// What `links.js` calls, out of reach of the scripts of the page.
const LINKS: &str = "gripforgeRefused";

/// What the browser is asked to do before anything is shown.
fn lock_down(
	tools: &mut DevTools,
	downloads: Option<&Path>,
	access: Option<&Access>,
) -> Result<(), String> {
	// The document of a page, of a frame or of a new window, and each of its redirects.
	let mut patterns = vec![json!({ "urlPattern": "*", "resourceType": "Document" })];
	// Whatever is asked of the protected server, by a page or a worker.
	patterns.extend(access.map(|access| json!({ "urlPattern": access.pattern() })));
	tools.call("Fetch.enable", json!({ "patterns": patterns }), START)?;
	let downloads = match downloads {
		// Received apart under another name, then moved once its origin is checked.
		Some(folder) => {
			json!({ "behavior": "allowAndName", "downloadPath": folder, "eventsEnabled": true })
		}
		None => json!({ "behavior": "deny", "eventsEnabled": true }),
	};
	tools.call("Browser.setDownloadBehavior", downloads, START)?;
	tools.call(
		"Target.setDiscoverTargets",
		json!({ "discover": true }),
		START,
	)?;
	// A new window waits, and is closed before it loads anything.
	let attach = json!({ "autoAttach": true, "waitForDebuggerOnStart": true, "flatten": true });
	tools.call("Target.setAutoAttach", attach, START)?;
	Ok(())
}

pub struct Request<'a> {
	pub address: &'a Address,
	pub origins: &'a Origins,
	/// For the server that asks for headers.
	pub access: Option<&'a Access>,
	pub options: &'a OpenOptions,
	/// The number of the program that started this one, read by `caller` before anything else.
	pub caller: u32,
	pub browser: &'a Browser,
	pub gpu: &'a GpuPlan,
}

pub fn open(system: &System, request: &Request, reporter: &mut Reporter) -> Result<(), Failure> {
	let (mut running, mut tools) =
		Running::start(system, request.browser, request.options.size, request.gpu)?;
	watch(
		&tools.sender(),
		request.options.close_with_stdin,
		request.caller,
	);

	let Ok(version) = tools.call("Browser.getVersion", json!({}), START) else {
		return Err(running.explain());
	};
	let incoming = running.profile().join("incoming");
	let receives = request.options.download_dir.is_some();
	lock_down(
		&mut tools,
		receives.then_some(incoming.as_path()),
		request.access,
	)
	.map_err(|_| {
		Failure::new(
			Code::BrowserUnusable,
			"This browser does not accept to be restricted.",
		)
	})?;
	reporter.say(
		json!({
			"type": "opened",
			"browser": {
				"source": request.browser.source.name(),
				"version": version["product"].as_str().and_then(|name| name.split('/').nth(1)),
				"process": running.process(),
			},
			"gpu": request.gpu.to_json(),
		}),
		"Window opened.",
	);

	let mut window = Window {
		request,
		reporter,
		tools,
		incoming,
		page: None,
		closing: HashSet::new(),
		resuming: HashMap::new(),
		asked_for: false,
		arrived: false,
		loaded: false,
		tell_by: None,
		asked: HashMap::new(),
		status: json!(null),
		seen: json!(null),
		card: json!(null),
		saving: HashMap::new(),
	};
	let end = window.follow();
	let Window { mut tools, .. } = window;
	tools.send(None, "Browser.close", json!({}));
	let mut status = running.wait();
	if status.is_none() {
		tools.hang_up();
		status = running.wait();
	}
	drop(running);

	let by = match end? {
		End::Caller => "caller",
		End::User => "user",
		End::Gone if status.is_some_and(|status| status.success()) => "user",
		End::Gone => {
			return Err(Failure::new(
				Code::BrowserCrashed,
				"The browser stopped suddenly.",
			));
		}
	};
	reporter.say(json!({ "type": "closed", "by": by }), "Window closed.");
	Ok(())
}

/// The program that started this one. 0 on Windows, which keeps the number of a program that ended: there,
/// only the standard input tells.
pub fn caller() -> u32 {
	#[cfg(unix)]
	return std::os::unix::process::parent_id();
	#[cfg(not(unix))]
	0
}

/// The reasons to stop that come from outside the window.
fn watch(sender: &Sender<Message>, with_stdin: bool, started_by: u32) {
	let signal = sender.clone();
	// Can only be set once in a program. A second window in the same one would keep the first handler.
	let _ = ctrlc::set_handler(move || {
		let _ = signal.send(Message::Stop);
	});
	if with_stdin {
		let sender = sender.clone();
		std::thread::spawn(move || {
			let _ = std::io::copy(&mut std::io::stdin().lock(), &mut std::io::sink());
			let _ = sender.send(Message::Stop);
		});
	}
	// The program that started this one is gone when its place is taken by another.
	let sender = sender.clone();
	std::thread::spawn(move || {
		while caller() == started_by {
			std::thread::sleep(Duration::from_secs(1));
		}
		let _ = sender.send(Message::Stop);
	});
}

enum End {
	User,
	Caller,
	/// The browser stopped: its exit code tells why.
	Gone,
}

/// The commands whose answer matters.
enum Asked {
	/// The page tells its events, and will have the script of its title.
	Ready,
	Navigation,
	World,
	/// What the server answered, and the world where the card is then asked for.
	Status(Value),
	Adapter,
	Card,
	/// Where to show what became of a file, and what to say.
	Notice(Value),
}

struct Page {
	target: String,
	session: String,
}

struct Window<'a, 'b> {
	request: &'a Request<'a>,
	reporter: &'b mut Reporter,
	tools: DevTools,
	incoming: PathBuf,
	page: Option<Page>,
	/// Windows that were refused: they load nothing while they disappear.
	closing: HashSet<String>,
	/// Those to close, by the number of the command that ends their pause, and when to stop waiting for it.
	resuming: HashMap<u64, (String, Instant)>,
	/// The address was given to the page.
	asked_for: bool,
	/// The page asked for replaced the start page.
	arrived: bool,
	loaded: bool,
	/// When `loaded` is told, with or without the name of the card.
	tell_by: Option<Instant>,
	asked: HashMap<u64, Asked>,
	/// What the server answered to the page.
	status: Value,
	seen: Value,
	card: Value,
	/// Files being received: their number, and the name they will have.
	saving: HashMap<String, String>,
}

impl Window<'_, '_> {
	fn follow(&mut self) -> Result<End, Failure> {
		loop {
			let left = |end: Instant| end.saturating_duration_since(Instant::now());
			let limit = match self.tell_by {
				Some(end) => Some(left(end)),
				None => (!self.asked_for).then_some(START),
			};
			// Looked at first: a page that never stops sending events would hide the end of the delay.
			if limit.is_some_and(|limit| limit.is_zero()) {
				self.tell_loaded();
				continue;
			}
			self.close_late();
			let resume = self.resuming.values().map(|(_, end)| left(*end)).min();
			let limit = limit.into_iter().chain(resume).min();
			let Some(message) = self.tools.next(limit) else {
				if self.tell_by.is_some() || resume.is_some() {
					continue;
				}
				return Err(Failure::new(
					Code::BrowserStart,
					"The browser showed no window.",
				));
			};
			let end = match message {
				Message::Stop => Some(End::Caller),
				Message::Closed => Some(End::Gone),
				Message::Answer { id, result } => {
					self.answer(id, result)?;
					None
				}
				Message::Event {
					session,
					method,
					params,
				} => self.event(session.as_deref(), &method, &params)?,
			};
			if let Some(end) = end {
				return Ok(end);
			}
		}
	}

	/// Sends a command to the page.
	fn page(&mut self, method: &str, params: Value) -> u64 {
		let session = self.page.as_ref().map(|page| page.session.clone());
		self.tools.send(session.as_deref(), method, params)
	}

	fn ask(&mut self, asked: Asked, method: &str, params: Value) {
		let id = self.page(method, params);
		self.asked.insert(id, asked);
	}

	fn event(
		&mut self,
		session: Option<&str>,
		method: &str,
		params: &Value,
	) -> Result<Option<End>, Failure> {
		let text = |name: &str| params[name].as_str().unwrap_or_default();
		let is_page = self
			.page
			.as_ref()
			.is_some_and(|page| session == Some(&page.session));
		match method {
			"Target.attachedToTarget" => self.attached(params),
			"Target.targetCreated" => {
				// The developer tools would show the address, and could change the page.
				let info = &params["targetInfo"];
				if info["url"]
					.as_str()
					.is_some_and(|url| url.starts_with("devtools:"))
				{
					self.close_target(&info["targetId"]);
				}
			}
			"Target.targetDestroyed" => {
				if self
					.page
					.as_ref()
					.is_some_and(|page| page.target == text("targetId"))
				{
					return Ok(Some(End::User));
				}
			}
			"Target.targetCrashed" => {
				if self
					.page
					.as_ref()
					.is_some_and(|page| page.target == text("targetId"))
				{
					return Err(Failure::new(
						Code::PageCrashed,
						"The page stopped suddenly.",
					));
				}
			}
			"Fetch.requestPaused" if params["resourceType"] == "Document" => {
				self.document(session, params);
			}
			// Only asked for the headers: the rules of the page decide of the rest.
			"Fetch.requestPaused" => self.let_go(session, params),
			"Page.frameNavigated" if is_page => self.navigated(&params["frame"])?,
			"Page.loadEventFired" if is_page && self.arrived && !self.loaded => {
				self.loaded = true;
				let frame = self.page.as_ref().map(|page| page.target.clone());
				let world = json!({ "frameId": frame, "worldName": "gripforge" });
				self.ask(Asked::World, "Page.createIsolatedWorld", world);
			}
			"Runtime.bindingCalled" if text("name") == LINKS => {
				self.refused("application", text("payload"));
			}
			// What the page writes in its console is ignored, and must not be kept in memory for us.
			"Runtime.consoleAPICalled" | "Runtime.exceptionThrown" => {
				let group = json!({ "objectGroup": "console" });
				self.tools
					.send(session, "Runtime.releaseObjectGroup", group);
			}
			"Browser.downloadWillBegin" => self.saving(params),
			"Browser.downloadProgress" => match text("state") {
				"completed" => self.saved(text("guid")),
				"canceled" => {
					if let Some(name) = self.saving.remove(text("guid")) {
						self.not_saved(&name, "interrupted");
					}
				}
				_ => {}
			},
			_ => {}
		}
		Ok(None)
	}

	/// The refused windows that did not answer in time.
	fn close_late(&mut self) {
		let now = Instant::now();
		let late: Vec<_> = self
			.resuming
			.extract_if(|_, (_, end)| *end <= now)
			.collect();
		for (_, (target, _)) in late {
			self.close_target(&json!(target));
		}
	}

	fn close_target(&mut self, target: &Value) {
		self.tools
			.send(None, "Target.closeTarget", json!({ "targetId": target }));
	}

	fn attached(&mut self, params: &Value) {
		let info = &params["targetInfo"];
		let session = params["sessionId"].as_str().unwrap_or_default().to_string();
		let is_window = info["type"] == "page";
		if is_window && self.page.is_some() {
			let target = info["targetId"].as_str().unwrap_or_default();
			self.closing.insert(target.to_string());
			// It shares the process of the page, which is paused with it. A window that closes first takes the end of
			// the pause with it, and the page stays frozen: it is only closed once it has answered.
			let id = self
				.tools
				.send(Some(&session), "Runtime.runIfWaitingForDebugger", json!({}));
			let end = Instant::now() + RESUME;
			self.resuming.insert(id, (target.to_string(), end));
			self.refused("window", info["url"].as_str().unwrap_or_default());
			return;
		}
		if is_window {
			let target = info["targetId"].as_str().unwrap_or_default().to_string();
			self.page = Some(Page {
				target,
				session: session.clone(),
			});
			self.guard_frame(&session);
			let title = json!({ "source": include_str!("title.js"), "worldName": "gripforge" });
			// The address waits for this answer. Before it, a page would come without telling anything.
			self.ask(Asked::Ready, "Page.addScriptToEvaluateOnNewDocument", title);
		} else if info["type"] == "iframe" {
			// A frame of another admitted site has its own process, so its own session.
			self.guard_frame(&session);
		}
		if params["waitingForDebugger"] == true {
			self.tools
				.send(Some(&session), "Runtime.runIfWaitingForDebugger", json!({}));
		}
	}

	/// A link to another application never becomes a request: only the page itself can stop it.
	fn guard_frame(&mut self, session: &str) {
		let mut send = |method: &str, params: Value| self.tools.send(Some(session), method, params);
		// The browser only tells its windows: each page and frame tells what it holds. All of it and not the frames
		// only: Chromium pauses the workers whatever this filter says, and those that it hides would never start.
		let frames = json!({
			"autoAttach": true, "waitForDebuggerOnStart": true, "flatten": true,
			"filter": [
				{ "type": "browser", "exclude": true },
				{ "type": "tab", "exclude": true },
				// The windows are told by the browser.
				{ "type": "page", "exclude": true },
				{},
			],
		});
		send("Target.setAutoAttach", frames);
		send("Page.enable", json!({}));
		let tell = json!({ "name": LINKS, "executionContextName": "gripforge" });
		// Without it, the name below is never there.
		send("Runtime.enable", json!({}));
		send("Runtime.addBinding", tell);
		let links = json!({ "source": include_str!("links.js"), "worldName": "gripforge" });
		send("Page.addScriptToEvaluateOnNewDocument", links);
	}

	/// First guard: a document of another origin is stopped before any request leaves.
	fn document(&mut self, session: Option<&str>, params: &Value) {
		let url = params["request"]["url"].as_str().unwrap_or_default();
		let id = &params["requestId"];
		let is_closing = params["frameId"]
			.as_str()
			.is_some_and(|frame| self.closing.contains(frame));
		if (self.request.origins.admit(url) || url == START_PAGE) && !is_closing {
			self.let_go(session, params);
			return;
		}
		// "Aborted" leaves the current page in place, where another reason would show an error page.
		let answer = json!({ "requestId": id, "errorReason": "Aborted" });
		self.tools.send(session, "Fetch.failRequest", answer);
		if is_closing {
			return;
		}
		let is_page = self
			.page
			.as_ref()
			.is_some_and(|page| params["frameId"] == *page.target);
		self.refused(if is_page { "navigation" } else { "frame" }, url);
	}

	/// Lets a request leave, with the headers of access when it goes to their server. The browser forgets them if that
	/// server answers with a redirect: the next request is told apart.
	fn let_go(&mut self, session: Option<&str>, params: &Value) {
		let request = &params["request"];
		let url = request["url"].as_str().unwrap_or_default();
		let mut answer = json!({ "requestId": params["requestId"] });
		if let Some(headers) = self
			.request
			.access
			.and_then(|access| access.complete(url, &request["headers"]))
		{
			answer["headers"] = headers;
		}
		self.tools.send(session, "Fetch.continueRequest", answer);
	}

	/// Second guard: whatever the way, the window never stays on another origin.
	fn navigated(&mut self, frame: &Value) -> Result<(), Failure> {
		if !frame["parentId"].is_null() {
			return Ok(());
		}
		let url = frame["url"].as_str().unwrap_or_default();
		if self.request.origins.admit(url) && frame["unreachableUrl"].is_null() {
			if !self.arrived {
				self.arrived = true;
				// "Back" must not return to the start page.
				self.page("Page.resetNavigationHistory", json!({}));
			}
			return Ok(());
		}
		if !self.arrived && url.starts_with("data:") {
			return Ok(());
		}
		if !frame["unreachableUrl"].is_null() || url.starts_with("chrome-error:") {
			return Err(unreachable_page());
		}
		Err(Failure::new(
			Code::PageLeft,
			format!(
				"The page went to {}, which is not admitted.",
				origin_name(url)
			),
		))
	}

	fn answer(&mut self, id: u64, result: Result<Value, String>) -> Result<(), Failure> {
		// Also when it is an error: the window is to be closed anyway.
		if let Some((target, _)) = self.resuming.remove(&id) {
			self.close_target(&json!(target));
			return Ok(());
		}
		let Some(asked) = self.asked.remove(&id) else {
			return Ok(());
		};
		if matches!(asked, Asked::Ready) && result.is_err() {
			return Err(Failure::new(
				Code::BrowserUnusable,
				"This browser does not accept to be restricted.",
			));
		}
		let result = result.unwrap_or_default();
		match asked {
			Asked::Ready => {
				self.asked_for = true;
				let address = json!({ "url": self.request.address.secret() });
				self.ask(Asked::Navigation, "Page.navigate", address);
			}
			Asked::Navigation => {
				if result["errorText"].is_string() && !self.arrived {
					return Err(unreachable_page());
				}
			}
			// Before the card and apart from it: a card that is slow to answer must not take the status with it.
			Asked::World => {
				let world = result["executionContextId"].clone();
				let script = json!({
					"expression": include_str!("status.js"),
					"contextId": world,
					"returnByValue": true,
				});
				self.ask(Asked::Status(world), "Runtime.evaluate", script);
			}
			Asked::Status(world) => {
				self.status = result["result"]["value"].clone();
				// From here only: until then, a busy page would use up the time of the card.
				self.tell_by = Some(Instant::now() + CARD);
				let script = json!({
					"expression": include_str!("adapter.js"),
					"contextId": world,
					"awaitPromise": true,
					"returnByValue": true,
				});
				self.ask(Asked::Adapter, "Runtime.evaluate", script);
			}
			Asked::Adapter => {
				self.seen = result["result"]["value"].clone();
				let id = self.tools.send(None, "SystemInfo.getInfo", json!({}));
				self.asked.insert(id, Asked::Card);
			}
			Asked::Card => {
				self.card = result["gpu"]["auxAttributes"]["glRenderer"].clone();
				self.tell_loaded();
			}
			Asked::Notice(what) => {
				let show = include_str!("notice.js");
				let script = json!({
					"expression": format!("{show}\ngripforgeNotice({what})"),
					"contextId": result["executionContextId"],
				});
				self.page("Runtime.evaluate", script);
			}
		}
		Ok(())
	}

	fn tell_loaded(&mut self) {
		// Once: an answer that comes too late is dropped.
		self.tell_by = None;
		self.asked
			.retain(|_, asked| matches!(asked, Asked::Notice(_)));
		let adapter = adapter(&self.seen, &self.card);
		let card = [
			&adapter["webgpu"]["description"],
			&adapter["webgl"],
			&adapter["browser"],
		]
		.into_iter()
		.find_map(|name| name.as_str().filter(|name| !name.is_empty()))
		.unwrap_or("unknown")
		.to_string();
		let event = json!({
			"type": "loaded",
			"origin": origin_name(self.request.address.secret()),
			"http_status": self.status,
			"adapter": adapter,
		});
		self.reporter
			.say(event, &format!("Page loaded. Graphics card: {card}."));
	}

	/// Shows the user what became of a file, in the window. Nothing depends on it.
	fn notice(&mut self, what: Value) {
		let frame = self.page.as_ref().map(|page| page.target.clone());
		let world = json!({ "frameId": frame, "worldName": "gripforge" });
		self.ask(Asked::Notice(what), "Page.createIsolatedWorld", world);
	}

	fn refused(&mut self, what: &str, url: &str) {
		let origin = origin_name(url);
		self.reporter.say(
			json!({ "type": "refused", "what": what, "origin": origin }),
			&format!("Refused: {what} to {origin}."),
		);
	}

	fn saving(&mut self, params: &Value) {
		let url = params["url"].as_str().unwrap_or_default();
		let guid = params["guid"].as_str().unwrap_or_default().to_string();
		let is_on = self.request.options.download_dir.is_some();
		if is_on && self.request.origins.admit(url) {
			let name = params["suggestedFilename"].as_str().unwrap_or_default();
			self.saving.insert(guid, clean_name(name));
		} else {
			self.tools
				.send(None, "Browser.cancelDownload", json!({ "guid": guid }));
			self.refused("download", url);
			self.notice(json!({ "what": if is_on { "origin" } else { "off" } }));
		}
	}

	fn saved(&mut self, guid: &str) {
		// A file that was refused stays in the profile, and disappears with it.
		let Some(name) = self.saving.remove(guid) else {
			return;
		};
		let Some(folder) = &self.request.options.download_dir else {
			return;
		};
		let received = self.incoming.join(clean_name(guid));
		match put(&received, folder, &name) {
			Ok(path) => {
				let place = path.display().to_string();
				self.reporter.say(
					json!({ "type": "downloaded", "path": path }),
					&format!("Saved: {place}"),
				);
				self.notice(json!({ "what": "saved", "path": place }));
			}
			Err(error) => self.not_saved(&name, &error.kind().to_string()),
		}
	}

	fn not_saved(&mut self, name: &str, reason: &str) {
		self.reporter.say(
			json!({ "type": "download_failed", "name": name, "reason": reason }),
			&format!("Not saved: {name} ({reason})."),
		);
		self.notice(json!({ "what": "failed", "name": name, "reason": reason }));
	}
}

fn unreachable_page() -> Failure {
	Failure::new(Code::PageUnreachable, "The page could not be reached.")
}

/// What the page sees, and what the browser itself draws with.
fn adapter(seen: &Value, card: &Value) -> Value {
	let has_nvidia = |value: &Value| {
		value
			.as_str()
			.is_some_and(|text| text.to_lowercase().contains("nvidia"))
	};
	json!({
		"webgpu": seen["webgpu"],
		"webgl": seen["webgl"],
		"browser": card,
		"nvidia": has_nvidia(&seen["webgpu"]["vendor"]) || has_nvidia(&seen["webgl"]),
	})
}

/// A name suggested by a page: one file, visible, without the signs that a system refuses, nor those that show
/// another name than the real one.
fn clean_name(name: &str) -> String {
	/// In bytes. The systems stop at 255, and a number may be added.
	const LONGEST: usize = 200;
	let is_misleading = |c: char| matches!(c, '\u{200b}'..='\u{200f}' | '\u{202a}'..='\u{202e}' | '\u{2060}'..='\u{2069}' | '\u{feff}');
	let name: String = name
		.chars()
		.map(|c| {
			if c.is_control() || is_misleading(c) || r#"/\:*?"<>|"#.contains(c) {
				'_'
			} else {
				c
			}
		})
		.collect();
	let name = name.trim_matches(|c: char| c == '.' || c.is_whitespace());
	let (stem, extension) = match name.rsplit_once('.') {
		Some((stem, extension)) if extension.len() <= 20 => (stem, format!(".{extension}")),
		_ => (name, String::new()),
	};
	let end = stem.floor_char_boundary(LONGEST - extension.len());
	let stem = stem[..end].trim_end();
	// Windows gives these names to devices, whatever follows the first dot.
	let first = stem.split('.').next().unwrap_or_default().trim_end();
	let first = first.to_ascii_uppercase();
	let is_device = matches!(first.as_str(), "CON" | "PRN" | "AUX" | "NUL")
		|| (first.len() == 4
			&& (first.starts_with("COM") || first.starts_with("LPT"))
			&& first.ends_with(|c: char| c.is_ascii_digit()));
	match stem {
		"" => "file".into(),
		_ if is_device => format!("_{stem}{extension}"),
		_ => format!("{stem}{extension}"),
	}
}

/// Moves a file without ever replacing another one.
fn put(received: &Path, folder: &Path, name: &str) -> std::io::Result<PathBuf> {
	fs::create_dir_all(folder)?;
	let (stem, extension) = match name.rsplit_once('.') {
		Some((stem, extension)) => (stem, format!(".{extension}")),
		None => (name, String::new()),
	};
	for number in 1..1000 {
		let path = match number {
			1 => folder.join(name),
			_ => folder.join(format!("{stem} ({number}){extension}")),
		};
		let mut target = match fs::OpenOptions::new()
			.write(true)
			.create_new(true)
			.open(&path)
		{
			Ok(target) => target,
			Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => continue,
			Err(error) => return Err(error),
		};
		let copied =
			fs::File::open(received).and_then(|mut source| std::io::copy(&mut source, &mut target));
		if let Err(error) = copied {
			drop(target);
			let _ = fs::remove_file(&path);
			return Err(error);
		}
		let _ = fs::remove_file(received);
		return Ok(path);
	}
	Err(std::io::ErrorKind::AlreadyExists.into())
}

/// Opens an empty window for a moment, to read which card the browser really uses.
pub fn probe(system: &System, browser: &Browser, gpu: &GpuPlan) -> Result<Value, Failure> {
	// Never sent: the browser receives the page from this program. WebGPU wants a secure address.
	const PAGE: &str = "https://localhost/";
	let (mut running, mut tools) = Running::start(system, browser, (480, 320), gpu)?;
	let documents = json!({ "patterns": [{ "urlPattern": "*" }] });
	if tools.call("Fetch.enable", documents, START).is_err() {
		return Err(running.explain());
	}
	let wrong = |_| Failure::new(Code::BrowserStart, "The browser does not answer.");
	let attach = json!({ "autoAttach": true, "waitForDebuggerOnStart": false, "flatten": true });
	tools
		.call("Target.setAutoAttach", attach, START)
		.map_err(wrong)?;
	let mut page: Option<String> = None;
	let (mut enabled, mut evaluation) = (0, 0);
	let seen = loop {
		match tools.next(Some(START)) {
			Some(Message::Event { method, params, .. }) if method == "Target.attachedToTarget" => {
				if page.is_none() && params["targetInfo"]["type"] == "page" {
					page = params["sessionId"].as_str().map(String::from);
					enabled = tools.send(page.as_deref(), "Page.enable", json!({}));
				}
			}
			Some(Message::Event {
				method,
				params,
				session,
			}) if method == "Fetch.requestPaused" => {
				let answer = json!({ "requestId": params["requestId"], "responseCode": 200 });
				tools.send(session.as_deref(), "Fetch.fulfillRequest", answer);
			}
			Some(Message::Event { method, params, .. }) if method == "Page.frameNavigated" => {
				if params["frame"]["url"] == PAGE {
					let script = json!({
						"expression": include_str!("adapter.js"),
						"awaitPromise": true,
						"returnByValue": true,
					});
					evaluation = tools.send(page.as_deref(), "Runtime.evaluate", script);
				}
			}
			// Not before: the page would come without telling it.
			Some(Message::Answer { id, .. }) if id == enabled => {
				tools.send(page.as_deref(), "Page.navigate", json!({ "url": PAGE }));
			}
			Some(Message::Answer { id, result }) if id == evaluation => {
				break result.unwrap_or_default()["result"]["value"].clone();
			}
			Some(Message::Closed) | None => return Err(running.explain()),
			Some(_) => {}
		}
	};
	let info = tools
		.call("SystemInfo.getInfo", json!({}), START)
		.unwrap_or_default();
	tools.send(None, "Browser.close", json!({}));
	running.wait();
	Ok(adapter(&seen, &info["gpu"]["auxAttributes"]["glRenderer"]))
}

#[cfg(test)]
mod tests {
	use super::*;

	#[test]
	fn a_suggested_name_is_one_visible_file() {
		assert_eq!(clean_name("model.glb"), "model.glb");
		assert_eq!(clean_name("../.ssh/config"), "_.ssh_config");
		assert_eq!(clean_name("a\\b:c\nd"), "a_b_c_d");
		for empty in ["", "..", " . "] {
			assert_eq!(clean_name(empty), "file");
		}
		assert_eq!(clean_name("model\u{202e}blg.exe"), "model_blg.exe");
		assert_eq!(clean_name("con.glb"), "_con.glb");
		assert_eq!(clean_name("LPT1"), "_LPT1");
		assert_eq!(clean_name("console.glb"), "console.glb");
		let long = clean_name(&format!("{}.glb", "é".repeat(300)));
		assert!(long.len() <= 200 && long.ends_with("é.glb"));
	}

	#[test]
	fn a_saved_file_replaces_nothing() {
		let folder = tempfile::tempdir().unwrap();
		let target = folder.path().join("saved");
		for expected in ["model.glb", "model (2).glb", "model (3).glb"] {
			let received = folder.path().join("received");
			fs::write(&received, expected).unwrap();
			let path = put(&received, &target, "model.glb").unwrap();
			assert_eq!(path, target.join(expected));
			assert_eq!(fs::read_to_string(path).unwrap(), expected);
			assert!(!received.exists());
		}
		assert!(put(&folder.path().join("absent"), &target, "other").is_err());
		assert!(!target.join("other").exists());
	}

	#[test]
	fn the_card_is_the_one_of_the_page() {
		let seen = json!({ "webgpu": { "vendor": "nvidia" }, "webgl": "ANGLE (Intel)" });
		assert_eq!(adapter(&seen, &json!(null))["nvidia"], true);
		let seen = json!({ "webgpu": null, "webgl": "ANGLE (Intel)" });
		assert_eq!(adapter(&seen, &json!("ANGLE (NVIDIA)"))["nvidia"], false);
		assert_eq!(adapter(&json!(null), &json!(null))["webgpu"], json!(null));
	}
}
