/**
 * Title Scene
 * --------------------------------------
 * Initial scene that presents the game title and a list of actions.
 * Uses `MenuBase` to render a simple list and handle selection.
 *
 * Features:
 *  - Animated title with glowing effect and floating animation
 *  - Starfield background with twinkling stars
 *  - Menu with Start, Continue, Options, Credits
 *
 * Options:
 *  - Start: transitions to the overworld scene
 *  - Continue: enabled only if a save is present in localStorage
 *  - Options: placeholder for future settings
 *  - Credits: shows credits overlay
 */
import { Action } from "../types.js";
import type { Scene, FrameInput } from "../types.js";
import { MenuBase } from "../ui/menuBase.js";
import { clearParty, addToParty } from "../rpg/party.js";
import { giveStarterItems } from "../rpg/inventory.js";
import { CharacterFactoryJSON } from "../rpg/factories/characterFactoryJSON.js";
import { setSaveLoadMode, SaveLoadMode } from "./saveLoad.js";
import { playSound } from "../sound/effects.js";

/**
 * Star particle for background animation
 */
interface Star {
  x: number;
  y: number;
  size: number;
  brightness: number;
  twinkleSpeed: number;
  twinkleOffset: number;
}

/**
 * Concrete menu for the Title scene.
 */
class TitleMenu extends MenuBase {
  private showCredits: boolean = false;

  protected onConfirm(label: string): void {
    playSound("menu_select");
    
    if (label === "New Game") {
      // Initialize new game using JSON-based CharacterFactory
      clearParty();
      const starterParty = CharacterFactoryJSON.createStarterParty();
      starterParty.forEach(char => addToParty(char));
      giveStarterItems();
      (window as any).engine?.setScene("overworld");
    }
    if (label.startsWith("Continue")) {
      if (label === "Continue") {
        setSaveLoadMode(SaveLoadMode.Load);
        (window as any).engine?.setScene("saveLoad");
      }
    }
    if (label === "Credits") {
      this.showCredits = true;
    }
    // Placeholders for future routes
    // if (label === "Options") { /* open options overlay */ }
  }

  protected onCancel(): void {
    if (this.showCredits) {
      playSound("menu_back");
      this.showCredits = false;
    }
    // On title screen, Cancel does nothing else (nowhere to go back to)
  }

  isShowingCredits(): boolean {
    return this.showCredits;
  }

  hideCredits(): void {
    this.showCredits = false;
  }
  
  // Override handleInput to play navigation sounds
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
 * Class-based implementation of the Title Scene to avoid extra fields
 * leaking on the exported object literal. Implements the `Scene` interface.
 */
class TitleScene implements Scene {
  private menu: TitleMenu | null = null;
  private time: number = 0;
  private stars: Star[] = [];
  
  // Title animation state
  private titleY: number = 0;
  private titleGlow: number = 0;

  init(): void {
    this.time = 0;
    this.titleY = 0;
    this.titleGlow = 0;
    
    // Initialize stars
    this.stars = [];
    for (let i = 0; i < 50; i++) {
      this.stars.push({
        x: Math.random() * 320,
        y: Math.random() * 180,
        size: Math.random() * 2 + 0.5,
        brightness: Math.random(),
        twinkleSpeed: Math.random() * 2 + 1,
        twinkleOffset: Math.random() * Math.PI * 2,
      });
    }
    
    const hasSave = this.checkForSave();
    const items = [
      "New Game",
      hasSave ? "Continue" : "Continue (no save)",
      "Options",
      "Credits",
    ];
    this.menu = new TitleMenu(items);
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
    // Also check legacy save
    return !!localStorage.getItem("tbrpg.save");
  }

  update(dt: number, input: FrameInput): void {
    this.time += dt;
    
    // Animate title float (subtle sine wave)
    this.titleY = Math.sin(this.time * 1.5) * 2;
    
    // Animate title glow (pulsing)
    this.titleGlow = (Math.sin(this.time * 2) + 1) * 0.5;
    
    // Handle credits dismissal
    if (this.menu?.isShowingCredits()) {
      if (input.justPressed[Action.Confirm] || input.justPressed[Action.Cancel]) {
        playSound("menu_back");
        this.menu.hideCredits();
        return;
      }
    }
    
    // Pass input to the menu for navigation
    this.menu?.handleInput(input);
  }

  render(ctx: CanvasRenderingContext2D): void {
    // Deep space background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 180);
    gradient.addColorStop(0, "#050510");
    gradient.addColorStop(0.5, "#0a0a20");
    gradient.addColorStop(1, "#0f0f30");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 320, 180);

    // Draw twinkling stars
    this.renderStars(ctx);

    // Title with glow effect and floating animation
    this.renderTitle(ctx);

    if (this.menu?.isShowingCredits()) {
      this.renderCredits(ctx);
    } else {
      // Menu panel with decorative border
      this.renderMenuPanel(ctx);
    }

    // Version number in corner
    ctx.fillStyle = "#555566";
    ctx.font = "8px monospace";
    ctx.fillText("v1.0.0", 280, 176);
  }

  /**
   * Render twinkling star background
   */
  private renderStars(ctx: CanvasRenderingContext2D): void {
    for (const star of this.stars) {
      const twinkle = (Math.sin(this.time * star.twinkleSpeed + star.twinkleOffset) + 1) * 0.5;
      const alpha = star.brightness * 0.3 + twinkle * 0.7;
      
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Render animated title with glow
   */
  private renderTitle(ctx: CanvasRenderingContext2D): void {
    const titleX = 160;
    const titleY = 40 + this.titleY;
    
    // Outer glow (multiple layers for soft effect)
    const glowIntensity = this.titleGlow;
    ctx.save();
    ctx.font = "bold 32px monospace";
    ctx.textAlign = "center";
    
    // Glow layers
    for (let i = 3; i > 0; i--) {
      const alpha = glowIntensity * 0.15 * (4 - i);
      ctx.fillStyle = `rgba(45, 212, 191, ${alpha})`;
      ctx.fillText("TBRPG", titleX, titleY + 2);
    }
    
    // Main title text with gradient effect
    const titleGradient = ctx.createLinearGradient(titleX - 60, titleY - 20, titleX + 60, titleY);
    titleGradient.addColorStop(0, "#2dd4bf");
    titleGradient.addColorStop(0.5, "#5eead4");
    titleGradient.addColorStop(1, "#2dd4bf");
    ctx.fillStyle = titleGradient;
    ctx.fillText("TBRPG", titleX, titleY);
    
    // Subtitle
    ctx.font = "10px monospace";
    ctx.fillStyle = "#888899";
    ctx.fillText("A 16-bit RPG Adventure", titleX, titleY + 16);
    
    // Decorative line
    const lineWidth = 100;
    const lineAlpha = 0.3 + this.titleGlow * 0.2;
    ctx.strokeStyle = `rgba(45, 212, 191, ${lineAlpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(titleX - lineWidth / 2, titleY + 24);
    ctx.lineTo(titleX + lineWidth / 2, titleY + 24);
    ctx.stroke();
    
    ctx.restore();
  }

  /**
   * Render menu panel with decorative border
   */
  private renderMenuPanel(ctx: CanvasRenderingContext2D): void {
    const panelX = 85;
    const panelY = 80;
    const panelW = 150;
    const panelH = 88;
    
    // Panel background
    ctx.fillStyle = "rgba(10, 10, 30, 0.8)";
    ctx.fillRect(panelX, panelY, panelW, panelH);
    
    // Border with corner decorations
    ctx.strokeStyle = "#334455";
    ctx.lineWidth = 1;
    ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);
    
    // Inner highlight
    ctx.strokeStyle = "rgba(45, 212, 191, 0.3)";
    ctx.strokeRect(panelX + 2.5, panelY + 2.5, panelW - 5, panelH - 5);
    
    // Corner accents
    const cornerSize = 4;
    ctx.fillStyle = "#2dd4bf";
    // Top-left
    ctx.fillRect(panelX, panelY, cornerSize, 1);
    ctx.fillRect(panelX, panelY, 1, cornerSize);
    // Top-right
    ctx.fillRect(panelX + panelW - cornerSize, panelY, cornerSize, 1);
    ctx.fillRect(panelX + panelW - 1, panelY, 1, cornerSize);
    // Bottom-left
    ctx.fillRect(panelX, panelY + panelH - 1, cornerSize, 1);
    ctx.fillRect(panelX, panelY + panelH - cornerSize, 1, cornerSize);
    // Bottom-right
    ctx.fillRect(panelX + panelW - cornerSize, panelY + panelH - 1, cornerSize, 1);
    ctx.fillRect(panelX + panelW - 1, panelY + panelH - cornerSize, 1, cornerSize);
    
    // Render menu
    this.menu?.render(ctx, panelX + 8, panelY + 8, panelW - 16, panelH - 16);
  }

  /**
   * Render credits overlay
   */
  private renderCredits(ctx: CanvasRenderingContext2D): void {
    // Darken background
    ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
    ctx.fillRect(0, 0, 320, 180);
    
    ctx.save();
    ctx.textAlign = "center";
    
    // Credits title
    ctx.font = "bold 16px monospace";
    ctx.fillStyle = "#2dd4bf";
    ctx.fillText("CREDITS", 160, 30);
    
    // Credits content
    ctx.font = "10px monospace";
    ctx.fillStyle = "#ccccdd";
    
    const credits = [
      "",
      "TBRPG",
      "A 16-bit Retro RPG",
      "",
      "--- Development ---",
      "Engine & Systems",
      "Art Direction",
      "Game Design",
      "",
      "--- Built With ---",
      "TypeScript",
      "Canvas 2D API",
      "Web Audio API",
      "",
      "--- Special Thanks ---",
      "Classic 16-bit RPGs",
      "for the inspiration",
      "",
    ];
    
    let y = 44;
    for (const line of credits) {
      if (line.startsWith("---")) {
        ctx.fillStyle = "#2dd4bf";
        ctx.fillText(line, 160, y);
        ctx.fillStyle = "#ccccdd";
      } else {
        ctx.fillText(line, 160, y);
      }
      y += 10;
    }
    
    // Press any key prompt
    const promptAlpha = (Math.sin(this.time * 3) + 1) * 0.5;
    ctx.fillStyle = `rgba(136, 136, 153, ${0.5 + promptAlpha * 0.5})`;
    ctx.fillText("Press any key to return", 160, 170);
    
    ctx.restore();
  }

  destroy(): void {
    this.menu = null;
    this.stars = [];
  }
}

// Export a single instance typed as `Scene`
export const title: Scene = new TitleScene();

// Self-register with the engine if present on window
if (typeof window !== "undefined" && (window as any).engine) {
  (window as any).engine.register("title", title);
}
