//! Everything the program says: one JSON object per line, or a sentence for a person.
//! An address never gets here: only its origin does.

use serde_json::{Value, json};
use std::io::Write;

pub const SCHEMA: &str = "gripforge.studio-window/1";

/// Why the program stopped. The codes are stable; the exit code groups them.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Code {
	Usage,
	AddressInvalid,
	AddressRefused,
	AddressFile,
	DisplayMissing,
	BrowserMissing,
	BrowserUnusable,
	BrowserStart,
	BrowserCrashed,
	Consent,
	NotPinned,
	Unsupported,
	DownloadUnusable,
	Download,
	Checksum,
	DiskFull,
	StoreBusy,
	Store,
	Gpu,
	PageUnreachable,
	PageLeft,
	PageCrashed,
}

impl Code {
	/// Name, exit code, and what to do about it.
	pub fn describe(self) -> (&'static str, u8, &'static str) {
		match self {
			Self::Usage => ("usage.invalid", 2, "Run the program with --help."),
			Self::AddressInvalid => (
				"address.invalid",
				2,
				"Give the complete address, as received, on the first line of the standard input.",
			),
			Self::AddressRefused => (
				"address.origin_refused",
				2,
				"Only the embedded pages of GripForge open here. For a page served by this computer, add --allow-local-origin.",
			),
			Self::AddressFile => (
				"address.file_unsafe",
				2,
				"Use a file that only you can read (mode 600), or the standard input.",
			),
			Self::DisplayMissing => (
				"display.missing",
				10,
				"No window can open here. Use the tools that need no window, or give the link to the user.",
			),
			Self::BrowserMissing => (
				"browser.missing",
				11,
				"With the agreement of the user, run \"browser install --accept-download\"; or install Google Chrome.",
			),
			Self::BrowserUnusable => (
				"browser.unusable",
				12,
				"Run \"doctor\" to see what is wrong with each browser. Installing Google Chrome with the package of its maker is the simplest way out.",
			),
			Self::BrowserStart => (
				"browser.start_failed",
				12,
				"Run \"doctor --probe\". Give the link to the user meanwhile.",
			),
			Self::BrowserCrashed => (
				"browser.crashed",
				12,
				"Open the page again, with a new link if it was already used.",
			),
			Self::Consent => (
				"download.consent_required",
				13,
				"Ask the user, showing the size, the origin and the terms, then add --accept-download.",
			),
			Self::NotPinned => (
				"download.not_pinned",
				14,
				"This version records no fingerprint for the download, so it refuses it. Install Google Chrome.",
			),
			Self::Unsupported => (
				"download.unsupported",
				14,
				"There is no download for this system. Install Google Chrome or Chromium.",
			),
			Self::DownloadUnusable => (
				"download.unusable",
				14,
				"Install Google Chrome with the package of its maker: this system lets it use its sandbox.",
			),
			Self::Download => (
				"download.failed",
				14,
				"Run the same command again: it goes on from where it stopped.",
			),
			Self::Checksum => (
				"download.checksum",
				14,
				"The file received is not the expected one and was deleted. Try again from another network.",
			),
			Self::DiskFull => (
				"disk.full",
				14,
				"Free some space, then run the same command again.",
			),
			Self::StoreBusy => (
				"store.busy",
				15,
				"Another program is using the shared browser. Close its windows or wait for it, then try again.",
			),
			Self::Store => (
				"store.failed",
				15,
				"Check that you can write in the folder of the shared browser.",
			),
			Self::Gpu => (
				"gpu.unavailable",
				16,
				"Use --gpu auto. \"doctor\" lists the graphics cards.",
			),
			Self::PageUnreachable => (
				"page.unreachable",
				17,
				"Check the connection, then ask for a new link.",
			),
			Self::PageLeft => (
				"page.left_origin",
				17,
				"The window was closed to protect the user. Ask for a new link.",
			),
			Self::PageCrashed => ("page.crashed", 17, "Ask for a new link and open it again."),
		}
	}
}

#[derive(Debug)]
pub struct Failure {
	pub code: Code,
	pub message: String,
	pub details: Option<Value>,
	/// Replaces the usual advice of the code.
	pub fix: Option<&'static str>,
}

impl Failure {
	pub fn new(code: Code, message: impl Into<String>) -> Self {
		Self {
			code,
			message: message.into(),
			details: None,
			fix: None,
		}
	}

	pub fn with(mut self, details: Value) -> Self {
		self.details = Some(details);
		self
	}

	/// The usual advice does not work here: gives the one of `other`.
	pub fn solved_like(mut self, other: &Self) -> Self {
		self.fix = Some(other.how_to_fix());
		self
	}

	pub fn how_to_fix(&self) -> &'static str {
		self.fix.unwrap_or(self.code.describe().2)
	}

	pub fn exit_code(&self) -> u8 {
		self.code.describe().1
	}

	pub fn to_json(&self) -> Value {
		let mut value = json!({
			"type": "error",
			"code": self.code.describe().0,
			"message": self.message,
			"how_to_fix": self.how_to_fix(),
		});
		if let Some(details) = &self.details {
			value["details"] = details.clone();
		}
		value
	}
}

pub struct Reporter {
	json: bool,
	out: Box<dyn Write>,
}

impl Reporter {
	pub fn new(json: bool, out: Box<dyn Write>) -> Self {
		Self { json, out }
	}

	/// `event` is an object with a `type`; `sentence` says the same thing to a person.
	pub fn say(&mut self, mut event: Value, sentence: &str) {
		let line = if self.json {
			event["schema"] = json!(SCHEMA);
			event.to_string()
		} else {
			sentence.to_string()
		};
		// Nobody reads any more: the window goes on, and stops with its own signals.
		let _ = writeln!(self.out, "{line}").and_then(|()| self.out.flush());
	}

	pub fn fail(&mut self, failure: &Failure) {
		let (code, fix) = (failure.code.describe().0, failure.how_to_fix());
		self.say(
			failure.to_json(),
			&format!("Error ({code}): {}\n{fix}", failure.message),
		);
	}
}
