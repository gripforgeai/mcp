//! The command line. A message never repeats what was typed: an address may have been pasted there.

use crate::gpu::GpuRequest;
use crate::report::{Code, Failure};
use std::path::PathBuf;

pub const HELP: &str = "\
Opens a GripForge studio page in its own window.

Usage: gripforge-studio-window <command> [options]

Commands
  doctor             Say which browser and which graphics card will be used, and why
    --probe          Also open a window for a moment, to read the real graphics card
  browser install    Download the browser shared by the GripForge programs
    --accept-download  Required: the user agrees to the download and to its terms
  browser path       Print where that browser is
  browser remove     Delete it
  open               Open one window on an address, and stop when it is closed
    --url-stdin      Read the address on the first line of the standard input
    --url-file FILE  Read it in a file that only you can read
    --allow-local-origin ORIGIN  Also admit a server of this computer (to develop)
    --allow-origin ORIGIN  Also admit another server that you chose, with https://
    --close-with-stdin   Close the window when the standard input is closed
    --download-dir DIR   Let the page save its files, in this folder
    --size WxH       Size of the window (1280x800)
    --fallback default-browser  Without a usable browser, hand over to the default one

Options of doctor and open
  --gpu auto|nvidia|integrated|default   Graphics card to use (auto: nothing is changed)
  --browser-path FILE  Use this Chrome or Chromium

Options of every command
  --json             One JSON object per line
  --help, --version

The address is never an argument: other users of the computer could read it.
GRIPFORGE_STUDIO_HEADERS holds the headers that the server of --allow-origin asks for,
one \"Name: value\" per line. No other server receives them.";

#[derive(Debug, PartialEq)]
pub enum Command {
	Help,
	Version,
	Doctor(BrowserOptions, bool),
	BrowserInstall { accepted: bool },
	BrowserPath,
	BrowserRemove,
	Open(OpenOptions),
}

#[derive(Debug, Default, PartialEq)]
pub struct BrowserOptions {
	pub gpu: GpuRequest,
	pub browser_path: Option<PathBuf>,
}

#[derive(Debug, PartialEq)]
pub enum AddressSource {
	Stdin,
	File(PathBuf),
}

#[derive(Debug, PartialEq)]
pub struct OpenOptions {
	pub browser: BrowserOptions,
	pub address: AddressSource,
	pub local_origins: Vec<String>,
	pub other_origin: Option<String>,
	pub close_with_stdin: bool,
	pub download_dir: Option<PathBuf>,
	pub size: (u32, u32),
	pub hand_over: bool,
}

/// Whether `--json` was asked, even when the rest of the command line is wrong.
pub fn wants_json(args: &[String]) -> bool {
	args.iter().any(|arg| arg == "--json")
}

pub fn parse(args: &[String]) -> Result<Command, Failure> {
	let (words, mut options) = split(args)?;
	if options.flag("--help") {
		return Ok(Command::Help);
	}
	if options.flag("--version") {
		return Ok(Command::Version);
	}
	options.flag("--json");
	let words: Vec<&str> = words.iter().map(String::as_str).collect();
	let command = match words[..] {
		[] => return Ok(Command::Help),
		["doctor"] => Command::Doctor(options.browser()?, options.flag("--probe")),
		["browser", "install"] => Command::BrowserInstall {
			accepted: options.flag("--accept-download"),
		},
		["browser", "path"] => Command::BrowserPath,
		["browser", "remove"] => Command::BrowserRemove,
		["open"] => Command::Open(options.open()?),
		["open", ..] => {
			return Err(usage(
				"The address is not an argument: everyone on this computer can read it there. Use --url-stdin, and ask for a new link if this one was real.",
			));
		}
		_ => return Err(usage("Unknown command.")),
	};
	if options.0.is_empty() {
		Ok(command)
	} else {
		Err(usage("An option does not belong here."))
	}
}

fn usage(message: &str) -> Failure {
	Failure::new(Code::Usage, message)
}

const WITH_VALUE: [&str; 8] = [
	"--gpu",
	"--browser-path",
	"--url-file",
	"--allow-local-origin",
	"--allow-origin",
	"--download-dir",
	"--size",
	"--fallback",
];
const FLAGS: [&str; 7] = [
	"--json",
	"--help",
	"--version",
	"--probe",
	"--accept-download",
	"--url-stdin",
	"--close-with-stdin",
];

struct Options(Vec<(&'static str, String)>);

fn split(args: &[String]) -> Result<(Vec<String>, Options), Failure> {
	let mut words = Vec::new();
	let mut options = Vec::new();
	let mut args = args.iter();
	while let Some(arg) = args.next() {
		if !arg.starts_with('-') {
			words.push(arg.clone());
			continue;
		}
		let (name, value) = match arg.split_once('=') {
			Some((name, value)) => (name, Some(value.to_string())),
			None => (arg.as_str(), None),
		};
		if let Some(known) = WITH_VALUE.iter().find(|known| **known == name) {
			let value = value.or_else(|| args.next().cloned());
			let value = value.ok_or_else(|| usage(&format!("{known} needs a value.")))?;
			options.push((*known, value));
		} else if let Some(known) = FLAGS.iter().find(|known| **known == name)
			&& value.is_none()
		{
			options.push((*known, String::new()));
		} else {
			return Err(usage("Unknown option."));
		}
	}
	Ok((words, Options(options)))
}

impl Options {
	fn flag(&mut self, name: &str) -> bool {
		!self.all(name).is_empty()
	}

	fn all(&mut self, name: &str) -> Vec<String> {
		self.0
			.extract_if(.., |(known, _)| *known == name)
			.map(|(_, value)| value)
			.collect()
	}

	fn one(&mut self, name: &str) -> Result<Option<String>, Failure> {
		let mut values = self.all(name);
		if values.len() > 1 {
			return Err(usage(&format!("{name} is given twice.")));
		}
		Ok(values.pop())
	}

	fn browser(&mut self) -> Result<BrowserOptions, Failure> {
		let gpu = match self.one("--gpu")?.as_deref() {
			None | Some("auto") => GpuRequest::Auto,
			Some("nvidia") => GpuRequest::Nvidia,
			Some("integrated") => GpuRequest::Integrated,
			Some("default") => GpuRequest::Default,
			Some(_) => return Err(usage("--gpu is auto, nvidia, integrated or default.")),
		};
		Ok(BrowserOptions {
			gpu,
			browser_path: self.one("--browser-path")?.map(PathBuf::from),
		})
	}

	fn open(&mut self) -> Result<OpenOptions, Failure> {
		let address = match (self.flag("--url-stdin"), self.one("--url-file")?) {
			(true, None) => AddressSource::Stdin,
			(false, Some(path)) => AddressSource::File(path.into()),
			_ => {
				return Err(usage(
					"Give the address with --url-stdin or with --url-file.",
				));
			}
		};
		let size = match self.one("--size")? {
			None => (1280, 800),
			Some(text) => text
				.split_once('x')
				.and_then(|(width, height)| Some((width.parse().ok()?, height.parse().ok()?)))
				.filter(|(width, height)| {
					(320..=16384).contains(width) && (240..=16384).contains(height)
				})
				.ok_or_else(|| usage("--size is a width and a height, such as 1280x800."))?,
		};
		let hand_over = match self.one("--fallback")?.as_deref() {
			None => false,
			Some("default-browser") => true,
			Some(_) => return Err(usage("--fallback only takes default-browser.")),
		};
		Ok(OpenOptions {
			browser: self.browser()?,
			address,
			local_origins: self.all("--allow-local-origin"),
			other_origin: self.one("--allow-origin")?,
			close_with_stdin: self.flag("--close-with-stdin"),
			download_dir: self.one("--download-dir")?.map(PathBuf::from),
			size,
			hand_over,
		})
	}
}

#[cfg(test)]
mod tests {
	use super::*;

	fn run(line: &str) -> Result<Command, Failure> {
		parse(
			&line
				.split_whitespace()
				.map(String::from)
				.collect::<Vec<_>>(),
		)
	}

	#[test]
	fn commands_and_their_options() {
		assert_eq!(run("").unwrap(), Command::Help);
		assert_eq!(run("open --help").unwrap(), Command::Help);
		assert_eq!(run("--version").unwrap(), Command::Version);
		assert_eq!(run("browser path --json").unwrap(), Command::BrowserPath);
		assert_eq!(
			run("browser install").unwrap(),
			Command::BrowserInstall { accepted: false }
		);
		assert_eq!(
			run("browser install --accept-download").unwrap(),
			Command::BrowserInstall { accepted: true }
		);
		let Command::Open(open) = run(
			"open --url-stdin --gpu=nvidia --size 800x600 --allow-local-origin http://localhost:1 --allow-local-origin http://localhost:2",
		)
		.unwrap() else {
			panic!("not open")
		};
		assert_eq!(open.browser.gpu, GpuRequest::Nvidia);
		assert_eq!((open.size, open.local_origins.len()), ((800, 600), 2));
		assert!(!open.close_with_stdin && !open.hand_over && open.download_dir.is_none());
	}

	#[test]
	fn mistakes_are_refused_without_repeating_them() {
		for line in [
			"open https://embed.gripforge.ai/?token=SECRET",
			"open --url-stdin https://embed.gripforge.ai/?token=SECRET",
			"open --url=https://embed.gripforge.ai/?token=SECRET",
			"https://embed.gripforge.ai/?token=SECRET",
			"open --url-stdin --gpu SECRET",
			"open --url-stdin --json=SECRET",
			"open --url-stdin --url-file SECRET",
			"open --url-stdin --size 1xSECRET",
			"open --url-stdin --size 1x1",
			"open --url-stdin --fallback SECRET",
			"open --url-stdin --gpu auto --gpu auto",
			"open --url-stdin --allow-origin https://example.com --allow-origin https://embed.example.com",
			"open --url-stdin --probe",
			"open",
			"open --url-file",
			"doctor --accept-download",
			"browser",
			"browser install now",
		] {
			let failure = run(line).expect_err(line);
			assert_eq!(failure.code, Code::Usage, "{line}");
			assert!(!failure.to_json().to_string().contains("SECRET"), "{line}");
		}
	}
}
