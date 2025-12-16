/**
 * Save/Load Scene
 * --------------------------------------
 * Presents a simple list of save slots (single slot for now).
 * Loads from localStorage key `tbrpg.save` and resumes into the saved scene.
 * Cancel action returns to the Title scene.
 */
import type { Scene, SaveState, FrameInput } from "../types.js";
import { MenuBase } from "../ui/menuBase.js";

/** LocalStorage key for the single save slot. */
const SAVE_KEY = "tbrpg.save";

/** Attempt to parse the save state from localStorage. */
function readSave(): SaveState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SaveState;
  } catch {
    return null;
  }
}

class SaveLoadMenu extends MenuBase {
  protected onConfirm(_label: string): void {
    const save = readSave();
    if (save && save.scene) {
      (window as any).engine?.setScene(save.scene);
    } else {
      // No save: return to title
      (window as any).engine?.setScene("title");
    }
  }

  protected onCancel(): void {
    // Return to title screen on cancel
    (window as any).engine?.setScene("title");
  }
}

class SaveLoadScene implements Scene {
  private menu: SaveLoadMenu | null = null;

  init(): void {
    const save = readSave();
    const label = save ? `Load (saved ${save.savedAtISO})` : "No save found (Back)";
    this.menu = new SaveLoadMenu([label]);
  }

  update(_dt: number, input: FrameInput): void {
    // Pass input to the menu for navigation
    this.menu?.handleInput(input);
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = "#0b0e1a";
    ctx.fillRect(0, 0, 320, 180);

    ctx.fillStyle = "#2dd4bf";
    ctx.font = "16px monospace";
    ctx.fillText("Save/Load", 12, 28);

    this.menu?.render(ctx, 12, 60, 296, 64);
  }

  destroy(): void {
    this.menu = null;
  }
}

export const saveLoad: Scene = new SaveLoadScene();

// Self-register with engine if available
if (typeof window !== "undefined" && (window as any).engine) {
  (window as any).engine.register("saveLoad", saveLoad);
}
