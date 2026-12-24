//! The graphics cards, and what to give the browser so that it uses the one asked for.
//! Everything is set on the process of the browser: nothing is written in the system.

use crate::display::{Display, XServer};
use crate::report::{Code, Failure};
use crate::system::System;
use serde_json::{Value, json};

const NVIDIA: u32 = 0x10de;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum GpuRequest {
	#[default]
	Auto,
	Nvidia,
	Integrated,
	Default,
}

impl GpuRequest {
	pub fn name(self) -> &'static str {
		match self {
			Self::Auto => "auto",
			Self::Nvidia => "nvidia",
			Self::Integrated => "integrated",
			Self::Default => "default",
		}
	}
}

#[derive(Debug)]
pub struct Card {
	pub address: String,
	pub vendor: u32,
	pub device: u32,
	pub driver: Option<String>,
	/// The card of the screen when the computer starts.
	pub boot: bool,
}

impl Card {
	fn maker(&self) -> &'static str {
		match self.vendor {
			NVIDIA => "NVIDIA",
			0x1002 => "AMD",
			0x8086 => "Intel",
			_ => "other",
		}
	}

	fn has_nvidia_driver(&self) -> bool {
		self.vendor == NVIDIA && self.driver.as_deref() == Some("nvidia")
	}

	/// The form that the Vulkan layer of Mesa reads.
	fn vulkan_id(&self) -> String {
		format!("{:04x}:{:04x}", self.vendor, self.device)
	}

	fn to_json(&self) -> Value {
		json!({
			"address": self.address,
			"maker": self.maker(),
			"id": self.vulkan_id(),
			"driver": self.driver,
			"boot": self.boot,
		})
	}
}

#[derive(Debug)]
pub struct Cards {
	/// False where the program does not look for cards: Windows and macOS.
	pub supported: bool,
	pub list: Vec<Card>,
	/// Version of the driver made by NVIDIA, when it runs.
	pub nvidia_driver: Option<String>,
}

/// What the browser is started with.
#[derive(Debug)]
pub struct GpuPlan {
	pub requested: GpuRequest,
	/// `nvidia`, `integrated`, or `default` when nothing is changed.
	pub applied: &'static str,
	/// True when the picture is computed by a card that is not the one of the screen.
	pub offload: bool,
	pub reason: String,
	pub vars: Vec<(&'static str, String)>,
	pub unset: Vec<&'static str>,
	pub args: Vec<String>,
	pub features: &'static str,
}

const OFFLOAD: [&str; 5] = [
	"__NV_PRIME_RENDER_OFFLOAD",
	"__GLX_VENDOR_LIBRARY_NAME",
	"__VK_LAYER_NV_optimus",
	"MESA_VK_DEVICE_SELECT",
	"DRI_PRIME",
];

impl Cards {
	pub fn detect(system: &System) -> Self {
		let hex = |path: String| {
			u32::from_str_radix(system.read(&path)?.trim_start_matches("0x"), 16).ok()
		};
		let folder = "sys/bus/pci/devices";
		let mut list: Vec<Card> = std::fs::read_dir(system.file(folder))
			.into_iter()
			.flatten()
			.flatten()
			.filter_map(|entry| {
				let address = entry.file_name().into_string().ok()?;
				let base = format!("{folder}/{address}");
				let is_graphics = hex(format!("{base}/class"))? >> 16 == 0x03;
				is_graphics.then_some(())?;
				Some(Card {
					vendor: hex(format!("{base}/vendor"))?,
					device: hex(format!("{base}/device"))?,
					driver: std::fs::read_link(system.file(&format!("{base}/driver")))
						.ok()
						.and_then(|path| Some(path.file_name()?.to_str()?.to_string())),
					boot: system.read(&format!("{base}/boot_vga")).as_deref() == Some("1"),
					address,
				})
			})
			.collect();
		list.sort_by(|a, b| a.address.cmp(&b.address));
		Self {
			supported: cfg!(target_os = "linux"),
			list,
			nvidia_driver: system.read("sys/module/nvidia/version"),
		}
	}

	fn nvidia(&self) -> Option<&Card> {
		self.nvidia_driver.as_ref()?;
		self.list.iter().find(|card| card.has_nvidia_driver())
	}

	/// A card that draws the screen beside the NVIDIA one.
	fn integrated(&self) -> Option<&Card> {
		let others = || self.list.iter().filter(|card| card.vendor != NVIDIA);
		others().find(|card| card.boot).or_else(|| others().next())
	}

	/// The NVIDIA card can compute what another card shows, or why it cannot.
	pub fn offload(&self, display: &Display) -> Result<&Card, String> {
		if !self.supported {
			return Err(
				"Cards are only chosen on Linux; elsewhere the settings of the system do it".into(),
			);
		}
		let Some(nvidia) = self.nvidia() else {
			return Err(match self.list.iter().find(|card| card.vendor == NVIDIA) {
				None => "No NVIDIA card",
				Some(card) if card.driver.as_deref() == Some("nouveau") => {
					"The NVIDIA card runs with the nouveau driver, which Chromium does not accelerate"
				}
				Some(_) => "The driver of the NVIDIA card is not running",
			}
			.into());
		};
		if display.kind.is_none() {
			return Err(display.reason.clone());
		}
		match display.x11 {
			XServer::Local => (),
			XServer::Network => {
				return Err(
					"The X11 server is reached by the network, and the card only computes for a screen of this computer"
						.into(),
				);
			}
			XServer::Absent => {
				return Err(
					"This Wayland session has no X11 server, which the choice of the card needs"
						.into(),
				);
			}
		}
		if self.list.iter().all(|card| card.vendor == NVIDIA) {
			return Err("The NVIDIA card is the only one".into());
		}
		if nvidia.boot {
			return Err("The NVIDIA card already draws the screen".into());
		}
		Ok(nvidia)
	}

	pub fn plan(&self, requested: GpuRequest, display: &Display) -> Result<GpuPlan, Failure> {
		let default = |reason: String| GpuPlan {
			requested,
			applied: "default",
			offload: false,
			reason,
			vars: vec![],
			unset: vec![],
			args: vec![],
			features: "",
		};
		match requested {
			GpuRequest::Default => Ok(default("Nothing is changed, as asked".into())),
			// The NVIDIA card is an offer, never a default: it is only used when asked.
			GpuRequest::Auto => Ok(default(match self.offload(display) {
				Ok(_) => "The NVIDIA card is only used with --gpu nvidia".into(),
				Err(reason) => reason,
			})),
			GpuRequest::Nvidia => match (self.offload(display), self.nvidia()) {
				(Ok(card), _) => Ok(on_nvidia(requested, card, true, "As asked")),
				// It already draws the screen: only the settings of the browser are needed.
				(Err(reason), Some(card)) if display.x11 == XServer::Local => {
					Ok(on_nvidia(requested, card, false, &reason))
				}
				(Err(reason), _) => Err(Failure::new(Code::Gpu, format!("{reason}."))),
			},
			GpuRequest::Integrated => match self.integrated().filter(|_| self.supported) {
				None => Err(Failure::new(
					Code::Gpu,
					"No other card than an NVIDIA one was found.",
				)),
				Some(card) => Ok(GpuPlan {
					applied: "integrated",
					vars: vec![("MESA_VK_DEVICE_SELECT", card.vulkan_id())],
					unset: OFFLOAD.to_vec(),
					args: vec!["--use-webgpu-power-preference=force-low-power".into()],
					..default("As asked".into())
				}),
			},
		}
	}

	/// What `--gpu nvidia` would do here, for the user to choose: why it would work, or why not.
	pub fn nvidia_option(&self, display: &Display) -> Result<String, String> {
		match self.plan(GpuRequest::Nvidia, display) {
			Ok(plan) if plan.offload => Ok("Two cards, and the NVIDIA driver runs".into()),
			Ok(plan) => Ok(plan.reason),
			Err(failure) => Err(failure.message.trim_end_matches('.').into()),
		}
	}

	pub fn to_json(&self, plan: &Result<GpuPlan, Failure>, display: &Display) -> Value {
		let offload = self.offload(display);
		let nvidia = self.nvidia_option(display);
		json!({
			"cards": self.list.iter().map(Card::to_json).collect::<Vec<_>>(),
			"nvidia_driver": self.nvidia_driver,
			"offload": {
				"possible": offload.is_ok(),
				"reason": offload.err().unwrap_or_else(|| "Two cards, and the NVIDIA driver runs".into()),
			},
			"nvidia_option": {
				"available": nvidia.is_ok(),
				"option": "--gpu nvidia",
				"reason": nvidia.unwrap_or_else(|reason| reason),
			},
			"plan": match plan {
				Ok(plan) => plan.to_json(),
				Err(failure) => failure.to_json(),
			},
		})
	}
}

/// The variables of the NVIDIA documentation, always set together: one without the other fails.
/// The Vulkan layer of Mesa then puts the first card back in front, so it is told too.
fn on_nvidia(requested: GpuRequest, card: &Card, offload: bool, reason: &str) -> GpuPlan {
	let vars = [
		("__NV_PRIME_RENDER_OFFLOAD", "1".to_string()),
		("__GLX_VENDOR_LIBRARY_NAME", "nvidia".to_string()),
		("__VK_LAYER_NV_optimus", "NVIDIA_only".to_string()),
		("MESA_VK_DEVICE_SELECT", card.vulkan_id()),
	];
	GpuPlan {
		requested,
		applied: "nvidia",
		offload,
		reason: reason.to_string(),
		vars: if offload { vars.to_vec() } else { vec![] },
		// Made for the free drivers: with the one of NVIDIA, it breaks OpenGL.
		unset: vec!["DRI_PRIME"],
		// WebGPU on NVIDIA under X11 is only there with these. Vulkan does not work with Wayland windows.
		args: [
			"--ozone-platform=x11",
			"--use-angle=vulkan",
			"--enable-unsafe-webgpu",
			"--use-webgpu-power-preference=force-high-performance",
		]
		.map(String::from)
		.to_vec(),
		features: "Vulkan,VulkanFromANGLE",
	}
}

impl GpuPlan {
	pub fn to_json(&self) -> Value {
		json!({
			"requested": self.requested.name(),
			"applied": self.applied,
			"offload": self.offload,
			"reason": self.reason,
		})
	}
}

#[cfg(all(test, target_os = "linux"))]
mod tests {
	use super::*;
	use crate::display::Kind;
	use std::fs;
	use std::path::Path;

	const INTEL: (&str, &str, &str, &str) = ("0000:00:02.0", "0x8086", "0x3e9b", "i915");
	const RTX: (&str, &str, &str, &str) = ("0000:01:00.0", "0x10de", "0x1f15", "nvidia");

	fn add(root: &Path, card: (&str, &str, &str, &str), boot: bool) {
		let folder = root.join("sys/bus/pci/devices").join(card.0);
		fs::create_dir_all(&folder).unwrap();
		fs::write(folder.join("class"), "0x030000\n").unwrap();
		fs::write(folder.join("vendor"), format!("{}\n", card.1)).unwrap();
		fs::write(folder.join("device"), format!("{}\n", card.2)).unwrap();
		fs::write(folder.join("boot_vga"), if boot { "1\n" } else { "0\n" }).unwrap();
		std::os::unix::fs::symlink(format!("drivers/{}", card.3), folder.join("driver")).unwrap();
	}

	fn driver(root: &Path) {
		fs::create_dir_all(root.join("sys/module/nvidia")).unwrap();
		fs::write(root.join("sys/module/nvidia/version"), "595.1\n").unwrap();
	}

	fn cards(root: &Path) -> Cards {
		Cards::detect(&System::simulated(root, &[]))
	}

	fn on(kind: Kind, x11: XServer) -> Display {
		Display {
			kind: Some(kind),
			x11,
			reason: String::new(),
		}
	}

	#[test]
	fn a_laptop_with_two_cards_uses_the_nvidia_one_when_asked() {
		let root = tempfile::tempdir().unwrap();
		add(root.path(), INTEL, true);
		add(root.path(), RTX, false);
		driver(root.path());
		// Not a graphics card.
		add(
			root.path(),
			("0000:02:00.0", "0x10de", "0x10f9", "snd"),
			false,
		);
		fs::write(
			root.path().join("sys/bus/pci/devices/0000:02:00.0/class"),
			"0x040300",
		)
		.unwrap();

		let cards = cards(root.path());
		assert_eq!(cards.list.len(), 2);
		let plan = cards
			.plan(GpuRequest::Auto, &on(Kind::X11, XServer::Local))
			.unwrap();
		assert_eq!((plan.applied, plan.offload), ("default", false));
		assert!(plan.reason.contains("--gpu nvidia") && plan.vars.is_empty());
		let seen = cards.to_json(&Ok(plan), &on(Kind::X11, XServer::Local));
		assert_eq!(seen["nvidia_option"]["available"], true);
		assert_eq!(seen["nvidia_option"]["option"], "--gpu nvidia");
		let plan = cards
			.plan(GpuRequest::Nvidia, &on(Kind::X11, XServer::Local))
			.unwrap();
		assert_eq!((plan.applied, plan.offload), ("nvidia", true));
		assert_eq!(
			plan.vars,
			[
				("__NV_PRIME_RENDER_OFFLOAD", "1".to_string()),
				("__GLX_VENDOR_LIBRARY_NAME", "nvidia".to_string()),
				("__VK_LAYER_NV_optimus", "NVIDIA_only".to_string()),
				("MESA_VK_DEVICE_SELECT", "10de:1f15".to_string()),
			]
		);
		assert!(plan.args.contains(&"--ozone-platform=x11".to_string()));

		// Through the X11 server of a Wayland session, but not without one.
		assert_eq!(
			cards
				.plan(GpuRequest::Nvidia, &on(Kind::Wayland, XServer::Local))
				.unwrap()
				.applied,
			"nvidia"
		);
		let wayland_only = on(Kind::Wayland, XServer::Absent);
		assert_eq!(
			cards.plan(GpuRequest::Auto, &wayland_only).unwrap().applied,
			"default"
		);
		let refused = cards.plan(GpuRequest::Nvidia, &wayland_only).unwrap_err();
		assert_eq!(refused.code, Code::Gpu);
		assert!(cards.nvidia_option(&wayland_only).is_err());
	}

	#[test]
	fn without_a_session_the_nvidia_card_is_not_offered() {
		let nothing = Display {
			kind: None,
			x11: XServer::Absent,
			reason: "Nobody is there".into(),
		};
		for with_two in [true, false] {
			let root = tempfile::tempdir().unwrap();
			if with_two {
				add(root.path(), INTEL, true);
			}
			add(root.path(), RTX, !with_two);
			driver(root.path());
			let cards = cards(root.path());
			let seen = cards.to_json(&cards.plan(GpuRequest::Auto, &nothing), &nothing);
			assert_eq!(seen["nvidia_option"]["available"], false);
			assert_eq!(seen["nvidia_option"]["reason"], "Nobody is there");
			assert_eq!(seen["offload"]["possible"], false);
			assert_eq!(seen["plan"]["applied"], "default");
			assert!(cards.plan(GpuRequest::Nvidia, &nothing).is_err());
		}
	}

	/// A screen shown on another computer, through a remote shell.
	#[test]
	fn for_a_screen_of_the_network_the_nvidia_card_is_not_offered() {
		for with_two in [true, false] {
			let root = tempfile::tempdir().unwrap();
			if with_two {
				add(root.path(), INTEL, true);
			}
			add(root.path(), RTX, !with_two);
			driver(root.path());
			let cards = cards(root.path());
			for kind in [Kind::X11, Kind::Wayland] {
				let remote = on(kind, XServer::Network);
				let auto = cards.plan(GpuRequest::Auto, &remote);
				let seen = cards.to_json(&auto, &remote);
				assert_eq!(seen["plan"]["applied"], "default");
				assert_eq!(seen["offload"]["possible"], false);
				assert_eq!(seen["nvidia_option"]["available"], false);
				let reason = seen["nvidia_option"]["reason"].as_str().unwrap();
				assert!(reason.contains("reached by the network"), "{reason}");
				let refused = cards.plan(GpuRequest::Nvidia, &remote).unwrap_err();
				assert_eq!(refused.code, Code::Gpu);
			}
		}
	}

	#[test]
	fn the_other_choices() {
		let root = tempfile::tempdir().unwrap();
		add(root.path(), INTEL, true);
		add(root.path(), RTX, false);
		driver(root.path());
		let (cards, x11) = (cards(root.path()), on(Kind::X11, XServer::Local));
		let plan = cards.plan(GpuRequest::Default, &x11).unwrap();
		assert!(plan.vars.is_empty() && plan.unset.is_empty() && plan.args.is_empty());
		let plan = cards.plan(GpuRequest::Integrated, &x11).unwrap();
		assert_eq!(
			plan.vars,
			[("MESA_VK_DEVICE_SELECT", "8086:3e9b".to_string())]
		);
		assert!(plan.unset.contains(&"__NV_PRIME_RENDER_OFFLOAD"));
	}

	#[test]
	fn nothing_is_changed_when_it_would_not_help() {
		let x11 = on(Kind::X11, XServer::Local);
		let reason = |build: &dyn Fn(&Path)| {
			let root = tempfile::tempdir().unwrap();
			build(root.path());
			let cards = cards(root.path());
			let plan = cards.plan(GpuRequest::Auto, &x11).unwrap();
			assert_eq!(plan.applied, "default");
			assert!(plan.vars.is_empty());
			// The option is offered only when it would work.
			assert_eq!(
				cards.nvidia_option(&x11).is_ok(),
				plan.reason.contains("already")
			);
			plan.reason
		};
		assert_eq!(reason(&|_| ()), "No NVIDIA card");
		assert_eq!(reason(&|root| add(root, INTEL, true)), "No NVIDIA card");
		let no_driver = reason(&|root| {
			add(root, INTEL, true);
			add(root, RTX, false);
		});
		assert_eq!(no_driver, "The driver of the NVIDIA card is not running");
		let nouveau = reason(&|root| {
			add(root, INTEL, true);
			add(root, (RTX.0, RTX.1, RTX.2, "nouveau"), false);
		});
		assert!(nouveau.contains("nouveau"));
		let screen_on_nvidia = reason(&|root| {
			add(root, INTEL, false);
			add(root, RTX, true);
			driver(root);
		});
		assert!(screen_on_nvidia.contains("already"));
	}

	#[test]
	fn a_single_nvidia_card_needs_no_variable() {
		let root = tempfile::tempdir().unwrap();
		add(root.path(), RTX, true);
		driver(root.path());
		let (cards, x11) = (cards(root.path()), on(Kind::X11, XServer::Local));
		assert_eq!(
			cards.plan(GpuRequest::Auto, &x11).unwrap().applied,
			"default"
		);
		let plan = cards.plan(GpuRequest::Nvidia, &x11).unwrap();
		assert_eq!((plan.applied, plan.offload), ("nvidia", false));
		assert!(plan.vars.is_empty() && !plan.args.is_empty());
		assert!(cards.nvidia_option(&x11).is_ok());
		assert_eq!(
			cards.plan(GpuRequest::Integrated, &x11).unwrap_err().code,
			Code::Gpu
		);
	}
}
