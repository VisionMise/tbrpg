import type { Scene } from "../types.js";

export const overworld: Scene = {
	init() {
		// Load resources here if needed in future
	},
	update(dt: number) {
		// Minimal demo: nothing to update yet
	},
	render(ctx: CanvasRenderingContext2D) {
		// Draw a simple pixel-perfect banner
		ctx.fillStyle = "#101820";
		ctx.fillRect(0, 0, 320, 180);

		ctx.fillStyle = "#2dd4bf"; // teal
		for (let x = 0; x < 320; x += 16) {
			ctx.fillRect(x, 0, 8, 8);
		}

		ctx.fillStyle = "#ffffff";
		ctx.font = "16px monospace";
		ctx.imageSmoothingEnabled = false;
		ctx.fillText("TBRPG", 8, 24);
		ctx.fillText("Overworld", 8, 44);
	},
	destroy() {
		// Cleanup listeners/resources if any
	}
};

// Self-register if engine is already loaded in the page
if (typeof window !== "undefined" && (window as any).engine) {
	(window as any).engine.register("overworld", overworld);
}
