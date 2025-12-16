/**
 * MenuBase
 * --------------------------------------
 * Abstract base class for simple list-style menus rendered on Canvas 2D.
 * Implements common state (items, selectedIndex) and basic navigation logic.
 *
 * Usage:
 *  - Extend this class and provide `onConfirm(label: string)` behavior.
 *  - Call `handleInput(input)` each frame with the current FrameInput.
 *  - Call `render(ctx, x, y, w, h)` each frame to draw the menu.
 *
 * Note: Uses edge-triggered input (justPressed) for menu navigation to
 * prevent rapid scrolling through items.
 */
import { Action, FrameInput } from "../types.js";

export abstract class MenuBase {
  /** List of visible menu item labels. */
  protected items: string[];
  /** Index of the currently selected menu item. */
  protected selectedIndex = 0;

  constructor(items: string[]) {
    this.items = items;
  }

  /**
   * Move the selection by a delta, wrapping around the list bounds.
   */
  protected move(delta: number): void {
    const count = this.items.length;
    this.selectedIndex = (this.selectedIndex + delta + count) % count;
  }

  /**
   * Handle normalized input using the Action enum.
   * Uses justPressed for navigation to ensure one movement per input.
   * @param input The current frame's combined input state.
   * @returns True if input was consumed, false otherwise.
   */
  handleInput(input: FrameInput): boolean {
    const { justPressed } = input;
    let consumed = false;

    if (justPressed[Action.Up]) {
      this.move(-1);
      consumed = true;
    } else if (justPressed[Action.Down]) {
      this.move(1);
      consumed = true;
    }

    if (justPressed[Action.Confirm]) {
      const label = this.items[this.selectedIndex];
      this.onConfirm(label);
      consumed = true;
    }

    if (justPressed[Action.Cancel]) {
      this.onCancel();
      consumed = true;
    }

    return consumed;
  }

  /**
   * Legacy keyboard event handler for backwards compatibility.
   * Prefer using `handleInput(input)` with the new input system.
   * @deprecated Use handleInput(FrameInput) instead.
   */
  handleKey(e: KeyboardEvent): void {
    if (e.key === "ArrowUp") {
      this.move(-1);
      e.preventDefault();
    } else if (e.key === "ArrowDown") {
      this.move(1);
      e.preventDefault();
    } else if (e.key === "Enter" || e.key === " ") {
      const label = this.items[this.selectedIndex];
      this.onConfirm(label);
      e.preventDefault();
    } else if (e.key === "Escape") {
      this.onCancel();
      e.preventDefault();
    }
  }

  /**
   * Render the menu using a pixel-perfect list with highlight for the selection.
   * @param ctx Canvas 2D context
   * @param x Left position (virtual pixels)
   * @param y Top position (virtual pixels)
   * @param w Width of menu panel
   * @param h Height of menu panel
   */
  render(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    // Panel background
    ctx.fillStyle = "#0e1525";
    ctx.fillRect(x, y, w, h);

    // Border
    ctx.strokeStyle = "#2dd4bf";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

    // Text styling
    ctx.imageSmoothingEnabled = false; // ensure crisp text
    ctx.fillStyle = "#ffffff";
    ctx.font = "16px monospace";

    const lineHeight = 20;
    const padding = 8;
    this.items.forEach((label, i) => {
      const rowY = y + padding + i * lineHeight;
      if (i === this.selectedIndex) {
        ctx.fillStyle = "#1f2937";
        ctx.fillRect(x + padding - 4, rowY - 14, w - padding * 2 + 8, 18);
        ctx.fillStyle = "#ffffff";
      }
      ctx.fillText(label, x + padding, rowY);
    });
  }

  /**
   * Get the currently selected index.
   */
  getSelectedIndex(): number {
    return this.selectedIndex;
  }

  /**
   * Get the currently selected item label.
   */
  getSelectedItem(): string {
    return this.items[this.selectedIndex];
  }

  /**
   * Update the menu items (e.g., for dynamic menus).
   * Resets selection to 0 if it would be out of bounds.
   */
  setItems(items: string[]): void {
    this.items = items;
    if (this.selectedIndex >= items.length) {
      this.selectedIndex = 0;
    }
  }

  /**
   * Called when the user confirms the currently selected item.
   * Subclasses implement behavior for the chosen label.
   */
  protected abstract onConfirm(label: string): void;

  /**
   * Called when the user presses Cancel.
   * Default implementation does nothing; override for back/close behavior.
   */
  protected onCancel(): void {
    // Default: no-op. Override in subclasses for close/back behavior.
  }
}

