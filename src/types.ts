/**
 * Shared Types and Interfaces
 * --------------------------------------
 * Central definitions for input actions, input state, game objects, scenes,
 * and save data used across the project. Keep this file the source of truth
 * for cross-cutting contracts to avoid duplication.
 */

/** Normalized input actions across keyboard/mouse/gamepad. */
export enum Action {
	Up = "Up",
	Down = "Down",
	Left = "Left",
	Right = "Right",
	Confirm = "Confirm",
	Cancel = "Cancel",
	Menu = "Menu"
}

/** Sparse map of action flags active in the current frame. */
export type InputState = Partial<Record<Action, boolean>>;

/** Minimal contract for anything that participates in the update/draw loop. */
export interface GameObject {
	/** Advance object logic by `dt` seconds. */
	update(dt: number): void;
	/** Draw object to the provided Canvas 2D context. */
	draw(ctx: CanvasRenderingContext2D): void;
}

/**
 * Combined input state for the current frame.
 * Provides both held (continuous) and just-pressed (edge-triggered) states.
 */
export interface FrameInput {
	/** Actions currently held down (continuous). */
	held: InputState;
	/** Actions that were just pressed this frame (edge-triggered). */
	justPressed: InputState;
}

/** Scene lifecycle contract. Scenes manage their own objects and UI. */
export interface Scene {
	/** Called once when the scene becomes active. */
	init(): void;
	/**
	 * Called every frame with delta time and input state.
	 * @param dt Delta time in seconds since last frame.
	 * @param input Combined input state (held + just pressed).
	 */
	update(dt: number, input: FrameInput): void;
	/** Called every frame to render the scene. */
	render(ctx: CanvasRenderingContext2D): void;
	/** Called once when the scene is replaced or the app exits. */
	destroy?(): void;
}

/** Serialized save data persisted to localStorage. */
export interface SaveState {
	/** Name of the scene to resume into. */
	scene: string;
	/** ISO timestamp for display in menus. */
	savedAtISO: string;
}

// Note: The comprehensive SaveData interface is in rpg/saveManager.ts
// This legacy SaveState is kept for backward compatibility.
