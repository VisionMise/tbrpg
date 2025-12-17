/**
 * Engine Singleton
 * --------------------------------------
 * Owns the main loop, scene registry, and pixel-perfect scaling for Canvas 2D.
 * This file is the single module entry point imported by index.html.
 */
import { Scene, FrameInput, InputState } from "./types.js";
import { keyboardMouse } from "./controls/keyboardmouse.js";
import { gamepad } from "./controls/gamepad.js";
import { music } from "./sound/music.js";
import { sfx } from "./sound/effects.js";
// Import scenes for explicit registration
import { overworld } from "./world/overworld.js";
import { title } from "./world/title.js";
import { saveLoad } from "./world/saveLoad.js";
import { battle } from "./world/battle.js";
import { gameMenu } from "./world/gameMenu.js";
import { shop } from "./world/shop.js";
import { gameOver } from "./world/gameOver.js";
import { victory } from "./world/victory.js";
// RPG systems - import to initialize
import { initializeDefaultParty } from "./rpg/party.js";
import { giveStarterItems } from "./rpg/inventory.js";
// Data loader for JSON game data
import { loadGameData } from "./rpg/dataLoader.js";
// Factory system - import to make available
import "./rpg/factories/index.js";
// Merchant system - import to initialize shop types
import { initShopTypes } from "./rpg/merchant.js";

class tbrEngine {
	/** Canvas element used for rendering (device-pixel sized). */
	private canvas: HTMLCanvasElement | null = null;
	/** 2D context retrieved from the canvas. */
	private ctx: CanvasRenderingContext2D | null = null;
	private lastTime = 0;
	private scenes = new Map<string, Scene>();
	private currentSceneName: string | null = null;
	private running = false;

	private virtualWidth = 320;
	private virtualHeight = 180;

	/** Whether audio has been initialized (requires user interaction). */
	private audioInitialized = false;

	/** Initialize the engine with a canvas and virtual resolution. */
	init(canvas: HTMLCanvasElement, virtualWidth = 320, virtualHeight = 180) {
		this.canvas = canvas;
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new Error("Canvas 2D context not available");
		this.ctx = ctx;
		this.setVirtualResolution(virtualWidth, virtualHeight);
		this.resizeToDisplay();
		window.addEventListener("resize", () => this.resizeToDisplay());
		// Pixel-perfect output
		this.ctx.imageSmoothingEnabled = false;

		// Initialize input managers
		keyboardMouse.init();

		// Reset input when window loses focus to prevent stuck keys
		window.addEventListener("blur", () => {
			keyboardMouse.reset();
			gamepad.reset();
			// Pause audio when window loses focus
			if (this.audioInitialized) {
				music.pause();
			}
		});

		// Resume audio when window gains focus
		window.addEventListener("focus", () => {
			if (this.audioInitialized) {
				music.resume();
			}
		});

		// Initialize audio on first user interaction (browser autoplay policy)
		const initAudio = () => {
			if (!this.audioInitialized) {
				music.init();
				sfx.init();
				this.audioInitialized = true;
				console.log("[Engine] Audio initialized");
			}
		};

		// Listen for user interaction to init audio
		window.addEventListener("keydown", initAudio, { once: true });
		window.addEventListener("click", initAudio, { once: true });
		window.addEventListener("touchstart", initAudio, { once: true });
	}

	/** Set the virtual resolution used for integer scaling. */
	setVirtualResolution(w: number, h: number) {
		this.virtualWidth = w;
		this.virtualHeight = h;
	}

	/** Register a scene under a string key. */
	register(name: string, scene: Scene) {
		this.scenes.set(name, scene);
	}

	/** Transition to an already-registered scene by name. */
	setScene(name: string) {
		if (this.currentSceneName) {
			this.scenes.get(this.currentSceneName)?.destroy?.();
		}
		if (!this.scenes.has(name)) throw new Error(`Scene not found: ${name}`);
		this.currentSceneName = name;
		this.scenes.get(name)!.init();
	}

	/** Start the main loop from the given scene name. */
	start(initialScene: string) {
		if (!this.ctx) throw new Error("Engine not initialized. Call init(canvas) first.");
		this.setScene(initialScene);
		this.running = true;
		this.lastTime = performance.now();
		requestAnimationFrame(this.tick);
	}

	/** Per-frame callback scheduled by requestAnimationFrame. */
	private tick = (time: number) => {
		if (!this.running || !this.ctx) return;
		const dt = (time - this.lastTime) / 1000;
		this.lastTime = time;

		// Poll input from all sources and combine
		const input = this.pollInput();

		const scene = this.currentSceneName ? this.scenes.get(this.currentSceneName) : null;
		if (scene) {
			// Clear and set up pixel-perfect scaling
			this.clearWithVirtualScale();
			scene.update(dt, input);
			this.ctx.save();
			const { scale, offsetX, offsetY } = this.computeScale();
			this.ctx.translate(offsetX, offsetY);
			this.ctx.scale(scale, scale);
			scene.render(this.ctx);
			this.ctx.restore();
		}

		// Clear edge-triggered input state after processing
		keyboardMouse.endFrame();
		gamepad.endFrame();

		requestAnimationFrame(this.tick);
	};

	/**
	 * Poll all input sources and combine into a single FrameInput.
	 * Merges keyboard/mouse and gamepad input together.
	 */
	private pollInput(): FrameInput {
		// Poll held state from both sources
		const kbHeld = keyboardMouse.poll();
		const gpHeld = gamepad.poll();

		// Poll just-pressed state from both sources
		const kbJust = keyboardMouse.pollJustPressed();
		const gpJust = gamepad.pollJustPressed();

		// Merge: if either source has the action, include it
		const held: InputState = { ...kbHeld };
		const justPressed: InputState = { ...kbJust };

		for (const key of Object.keys(gpHeld) as (keyof InputState)[]) {
			if (gpHeld[key]) held[key] = true;
		}
		for (const key of Object.keys(gpJust) as (keyof InputState)[]) {
			if (gpJust[key]) justPressed[key] = true;
		}

		return { held, justPressed };
	}

	/** Resize backing store to device pixels for crisp output. */
	private resizeToDisplay() {
		if (!this.canvas || !this.ctx) return;
		const dpr = window.devicePixelRatio || 1;
		const displayWidth = Math.floor(window.innerWidth * dpr);
		const displayHeight = Math.floor(window.innerHeight * dpr);
		if (this.canvas.width !== displayWidth || this.canvas.height !== displayHeight) {
			this.canvas.width = displayWidth;
			this.canvas.height = displayHeight;
		}
		// Ensure smoothing is off
		this.ctx.imageSmoothingEnabled = false;
	}

	/** Compute integer scale and letterbox offsets for virtual resolution. */
	private computeScale() {
		if (!this.canvas) return { scale: 1, offsetX: 0, offsetY: 0 };
		const scale = Math.max(1, Math.floor(Math.min(
			this.canvas.width / this.virtualWidth,
			this.canvas.height / this.virtualHeight
		)));
		const offsetX = Math.floor((this.canvas.width - this.virtualWidth * scale) / 2);
		const offsetY = Math.floor((this.canvas.height - this.virtualHeight * scale) / 2);
		return { scale, offsetX, offsetY };
	}

	/** Clear the canvas with the global background color. */
	private clearWithVirtualScale() {
		if (!this.ctx || !this.canvas) return;
		this.ctx.fillStyle = "#0b0e1a";
		this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
	}
}

export const engine = new tbrEngine();

// Register all scenes explicitly (after engine is created)
engine.register("title", title);
engine.register("overworld", overworld);
engine.register("saveLoad", saveLoad);
engine.register("battle", battle);
engine.register("gameMenu", gameMenu);
engine.register("shop", shop);
engine.register("gameOver", gameOver);
engine.register("victory", victory);

// Expose engine for vanilla HTML bootstrapping
(window as any).engine = engine;

// Single entry bootstrapping: initialize and start default scene when DOM is ready
document.addEventListener("DOMContentLoaded", async () => {
	const canvas = document.getElementById("game") as HTMLCanvasElement | null;
	if (!canvas) return;

	// Load game data from JSON files before starting
	try {
		await loadGameData();
		initShopTypes(); // Initialize shop type definitions
		console.log("[Engine] Game data loaded");
	} catch (err) {
		console.error("[Engine] Failed to load game data:", err);
		return;
	}

	engine.init(canvas, 320, 180);
	engine.start("title");
});