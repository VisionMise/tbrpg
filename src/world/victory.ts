/**
 * Victory Scene
 * --------------------------------------
 * Displays when the player completes the demo/game.
 * Shows congratulations message and ending credits.
 *
 * Features:
 *  - Victory fanfare sound
 *  - Animated "Victory!" text
 *  - Scrolling credits
 *  - Option to return to title or continue playing
 */
import { Action } from "../types.js";
import type { Scene, FrameInput } from "../types.js";
import { MenuBase } from "../ui/menuBase.js";
import { playSound } from "../sound/effects.js";

/**
 * Victory menu with end-game options
 */
class VictoryMenu extends MenuBase {
  protected onConfirm(label: string): void {
    playSound("menu_select");
    
    if (label === "Continue") {
      // Return to overworld to keep playing
      (window as any).engine?.setScene("overworld");
    }
    if (label === "Title Screen") {
      (window as any).engine?.setScene("title");
    }
  }

  protected onCancel(): void {
    // No cancel action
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
 * Credit line for scrolling credits
 */
interface CreditLine {
  text: string;
  isHeader: boolean;
}

/**
 * Victory Scene implementation
 */
class VictoryScene implements Scene {
  private menu: VictoryMenu | null = null;
  private time: number = 0;
  private phase: "intro" | "credits" | "menu" = "intro";
  private soundPlayed: boolean = false;
  private creditsY: number = 180;
  private credits: CreditLine[] = [];

  init(): void {
    this.time = 0;
    this.phase = "intro";
    this.soundPlayed = false;
    this.creditsY = 180;
    
    this.credits = [
      { text: "TBRPG", isHeader: true },
      { text: "A 16-bit Retro RPG", isHeader: false },
      { text: "", isHeader: false },
      { text: "--- DEVELOPMENT ---", isHeader: true },
      { text: "", isHeader: false },
      { text: "Game Engine", isHeader: false },
      { text: "Battle System", isHeader: false },
      { text: "RPG Mechanics", isHeader: false },
      { text: "", isHeader: false },
      { text: "--- TECHNOLOGY ---", isHeader: true },
      { text: "", isHeader: false },
      { text: "TypeScript", isHeader: false },
      { text: "Canvas 2D API", isHeader: false },
      { text: "Web Audio API", isHeader: false },
      { text: "", isHeader: false },
      { text: "--- INSPIRATION ---", isHeader: true },
      { text: "", isHeader: false },
      { text: "Final Fantasy", isHeader: false },
      { text: "Dragon Quest", isHeader: false },
      { text: "Chrono Trigger", isHeader: false },
      { text: "", isHeader: false },
      { text: "--- THANK YOU ---", isHeader: true },
      { text: "", isHeader: false },
      { text: "For Playing!", isHeader: false },
      { text: "", isHeader: false },
      { text: "", isHeader: false },
      { text: "THE END", isHeader: true },
    ];
    
    this.menu = new VictoryMenu(["Continue", "Title Screen"]);
  }

  update(dt: number, input: FrameInput): void {
    this.time += dt;
    
    if (this.phase === "intro") {
      // Play victory sound at start
      if (!this.soundPlayed && this.time > 0.5) {
        playSound("victory");
        this.soundPlayed = true;
      }
      
      // Transition to credits after intro
      if (this.time > 4) {
        this.phase = "credits";
        this.time = 0;
      }
    }
    else if (this.phase === "credits") {
      // Scroll credits
      this.creditsY -= dt * 20; // 20 pixels per second
      
      // Skip to menu on any input
      if (input.justPressed[Action.Confirm] || input.justPressed[Action.Cancel]) {
        playSound("menu_select");
        this.phase = "menu";
      }
      
      // Auto-transition after credits complete
      const creditsHeight = this.credits.length * 14;
      if (this.creditsY < -creditsHeight) {
        this.phase = "menu";
      }
    }
    else if (this.phase === "menu") {
      this.menu?.handleInput(input);
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    // Background gradient (golden/bright theme)
    const gradient = ctx.createLinearGradient(0, 0, 0, 180);
    gradient.addColorStop(0, "#1a1520");
    gradient.addColorStop(0.5, "#252030");
    gradient.addColorStop(1, "#1a1520");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 320, 180);
    
    // Sparkle effect
    this.renderSparkles(ctx);
    
    if (this.phase === "intro") {
      this.renderIntro(ctx);
    }
    else if (this.phase === "credits") {
      this.renderCredits(ctx);
      
      // Skip prompt
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = "8px monospace";
      const promptAlpha = (Math.sin(this.time * 3) + 1) * 0.3 + 0.4;
      ctx.fillStyle = `rgba(200, 200, 200, ${promptAlpha})`;
      ctx.fillText("Press any button to skip", 160, 174);
      ctx.restore();
    }
    else if (this.phase === "menu") {
      this.renderMenu(ctx);
    }
  }

  /**
   * Render sparkle particles
   */
  private renderSparkles(ctx: CanvasRenderingContext2D): void {
    const sparkleCount = 30;
    for (let i = 0; i < sparkleCount; i++) {
      const seed = i * 12345;
      const x = (seed % 320);
      const y = ((seed * 7) % 180);
      const phase = (this.time * (1 + (i % 3) * 0.5) + i * 0.5) % (Math.PI * 2);
      const alpha = Math.max(0, Math.sin(phase)) * 0.6;
      const size = 1 + (i % 2);
      
      ctx.fillStyle = `rgba(255, 215, 100, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Render victory intro
   */
  private renderIntro(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = "center";
    
    // Calculate fade and scale based on time
    const fadeIn = Math.min(1, this.time / 0.5);
    const scale = 1 + Math.sin(this.time * 1.5) * 0.02;
    
    // "VICTORY!" text
    const textY = 70;
    ctx.font = `bold ${Math.floor(32 * scale)}px monospace`;
    
    // Golden glow
    const glowIntensity = (Math.sin(this.time * 3) + 1) * 0.4 + 0.3;
    ctx.fillStyle = `rgba(255, 215, 0, ${glowIntensity * fadeIn})`;
    ctx.fillText("VICTORY!", 160, textY + 3);
    
    // Main text with gradient
    const textGradient = ctx.createLinearGradient(80, textY - 30, 240, textY);
    textGradient.addColorStop(0, "#ffd700");
    textGradient.addColorStop(0.5, "#fff8dc");
    textGradient.addColorStop(1, "#ffd700");
    ctx.fillStyle = textGradient;
    ctx.globalAlpha = fadeIn;
    ctx.fillText("VICTORY!", 160, textY);
    ctx.globalAlpha = 1;
    
    // Subtitle
    if (this.time > 1.5) {
      const subAlpha = Math.min(1, (this.time - 1.5) / 0.5);
      ctx.font = "12px monospace";
      ctx.fillStyle = `rgba(220, 220, 200, ${subAlpha})`;
      ctx.fillText("Congratulations!", 160, textY + 24);
    }
    
    if (this.time > 2.5) {
      const msgAlpha = Math.min(1, (this.time - 2.5) / 0.5);
      ctx.font = "10px monospace";
      ctx.fillStyle = `rgba(180, 180, 160, ${msgAlpha})`;
      ctx.fillText("You have completed the demo.", 160, textY + 44);
    }
    
    ctx.restore();
  }

  /**
   * Render scrolling credits
   */
  private renderCredits(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = "center";
    
    let y = this.creditsY;
    for (const line of this.credits) {
      if (y > -20 && y < 200) {
        // Fade at edges
        let alpha = 1;
        if (y < 40) alpha = y / 40;
        if (y > 140) alpha = (180 - y) / 40;
        alpha = Math.max(0, Math.min(1, alpha));
        
        if (line.isHeader) {
          ctx.font = "bold 12px monospace";
          ctx.fillStyle = `rgba(255, 215, 100, ${alpha})`;
        } else {
          ctx.font = "10px monospace";
          ctx.fillStyle = `rgba(200, 200, 200, ${alpha})`;
        }
        
        ctx.fillText(line.text, 160, y);
      }
      y += 14;
    }
    
    ctx.restore();
  }

  /**
   * Render end menu
   */
  private renderMenu(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = "center";
    
    // "THE END" text
    ctx.font = "bold 24px monospace";
    const textGradient = ctx.createLinearGradient(100, 40, 220, 70);
    textGradient.addColorStop(0, "#ffd700");
    textGradient.addColorStop(0.5, "#fff8dc");
    textGradient.addColorStop(1, "#ffd700");
    ctx.fillStyle = textGradient;
    ctx.fillText("THE END", 160, 60);
    
    ctx.font = "10px monospace";
    ctx.fillStyle = "#aaaaaa";
    ctx.fillText("Thank you for playing!", 160, 80);
    
    ctx.restore();
    
    // Menu panel
    const panelX = 100;
    const panelY = 100;
    const panelW = 120;
    const panelH = 60;
    
    ctx.fillStyle = "rgba(20, 20, 30, 0.9)";
    ctx.fillRect(panelX, panelY, panelW, panelH);
    
    ctx.strokeStyle = "#554400";
    ctx.lineWidth = 1;
    ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);
    
    this.menu?.render(ctx, panelX + 8, panelY + 8, panelW - 16, panelH - 16);
  }

  destroy(): void {
    this.menu = null;
    this.credits = [];
  }
}

// Export singleton instance
export const victory: Scene = new VictoryScene();

// Self-register with engine
if (typeof window !== "undefined" && (window as any).engine) {
  (window as any).engine.register("victory", victory);
}
