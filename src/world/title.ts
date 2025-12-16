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

/**
 * Concrete menu for the Title scene.
 */
class TitleMenu extends MenuBase {
  protected onConfirm(label: string): void {
    if (label === "Start") {
      (window as any).engine?.setScene("overworld");
    }
    if (label.startsWith("Continue")) {
      (window as any).engine?.setScene("saveLoad");
    }
    // Placeholders for future routes
    // if (label === "Continue") { /* load save, then set scene */ }
    // if (label === "Options") { /* open options overlay */ }
  }
}

/**
 * Class-based implementation of the Title Scene to avoid extra fields
 * leaking on the exported object literal. Implements the `Scene` interface.
 */
class TitleScene implements Scene {
  private menu: TitleMenu | null = null;
  private onKey: ((e: KeyboardEvent) => void) | null = null;

  init(): void {
    const hasSave = !!localStorage.getItem("tbrpg.save");
    const items = [
      "Start",
      hasSave ? "Continue" : "Continue (no save)",
      "Options",
      "Quit",
    ];
    this.menu = new TitleMenu(items);

    this.onKey = (e: KeyboardEvent) => {
      this.menu?.handleKey(e);
    };
    window.addEventListener("keydown", this.onKey);
  }

  update(_dt: number): void {
    // No time-based logic needed for a static title menu yet
  }

  render(ctx: CanvasRenderingContext2D): void {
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
    this.menu?.render(ctx, 12, 70, 150, 96);
  }

  destroy(): void {
    if (this.onKey) {
      window.removeEventListener("keydown", this.onKey);
      this.onKey = null;
    }
    this.menu = null;
  }
}

// Export a single instance typed as `Scene`
export const title: Scene = new TitleScene();

// Self-register with the engine if present on window
if (typeof window !== "undefined" && (window as any).engine) {
  (window as any).engine.register("title", title);
}
