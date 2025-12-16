/**
 * Title Scene
 * --------------------------------------
 * Initial scene that presents the game title and a list of actions.
 * Uses `MenuBase` to render a simple list and handle selection.
 *
 * Options:
 *  - Start: transitions to the overworld scene
 *  - Continue: enabled only if a save is present in localStorage
 *  - Options: placeholder for future settings
 *  - Quit: placeholder (not applicable in browsers)
 */
import type { Scene } from "../types.js";
import { MenuBase } from "../ui/menuBase.js";

class TitleMenu extends MenuBase {
  protected onConfirm(label: string): void {
    if (label === "Start") {
      (window as any).engine?.setScene("overworld");
    }
    // Placeholders for future routes
    // if (label === "Continue") { /* load save, then set scene */ }
    // if (label === "Options") { /* open options overlay */ }
  }
}

export const title: Scene = {
  /** Title menu instance. */
  _menu: null as TitleMenu | null,

  /** Key handler bound to this scene lifecycle. */
  _onKey: null as ((e: KeyboardEvent) => void) | null,

  init() {
    const hasSave = !!localStorage.getItem("tbrpg.save");
    const items = [
      "Start",
      hasSave ? "Continue" : "Continue (no save)",
      "Options",
      "Quit",
    ];
    this._menu = new TitleMenu(items);

    this._onKey = (e: KeyboardEvent) => {
      this._menu?.handleKey(e);
    };
    window.addEventListener("keydown", this._onKey);
  },

  update(_dt: number) {
    // No time-based logic needed for a static title menu yet
  },

  render(ctx: CanvasRenderingContext2D) {
    // Background
    ctx.fillStyle = "#0b0e1a";
    ctx.fillRect(0, 0, 320, 180);

    // Title text
    ctx.fillStyle = "#2dd4bf";
    ctx.font = "20px monospace";
    ctx.fillText("TBRPG", 12, 36);
    ctx.fillStyle = "#ffffff";
    ctx.font = "12px monospace";
    ctx.fillText("A 16-bit RPG", 12, 52);

    // Menu panel
    this._menu?.render(ctx, 12, 70, 150, 96);
  },

  destroy() {
    if (this._onKey) {
      window.removeEventListener("keydown", this._onKey);
      this._onKey = null;
    }
    this._menu = null;
  }
};

// Self-register with the engine if present on window
if (typeof window !== "undefined" && (window as any).engine) {
  (window as any).engine.register("title", title);
}
