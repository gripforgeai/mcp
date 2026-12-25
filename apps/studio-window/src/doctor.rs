//! What would happen on this computer, and why.

use crate::args::BrowserOptions;
use crate::browser;
use crate::display::Display;
use crate::gpu::Cards;
use crate::launch;
use crate::manifest::Manifest;
use crate::report::{Failure, Reporter};
use crate::store::{Installer, Store};
use crate::system::System;
use crate::window;
use serde_json::{Value, json};

pub fn examine(system: &System, options: &BrowserOptions, probe: bool, reporter: &mut Reporter) {
	launch::clean_forgotten(system);
	let manifest = Manifest::embedded();
	let store = Store::locate(system);
	let display = Display::detect(system);
	let cards = Cards::detect(system);
	let plan = cards.plan(options.gpu, &display);
	let choice = browser::choose(
		system,
		store.as_ref().ok(),
		&manifest.version,
		options.browser_path.as_deref(),
	);
	let install = match &store {
		Ok(store) => {
			let installer = Installer::new(system, store, &manifest);
			let mut value = installer.terms();
			value["available"] = json!(installer.ready().is_ok());
			value["reason"] = json!(installer.ready().err().map(|failure| failure.message));
			value
		}
		Err(failure) => json!({ "available": false, "reason": failure.message }),
	};
	let probe = match (probe, display.kind, choice.selected(), &plan) {
		(true, Some(_), Some(browser), Ok(plan)) => {
			let seen = Store::hold_for(&store, browser)
				.and_then(|_in_use| window::probe(system, browser, plan));
			seen.unwrap_or_else(|failure| failure.to_json())
		}
		_ => Value::Null,
	};
	let ready = display.kind.is_some()
		&& choice.selected().is_some()
		&& plan.is_ok()
		&& probe["type"] != "error";

	let mut text = vec![
		format!("Ready: {}", if ready { "yes" } else { "no" }),
		format!("Graphical session: {}", display.reason),
	];
	text.push(match choice.selected() {
		Some(browser) => format!("Browser: {} ({})", browser.path.display(), choice.reason()),
		None => format!("Browser: none ({})", choice.reason()),
	});
	for browser in &choice.seen {
		if let Some(problem) = &browser.problem {
			text.push(format!("  not {}: {problem}", browser.path.display()));
		}
	}
	let value = cards.to_json(&plan, &display);
	for card in value["cards"].as_array().into_iter().flatten() {
		let word = |name: &str| card[name].as_str().unwrap_or("none").to_string();
		text.push(format!(
			"Graphics card: {} {}, driver {}",
			word("maker"),
			word("id"),
			word("driver")
		));
	}
	text.push(match &plan {
		Ok(plan) => format!("Card used: {} ({})", plan.applied, plan.reason),
		Err(Failure { message, .. }) => format!("Card used: {message}"),
	});
	text.push(match cards.nvidia_option(&display) {
		Ok(_) => "NVIDIA card: available, only when asked with --gpu nvidia".into(),
		Err(reason) => format!("NVIDIA card: not available ({reason})"),
	});
	if !probe.is_null() {
		text.push(format!("Seen in a window: {probe}"));
	}
	let event = json!({
		"type": "doctor",
		"version": env!("CARGO_PKG_VERSION"),
		"ready": ready,
		"display": display.to_json(),
		"browser": choice.to_json(),
		"install": install,
		"gpu": value,
		"probe": probe,
	});
	reporter.say(event, &text.join("\n"));
}
