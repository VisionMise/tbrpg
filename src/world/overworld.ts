/**
 * Overworld Scene
 * --------------------------------------
 * The main exploration scene where the player navigates the game world.
 * Features tile-based map rendering, player movement with collision,
 * and a camera that follows the player.
 */
import type { Scene, FrameInput } from "../types.js";
import { Action } from "../types.js";
import { Player } from "../entities/player.js";
import { TileMap, createTestMap } from "./map/tileMap.js";
import { Camera } from "../rendering/camera.js";

/** Virtual screen dimensions. */
const SCREEN_WIDTH = 320;
const SCREEN_HEIGHT = 180;

/**
 * Overworld scene state (encapsulated in closure).
 */
let player: Player | null = null;
let tileMap: TileMap | null = null;
let camera: Camera | null = null;

export const overworld: Scene = {
	init() {
		// Create the test map
		tileMap = createTestMap();

		// Create camera
		camera = new Camera({
			viewWidth: SCREEN_WIDTH,
			viewHeight: SCREEN_HEIGHT,
			smoothing: 0.15,
		});
		camera.setBounds(tileMap.getBounds());

		// Create player at a safe starting position
		player = new Player(5, 5);

		// Wire collision checking to the tile map
		player.setCollisionChecker((tx, ty) => {
			return tileMap ? tileMap.isSolid(tx, ty) : false;
		});

		// Have camera follow player
		camera.follow(player);
	},

	update(dt: number, input: FrameInput) {
		if (!player || !camera) return;

		// Handle player input and movement
		player.handleInput(dt, input);

		// Update camera to follow player
		camera.update(dt);

		// Menu button returns to title (temporary for testing)
		if (input.justPressed[Action.Menu]) {
			(window as any).engine?.setScene("title");
		}

		// Cancel also returns to title
		if (input.justPressed[Action.Cancel]) {
			(window as any).engine?.setScene("title");
		}
	},

	render(ctx: CanvasRenderingContext2D) {
		if (!tileMap || !camera || !player) return;

		// Get camera offset
		const camOffset = camera.getRenderOffset();

		// Clear with background color (visible in letterbox areas)
		ctx.fillStyle = "#0b0e1a";
		ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

		// Render tile map
		tileMap.render(ctx, camOffset.x, camOffset.y, SCREEN_WIDTH, SCREEN_HEIGHT);

		// Render player (offset by camera)
		ctx.save();
		ctx.translate(-camOffset.x, -camOffset.y);
		player.draw(ctx);
		ctx.restore();

		// HUD (fixed to screen, not world)
		renderHUD(ctx);
	},

	destroy() {
		player = null;
		tileMap = null;
		camera = null;
	}
};

/**
 * Render the heads-up display overlay.
 */
function renderHUD(ctx: CanvasRenderingContext2D): void {
	// Semi-transparent bar at bottom
	ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
	ctx.fillRect(0, SCREEN_HEIGHT - 16, SCREEN_WIDTH, 16);

	// Instructions
	ctx.fillStyle = "#ffffff";
	ctx.font = "10px monospace";
	ctx.fillText("Arrow/WASD: Move | M/Esc: Menu", 4, SCREEN_HEIGHT - 5);

	// Player position (debug info)
	if (player) {
		const posText = `Tile: ${player.getTileX()},${player.getTileY()}`;
		ctx.fillText(posText, SCREEN_WIDTH - 80, SCREEN_HEIGHT - 5);
	}
}

// Self-register if engine is already loaded in the page
if (typeof window !== "undefined" && (window as any).engine) {
	(window as any).engine.register("overworld", overworld);
}
