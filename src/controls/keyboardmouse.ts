/**
 * Keyboard & Mouse Input Manager
 * --------------------------------------
 * Normalizes raw keyboard (and eventually mouse) input into the Action enum.
 * Tracks pressed state per key and provides a polling API that returns the
 * current InputState each frame.
 *
 * Usage:
 *  - Call `init()` once to attach listeners.
 *  - Call `poll()` each frame to get a fresh `InputState`.
 *  - Call `destroy()` to remove listeners when done.
 *
 * Default key bindings:
 *  - Arrow keys / WASD: directional movement
 *  - Enter / Space / Z: Confirm
 *  - Escape / X: Cancel
 *  - M / Tab: Menu
 */
import { Action, InputState } from "../types.js";

/**
 * Mapping of physical key codes to Action.
 * Multiple keys can map to the same Action for flexibility.
 */
const KEY_MAP: Record<string, Action> = {
	// Arrows
	ArrowUp: Action.Up,
	ArrowDown: Action.Down,
	ArrowLeft: Action.Left,
	ArrowRight: Action.Right,
	// WASD
	KeyW: Action.Up,
	KeyS: Action.Down,
	KeyA: Action.Left,
	KeyD: Action.Right,
	// Confirm
	Enter: Action.Confirm,
	Space: Action.Confirm,
	KeyZ: Action.Confirm,
	// Cancel
	Escape: Action.Cancel,
	KeyX: Action.Cancel,
	// Menu
	KeyM: Action.Menu,
	Tab: Action.Menu,
};

/**
 * Singleton manager for keyboard input.
 * Tracks which keys are currently pressed and converts to Actions.
 */
class KeyboardMouseManager {
	/** Set of currently pressed key codes. */
	private pressed = new Set<string>();

	/** Set of keys that were just pressed this frame (for edge detection). */
	private justPressed = new Set<string>();

	/** Set of keys that were just released this frame. */
	private justReleased = new Set<string>();

	/** Bound handler references for cleanup. */
	private onKeyDown: ((e: KeyboardEvent) => void) | null = null;
	private onKeyUp: ((e: KeyboardEvent) => void) | null = null;

	/** Whether the manager has been initialized. */
	private initialized = false;

	/**
	 * Initialize keyboard listeners.
	 * Safe to call multiple times; subsequent calls are no-ops.
	 */
	init(): void {
		if (this.initialized) return;

		this.onKeyDown = (e: KeyboardEvent) => {
			// Ignore repeats for edge detection
			if (!e.repeat) {
				this.justPressed.add(e.code);
			}
			this.pressed.add(e.code);

			// Prevent default for game keys to avoid browser shortcuts
			if (KEY_MAP[e.code] !== undefined) {
				e.preventDefault();
			}
		};

		this.onKeyUp = (e: KeyboardEvent) => {
			this.pressed.delete(e.code);
			this.justReleased.add(e.code);
		};

		window.addEventListener("keydown", this.onKeyDown);
		window.addEventListener("keyup", this.onKeyUp);
		this.initialized = true;
	}

	/**
	 * Poll the current input state.
	 * Returns an InputState object with boolean flags for each active Action.
	 * Call this once per frame in your update loop.
	 */
	poll(): InputState {
		const state: InputState = {};

		for (const code of this.pressed) {
			const action = KEY_MAP[code];
			if (action !== undefined) {
				state[action] = true;
			}
		}

		return state;
	}

	/**
	 * Poll for actions that were just pressed this frame (edge-triggered).
	 * Useful for menu navigation where you want one input per key press.
	 */
	pollJustPressed(): InputState {
		const state: InputState = {};

		for (const code of this.justPressed) {
			const action = KEY_MAP[code];
			if (action !== undefined) {
				state[action] = true;
			}
		}

		return state;
	}

	/**
	 * Poll for actions that were just released this frame.
	 */
	pollJustReleased(): InputState {
		const state: InputState = {};

		for (const code of this.justReleased) {
			const action = KEY_MAP[code];
			if (action !== undefined) {
				state[action] = true;
			}
		}

		return state;
	}

	/**
	 * Clear edge-triggered state.
	 * Call this at the END of each frame after processing input.
	 */
	endFrame(): void {
		this.justPressed.clear();
		this.justReleased.clear();
	}

	/**
	 * Check if a specific action is currently held down.
	 */
	isPressed(action: Action): boolean {
		for (const [code, mappedAction] of Object.entries(KEY_MAP)) {
			if (mappedAction === action && this.pressed.has(code)) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Check if a specific action was just pressed this frame.
	 */
	wasJustPressed(action: Action): boolean {
		for (const [code, mappedAction] of Object.entries(KEY_MAP)) {
			if (mappedAction === action && this.justPressed.has(code)) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Remove all listeners and reset state.
	 */
	destroy(): void {
		if (this.onKeyDown) {
			window.removeEventListener("keydown", this.onKeyDown);
			this.onKeyDown = null;
		}
		if (this.onKeyUp) {
			window.removeEventListener("keyup", this.onKeyUp);
			this.onKeyUp = null;
		}
		this.pressed.clear();
		this.justPressed.clear();
		this.justReleased.clear();
		this.initialized = false;
	}

	/**
	 * Reset all pressed state (e.g., when window loses focus).
	 */
	reset(): void {
		this.pressed.clear();
		this.justPressed.clear();
		this.justReleased.clear();
	}
}

/** Singleton instance for keyboard/mouse input. */
export const keyboardMouse = new KeyboardMouseManager();
