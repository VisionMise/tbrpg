/**
 * Game Over Scene
 * --------------------------------------
 * Displays when the party is defeated in battle.
 * Offers options to retry (reload save) or return to title.
 *
 * Features:
 *  - Dramatic fade-in effect
 *  - Game Over text with animation
 *  - Menu options: Continue (load), Title Screen
 *  - Play game over sound/music
 */
import type { Scene, FrameInput } from "../types.js";
import { MenuBase } from "../ui/menuBase.js";
import { playSound } from "../sound/effects.js";
import { setSaveLoadMode, SaveLoadMode } from "./saveLoad.js";

/**
 * Game Over menu with retry options
 */
class GameOverMenu extends MenuBase {
  protected onConfirm(label: string): void {
    playSound("menu_select");
    
    if (label === "Continue") {
      setSaveLoadMode(SaveLoadMode.Load);
      (window as any).engine?.setScene("saveLoad");
    }
    if (label === "Title Screen") {
      (window as any).engine?.setScene("title");
    }
  }

  protected onCancel(): void {
    // No cancel action on game over screen
  }
  
  handleInput(input: FrameInput): boolean {
    const prevIndex = this.selectedIndex;
    const consumed = super.handleInput(input);
    if (this.selectedIndex !== prevIndex) {
      playSound("menu_move");
    }
    return consumed;
  }
}

/**
 * Game Over Scene implementation
 */
class GameOverScene implements Scene {
  private menu: GameOverMenu | null = null;
  private time: number = 0;
  private fadeAlpha: number = 0;
  private textAlpha: number = 0;
  private menuVisible: boolean = false;
  private soundPlayed: boolean = false;

  init(): void {
    this.time = 0;
    this.fadeAlpha = 0;
    this.textAlpha = 0;
    this.menuVisible = false;
    this.soundPlayed = false;
    
    // Check if any saves exist
    const hasSave = this.checkForSave();
    const items = hasSave 
      ? ["Continue", "Title Screen"]
      : ["Title Screen"];
    
    this.menu = new GameOverMenu(items);
  }

  /**
   * Check if any save slot has data
   */
  private checkForSave(): boolean {
    for (let i = 0; i < 3; i++) {
      if (localStorage.getItem(`tbrpg.save.${i}`)) {
        return true;
      }
    }
    return !!localStorage.getItem("tbrpg.save");
  }

  update(dt: number, input: FrameInput): void {
    this.time += dt;
    
    // Phase 1: Fade to black (0-1s)
    if (this.time < 1) {
      this.fadeAlpha = Math.min(1, this.time);
    } 
    // Phase 2: Show "Game Over" text (1-2.5s)
    else if (this.time < 2.5) {
      this.fadeAlpha = 1;
      this.textAlpha = Math.min(1, (this.time - 1) / 0.5);
      
      // Play game over sound once text appears
      if (!this.soundPlayed && this.time > 1.2) {
        playSound("game_over");
        this.soundPlayed = true;
      }
    }
    // Phase 3: Show menu (2.5s+)
    else {
      this.menuVisible = true;
      this.menu?.handleInput(input);
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    // Black background with fade
    ctx.fillStyle = `rgba(0, 0, 0, ${this.fadeAlpha})`;
    ctx.fillRect(0, 0, 320, 180);
    
    if (this.textAlpha > 0) {
      ctx.save();
      ctx.textAlign = "center";
      
      // "GAME OVER" text with blood red color
      const textY = 60;
      ctx.font = "bold 24px monospace";
      
      // Glow effect
      const glowIntensity = (Math.sin(this.time * 2) + 1) * 0.3 * this.textAlpha;
      ctx.fillStyle = `rgba(139, 0, 0, ${glowIntensity})`;
      ctx.fillText("GAME OVER", 160, textY + 2);
      
      // Main text
      ctx.fillStyle = `rgba(180, 30, 30, ${this.textAlpha})`;
      ctx.fillText("GAME OVER", 160, textY);
      
      // Subtitle
      if (this.time > 2) {
        const subtitleAlpha = Math.min(1, (this.time - 2) * 2) * this.textAlpha;
        ctx.font = "10px monospace";
        ctx.fillStyle = `rgba(150, 150, 150, ${subtitleAlpha * 0.8})`;
        ctx.fillText("Your party has been defeated...", 160, textY + 24);
      }
      
      ctx.restore();
    }
    
    // Menu panel
    if (this.menuVisible) {
      const panelX = 100;
      const panelY = 110;
      const panelW = 120;
      const panelH = 60;
      
      // Panel background
      ctx.fillStyle = "rgba(20, 10, 10, 0.9)";
      ctx.fillRect(panelX, panelY, panelW, panelH);
      
      // Panel border
      ctx.strokeStyle = "#4a2020";
      ctx.lineWidth = 1;
      ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);
      
      this.menu?.render(ctx, panelX + 8, panelY + 8, panelW - 16, panelH - 16);
    }
  }

  destroy(): void {
    this.menu = null;
  }
}

// Export singleton instance
export const gameOver: Scene = new GameOverScene();

// Self-register with engine
if (typeof window !== "undefined" && (window as any).engine) {
  (window as any).engine.register("gameOver", gameOver);
}
