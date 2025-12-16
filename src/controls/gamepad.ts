/**
 * Gamepad Input Manager
 * --------------------------------------
 * Normalizes Gamepad API input into the Action enum using polling.
 * Supports standard gamepad layout (Xbox/PlayStation style controllers).
 *
 * Usage:
 *  - Call `poll()` each frame to get a fresh `InputState`.
 *  - Call `endFrame()` at the end of each frame to update edge detection.
 *
 * Standard Gamepad Mapping:
 *  - D-pad / Left Stick: directional movement
 *  - A / Cross (button 0): Confirm
 *  - B / Circle (button 1): Cancel
 *  - Start (button 9): Menu
 *
 * Note: Gamepad API requires polling; no event-based input available.
 */
import { Action, InputState } from "../types.js";

/**
 * Deadzone threshold for analog sticks.
 * Values below this are treated as zero to prevent drift.
 */
const STICK_DEADZONE = 0.3;

/**
 * Button indices for standard gamepad layout.
 * @see https://w3c.github.io/gamepad/#remapping
 */
const enum GamepadButton {
	A = 0,           // Confirm (Xbox A / PS Cross)
	B = 1,           // Cancel (Xbox B / PS Circle)
	X = 2,           // (Xbox X / PS Square)
	Y = 3,           // (Xbox Y / PS Triangle)
	LB = 4,          // Left Bumper
	RB = 5,          // Right Bumper
	LT = 6,          // Left Trigger
	RT = 7,          // Right Trigger
	Back = 8,        // Back / Select
	Start = 9,       // Start / Options
	LeftStick = 10,  // Left Stick Press
	RightStick = 11, // Right Stick Press
	DPadUp = 12,
	DPadDown = 13,
	DPadLeft = 14,
	DPadRight = 15,
}

/**
 * Axis indices for standard gamepad layout.
 */
const enum GamepadAxis {
	LeftStickX = 0,
	LeftStickY = 1,
	RightStickX = 2,
	RightStickY = 3,
}

/**
 * Mapping from gamepad buttons to Actions.
 */
const BUTTON_MAP: Partial<Record<GamepadButton, Action>> = {
	[GamepadButton.A]: Action.Confirm,
	[GamepadButton.B]: Action.Cancel,
	[GamepadButton.Start]: Action.Menu,
	[GamepadButton.Back]: Action.Cancel,
	[GamepadButton.DPadUp]: Action.Up,
	[GamepadButton.DPadDown]: Action.Down,
	[GamepadButton.DPadLeft]: Action.Left,
	[GamepadButton.DPadRight]: Action.Right,
};

/**
 * Singleton manager for gamepad input.
 * Polls connected gamepads each frame and converts to Actions.
 */
class GamepadManager {
	/** Previous frame's button states for edge detection (per gamepad index). */
	private prevButtons: Map<number, boolean[]> = new Map();

	/** Previous frame's stick states for edge detection. */
	private prevStickState: Map<number, InputState> = new Map();

	/** Currently detected "just pressed" actions this frame. */
	private justPressed: InputState = {};

	/**
	 * Poll all connected gamepads and return combined InputState.
	 * Prefers the first connected gamepad but combines all inputs.
	 */
	poll(): InputState {
		const state: InputState = {};
		this.justPressed = {};

		const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];

		for (const gamepad of gamepads) {
			if (!gamepad) continue;
			this.pollGamepad(gamepad, state);
		}

		return state;
	}

	/**
	 * Poll a single gamepad and merge into the provided state.
	 */
	private pollGamepad(gamepad: Gamepad, state: InputState): void {
		const idx = gamepad.index;
		const prevBtns = this.prevButtons.get(idx) || [];

		// --- Poll buttons ---
		for (let i = 0; i < gamepad.buttons.length; i++) {
			const btn = gamepad.buttons[i];
			const isPressed = btn.pressed || btn.value > 0.5;
			const wasPressed = prevBtns[i] || false;

			const action = BUTTON_MAP[i as GamepadButton];
			if (action !== undefined && isPressed) {
				state[action] = true;

				// Edge detection: just pressed
				if (!wasPressed) {
					this.justPressed[action] = true;
				}
			}

			prevBtns[i] = isPressed;
		}

		this.prevButtons.set(idx, prevBtns);

		// --- Poll left stick for directional input ---
		const lx = gamepad.axes[GamepadAxis.LeftStickX] || 0;
		const ly = gamepad.axes[GamepadAxis.LeftStickY] || 0;

		const prevStick = this.prevStickState.get(idx) || {};

		// Horizontal
		if (lx < -STICK_DEADZONE) {
			state[Action.Left] = true;
			if (!prevStick[Action.Left]) this.justPressed[Action.Left] = true;
		}
		if (lx > STICK_DEADZONE) {
			state[Action.Right] = true;
			if (!prevStick[Action.Right]) this.justPressed[Action.Right] = true;
		}

		// Vertical (Y axis is inverted: up is negative)
		if (ly < -STICK_DEADZONE) {
			state[Action.Up] = true;
			if (!prevStick[Action.Up]) this.justPressed[Action.Up] = true;
		}
		if (ly > STICK_DEADZONE) {
			state[Action.Down] = true;
			if (!prevStick[Action.Down]) this.justPressed[Action.Down] = true;
		}

		// Store current stick state for next frame's edge detection
		const currentStick: InputState = {};
		if (lx < -STICK_DEADZONE) currentStick[Action.Left] = true;
		if (lx > STICK_DEADZONE) currentStick[Action.Right] = true;
		if (ly < -STICK_DEADZONE) currentStick[Action.Up] = true;
		if (ly > STICK_DEADZONE) currentStick[Action.Down] = true;
		this.prevStickState.set(idx, currentStick);
	}

	/**
	 * Get actions that were just pressed this frame.
	 * Must be called after `poll()` in the same frame.
	 */
	pollJustPressed(): InputState {
		return { ...this.justPressed };
	}

	/**
	 * Clear edge-triggered state at the end of frame.
	 */
	endFrame(): void {
		this.justPressed = {};
	}

	/**
	 * Check if any gamepad is currently connected.
	 */
	isConnected(): boolean {
		const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
		return gamepads.some(gp => gp !== null);
	}

	/**
	 * Get info about connected gamepads (useful for debugging/UI).
	 */
	getConnectedGamepads(): { index: number; id: string }[] {
		const result: { index: number; id: string }[] = [];
		const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];

		for (const gp of gamepads) {
			if (gp) {
				result.push({ index: gp.index, id: gp.id });
			}
		}

		return result;
	}

	/**
	 * Reset internal state (e.g., when switching scenes).
	 */
	reset(): void {
		this.prevButtons.clear();
		this.prevStickState.clear();
		this.justPressed = {};
	}
}

/** Singleton instance for gamepad input. */
export const gamepad = new GamepadManager();
