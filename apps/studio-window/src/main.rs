use serde_json::json;
use std::process::ExitCode;
use studio_window::address::{self, Access, Origins};
use studio_window::args::{self, AddressSource, Command, OpenOptions};
use studio_window::browser;
use studio_window::display::Display;
use studio_window::gpu::Cards;
use studio_window::manifest::Manifest;
use studio_window::report::{Code, Failure, Reporter};
use studio_window::store::{Installer, Step, Store};
use studio_window::system::System;
use studio_window::{doctor, handover, launch, window};

fn main() -> ExitCode {
	// First of all: if the caller stops while the window is prepared, this must still be noticed.
	let caller = window::caller();
	let args: Vec<String> = std::env::args_os()
		.skip(1)
		.map(|arg| arg.to_string_lossy().into_owned())
		.collect();
	let mut reporter = Reporter::new(args::wants_json(&args), Box::new(std::io::stdout()));
	let system = System::real();
	match args::parse(&args).and_then(|command| run(command, caller, &system, &mut reporter)) {
		Ok(()) => ExitCode::SUCCESS,
		Err(failure) => {
			reporter.fail(&failure);
			ExitCode::from(failure.exit_code())
		}
	}
}

fn run(
	command: Command,
	caller: u32,
	system: &System,
	reporter: &mut Reporter,
) -> Result<(), Failure> {
	let version = env!("CARGO_PKG_VERSION");
	match command {
		Command::Help => reporter.say(json!({ "type": "help", "text": args::HELP }), args::HELP),
		Command::Version => reporter.say(json!({ "type": "version", "version": version }), version),
		Command::Doctor(options, probe) => doctor::examine(system, &options, probe, reporter),
		Command::BrowserInstall { accepted } => install(system, accepted, reporter)?,
		Command::BrowserPath => {
			let (store, manifest) = (Store::locate(system)?, Manifest::embedded());
			let found = store.installed(&manifest.version).ok_or_else(|| {
				let failure =
					Failure::new(Code::BrowserMissing, "The shared browser is not installed.");
				advise(failure, system, &store, &manifest)
			})?;
			let event =
				json!({ "type": "browser", "version": found.version, "path": found.executable });
			reporter.say(event, &found.executable.display().to_string());
		}
		Command::BrowserRemove => {
			launch::clean_forgotten(system);
			let removed = Store::locate(system)?.remove()?;
			let sentence = if removed {
				"Deleted."
			} else {
				"There was nothing to delete."
			};
			reporter.say(json!({ "type": "removed", "removed": removed }), sentence);
		}
		Command::Open(options) => open(system, caller, &options, reporter)?,
	}
	Ok(())
}

/// Never advises a download that would be refused, or useless on this computer.
fn advise(failure: Failure, system: &System, store: &Store, manifest: &Manifest) -> Failure {
	match Installer::new(system, store, manifest).ready() {
		Err(refusal) if failure.code == Code::BrowserMissing => failure.solved_like(&refusal),
		_ => failure,
	}
}

fn install(system: &System, accepted: bool, reporter: &mut Reporter) -> Result<(), Failure> {
	let (store, manifest) = (Store::locate(system)?, Manifest::embedded());
	let mut told = None;
	let (found, already) =
		Installer::new(system, &store, &manifest).install(accepted, |step| match step {
			Step::Receiving { received, total } => {
				let percent = received * 100 / total.max(1);
				if told.is_none_or(|last| percent >= last + 5)
					|| (percent == 100 && told != Some(100))
				{
					told = Some(percent);
					let event =
						json!({ "type": "downloading", "received": received, "total": total });
					reporter.say(event, &format!("{percent} %"));
				}
			}
			Step::Unpacking => reporter.say(json!({ "type": "unpacking" }), "Unpacking…"),
		})?;
	let event = json!({
		"type": "installed",
		"version": found.version,
		"path": found.executable,
		"already": already,
	});
	reporter.say(event, &format!("Installed: {}", found.executable.display()));
	Ok(())
}

fn open(
	system: &System,
	caller: u32,
	options: &OpenOptions,
	reporter: &mut Reporter,
) -> Result<(), Failure> {
	let other = options.other_origin.as_deref();
	let origins = Origins::new(&options.local_origins, other)?;
	let access = Access::new(other, system.var(address::HEADERS))?;
	let text = match &options.address {
		AddressSource::Stdin => address::read_line(std::io::stdin().lock())?,
		AddressSource::File(path) => address::read_file(path)?,
	};
	let address = origins.address(&text)?;
	let display = Display::detect(system);
	display.require()?;

	let store = Store::locate(system);
	let manifest = Manifest::embedded();
	let given = options.browser.browser_path.as_deref();
	let choice = browser::choose(system, store.as_ref().ok(), &manifest.version, given);
	let browser = match choice.require() {
		Ok(browser) => browser,
		Err(_) if options.hand_over => {
			handover::hand_over(system, &address)?;
			let event = json!({ "type": "handed_over", "to": "default_browser" });
			reporter.say(event, "Opened in the default browser.");
			return Ok(());
		}
		Err(failure) => {
			return Err(match &store {
				Ok(store) => advise(failure, system, store, &manifest),
				Err(_) => failure,
			});
		}
	};
	let _in_use = Store::hold_for(&store, browser)?;
	let gpu = Cards::detect(system).plan(options.browser.gpu, &display)?;
	let request = window::Request {
		address: &address,
		origins: &origins,
		access: access.as_ref(),
		options,
		caller,
		browser,
		gpu: &gpu,
	};
	window::open(system, &request, reporter)
}
