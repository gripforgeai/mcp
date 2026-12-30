//! The DevTools protocol of Chromium, through two pipes: no port is opened on the computer, and the
//! browser stops by itself when they are closed, however this program ends.

use serde_json::{Value, json};
use std::collections::VecDeque;
use std::io::{BufRead, BufReader, PipeReader, PipeWriter, Write};
use std::sync::mpsc::{Receiver, Sender, channel};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

#[derive(Debug)]
pub enum Message {
	Event {
		session: Option<String>,
		method: String,
		params: Value,
	},
	Answer {
		id: u64,
		result: Result<Value, String>,
	},
	/// The browser closed its side.
	Closed,
	/// The caller asks to close the window.
	Stop,
}

pub struct DevTools {
	writer: Option<PipeWriter>,
	sender: Sender<Message>,
	receiver: Receiver<Message>,
	waiting: VecDeque<Message>,
	next: u64,
}

impl DevTools {
	pub fn new(reader: PipeReader, writer: PipeWriter) -> Self {
		let (sender, receiver) = channel();
		let events = sender.clone();
		std::thread::spawn(move || {
			let mut reader = BufReader::new(reader);
			loop {
				let mut bytes = Vec::new();
				if !matches!(reader.read_until(0, &mut bytes), Ok(count) if count > 0) {
					let _ = events.send(Message::Closed);
					return;
				}
				bytes.pop();
				let message = serde_json::from_slice(&bytes).ok();
				if let Some(message) = &message {
					trace('<', message);
				}
				if let Some(message) = message.and_then(understand)
					&& events.send(message).is_err()
				{
					return;
				}
			}
		});
		Self {
			writer: Some(writer),
			sender,
			receiver,
			waiting: VecDeque::new(),
			next: 0,
		}
	}

	/// To add messages from elsewhere.
	pub fn sender(&self) -> Sender<Message> {
		self.sender.clone()
	}

	/// The answer comes later, as a message with this number. A browser that is gone says so by `Closed`.
	pub fn send(&mut self, session: Option<&str>, method: &str, params: Value) -> u64 {
		self.next += 1;
		let mut message = json!({ "id": self.next, "method": method, "params": params });
		if let Some(session) = session {
			message["sessionId"] = json!(session);
		}
		trace('>', &message);
		let mut bytes = message.to_string().into_bytes();
		bytes.push(0);
		if let Some(writer) = &mut self.writer {
			let _ = writer.write_all(&bytes);
		}
		self.next
	}

	/// Waits for the answer. What arrives meanwhile is kept for `next`.
	pub fn call(&mut self, method: &str, params: Value, limit: Duration) -> Result<Value, String> {
		let wanted = self.send(None, method, params);
		let end = Instant::now() + limit;
		loop {
			match self
				.receiver
				.recv_timeout(end.saturating_duration_since(Instant::now()))
			{
				Ok(Message::Answer { id, result }) if id == wanted => return result,
				Ok(Message::Closed) => {
					self.waiting.push_back(Message::Closed);
					return Err("the browser stopped".into());
				}
				Ok(message) => self.waiting.push_back(message),
				Err(_) => return Err("the browser does not answer".into()),
			}
		}
	}

	/// None when nothing came before the end of the delay.
	pub fn next(&mut self, limit: Option<Duration>) -> Option<Message> {
		if let Some(message) = self.waiting.pop_front() {
			return Some(message);
		}
		match limit {
			None => self.receiver.recv().ok(),
			Some(limit) => self.receiver.recv_timeout(limit).ok(),
		}
	}

	/// Tells the browser to stop, if it did not understand `Browser.close`.
	pub fn hang_up(&mut self) {
		self.writer = None;
	}
}

/// For the tests, and absent from the program that is distributed: the names of the messages, never what
/// they hold, in the file that the variable `STUDIO_WINDOW_TRACE` gives.
fn trace(way: char, message: &Value) {
	if !cfg!(debug_assertions) {
		return;
	}
	let Some(path) = std::env::var_os("STUDIO_WINDOW_TRACE") else {
		return;
	};
	let kind = match message.get("error") {
		Some(_) => "error",
		None => "answer",
	};
	let now = SystemTime::now().duration_since(UNIX_EPOCH);
	let line = format!(
		"{} {way} {} {} {}\n",
		now.unwrap_or_default().as_millis() % 1_000_000,
		message["id"],
		message["sessionId"]
			.as_str()
			.unwrap_or("-")
			.get(..4)
			.unwrap_or("-"),
		message["method"].as_str().unwrap_or(kind),
	);
	let file = std::fs::OpenOptions::new()
		.create(true)
		.append(true)
		.open(path);
	let _ = file.and_then(|mut file| file.write_all(line.as_bytes()));
}

fn understand(mut value: Value) -> Option<Message> {
	if let Some(id) = value["id"].as_u64() {
		let result = match value.get("error") {
			Some(error) => Err(error["message"].as_str().unwrap_or("refused").to_string()),
			None => Ok(value["result"].take()),
		};
		return Some(Message::Answer { id, result });
	}
	Some(Message::Event {
		session: value["sessionId"].as_str().map(String::from),
		method: value["method"].as_str()?.to_string(),
		params: value["params"].take(),
	})
}
