/**
 * UI Utilities
 * --------------------------------------
 * Shared rendering utilities for consistent UI elements across scenes.
 * Provides pixel-perfect bars, panels, and text rendering.
 *
 * Features:
 *  - HP/MP bars with gradient fills
 *  - Panel rendering with borders and corners
 *  - Text with shadows
 *  - Progress bars
 */

/**
 * Color definitions for UI elements
 */
export const UI_COLORS = {
  // Panel colors
  panelBackground: "#0e1525",
  panelBorder: "#2dd4bf",
  panelBorderDark: "#1a8a7a",
  
  // HP bar colors
  hpFull: "#22c55e",
  hpMid: "#f59e0b",
  hpLow: "#ef4444",
  hpBackground: "#1a1a2e",
  
  // MP bar colors
  mpFull: "#3b82f6",
  mpBackground: "#1a1a2e",
  
  // XP bar colors
  xpFull: "#a855f7",
  xpBackground: "#1a1a2e",
  
  // Text colors
  textWhite: "#ffffff",
  textGray: "#9ca3af",
  textMuted: "#6b7280",
  textHighlight: "#2dd4bf",
  textDanger: "#ef4444",
  textGold: "#fbbf24",
};

/**
 * Render an HP bar with color gradient based on percentage
 * @param ctx Canvas context
 * @param x Left position
 * @param y Top position
 * @param width Total width
 * @param height Bar height
 * @param current Current HP value
 * @param max Maximum HP value
 * @param showText Whether to show numeric value
 */
export function renderHPBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  current: number,
  max: number,
  showText = true
): void {
  const percent = Math.max(0, Math.min(1, current / max));
  const fillWidth = Math.floor(width * percent);
  
  // Background
  ctx.fillStyle = UI_COLORS.hpBackground;
  ctx.fillRect(x, y, width, height);
  
  // Determine color based on percentage
  let fillColor: string;
  if (percent > 0.5) {
    fillColor = UI_COLORS.hpFull;
  } else if (percent > 0.25) {
    fillColor = UI_COLORS.hpMid;
  } else {
    fillColor = UI_COLORS.hpLow;
  }
  
  // Fill bar
  if (fillWidth > 0) {
    // Main fill
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y, fillWidth, height);
    
    // Highlight on top (1 pixel lighter)
    ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
    ctx.fillRect(x, y, fillWidth, 1);
  }
  
  // Border
  ctx.strokeStyle = "#333344";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  
  // Text
  if (showText) {
    ctx.font = "8px monospace";
    ctx.fillStyle = UI_COLORS.textWhite;
    ctx.textAlign = "right";
    ctx.fillText(`${current}/${max}`, x + width - 2, y + height - 2);
    ctx.textAlign = "left";
  }
}

/**
 * Render an MP bar
 * @param ctx Canvas context
 * @param x Left position
 * @param y Top position
 * @param width Total width
 * @param height Bar height
 * @param current Current MP value
 * @param max Maximum MP value
 * @param showText Whether to show numeric value
 */
export function renderMPBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  current: number,
  max: number,
  showText = true
): void {
  const percent = Math.max(0, Math.min(1, current / max));
  const fillWidth = Math.floor(width * percent);
  
  // Background
  ctx.fillStyle = UI_COLORS.mpBackground;
  ctx.fillRect(x, y, width, height);
  
  // Fill bar
  if (fillWidth > 0) {
    ctx.fillStyle = UI_COLORS.mpFull;
    ctx.fillRect(x, y, fillWidth, height);
    
    // Highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
    ctx.fillRect(x, y, fillWidth, 1);
  }
  
  // Border
  ctx.strokeStyle = "#333344";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  
  // Text
  if (showText) {
    ctx.font = "8px monospace";
    ctx.fillStyle = UI_COLORS.textWhite;
    ctx.textAlign = "right";
    ctx.fillText(`${current}/${max}`, x + width - 2, y + height - 2);
    ctx.textAlign = "left";
  }
}

/**
 * Render an XP bar (for level progress)
 * @param ctx Canvas context
 * @param x Left position
 * @param y Top position
 * @param width Total width
 * @param height Bar height
 * @param current Current XP toward next level
 * @param required XP required for next level
 */
export function renderXPBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  current: number,
  required: number
): void {
  const percent = Math.max(0, Math.min(1, current / required));
  const fillWidth = Math.floor(width * percent);
  
  // Background
  ctx.fillStyle = UI_COLORS.xpBackground;
  ctx.fillRect(x, y, width, height);
  
  // Fill bar
  if (fillWidth > 0) {
    ctx.fillStyle = UI_COLORS.xpFull;
    ctx.fillRect(x, y, fillWidth, height);
    
    // Shine effect
    ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
    ctx.fillRect(x, y, fillWidth, 1);
  }
  
  // Border
  ctx.strokeStyle = "#333344";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
}

/**
 * Render a decorative panel with border and corner accents
 * @param ctx Canvas context
 * @param x Left position
 * @param y Top position
 * @param width Panel width
 * @param height Panel height
 * @param options Rendering options
 */
export function renderPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  options: {
    backgroundColor?: string;
    borderColor?: string;
    cornerColor?: string;
    cornerSize?: number;
    innerHighlight?: boolean;
  } = {}
): void {
  const {
    backgroundColor = "rgba(10, 10, 30, 0.9)",
    borderColor = "#334455",
    cornerColor = "#2dd4bf",
    cornerSize = 4,
    innerHighlight = true,
  } = options;
  
  // Background
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(x, y, width, height);
  
  // Main border
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  
  // Inner highlight
  if (innerHighlight) {
    ctx.strokeStyle = "rgba(45, 212, 191, 0.2)";
    ctx.strokeRect(x + 2.5, y + 2.5, width - 5, height - 5);
  }
  
  // Corner accents
  ctx.fillStyle = cornerColor;
  
  // Top-left
  ctx.fillRect(x, y, cornerSize, 1);
  ctx.fillRect(x, y, 1, cornerSize);
  
  // Top-right
  ctx.fillRect(x + width - cornerSize, y, cornerSize, 1);
  ctx.fillRect(x + width - 1, y, 1, cornerSize);
  
  // Bottom-left
  ctx.fillRect(x, y + height - 1, cornerSize, 1);
  ctx.fillRect(x, y + height - cornerSize, 1, cornerSize);
  
  // Bottom-right
  ctx.fillRect(x + width - cornerSize, y + height - 1, cornerSize, 1);
  ctx.fillRect(x + width - 1, y + height - cornerSize, 1, cornerSize);
}

/**
 * Render text with a shadow for better readability
 * @param ctx Canvas context
 * @param text Text to render
 * @param x X position
 * @param y Y position
 * @param color Text color
 * @param shadowColor Shadow color
 */
export function renderTextWithShadow(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color = UI_COLORS.textWhite,
  shadowColor = "#000000"
): void {
  // Shadow
  ctx.fillStyle = shadowColor;
  ctx.fillText(text, x + 1, y + 1);
  
  // Main text
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/**
 * Render a simple progress bar (generic)
 * @param ctx Canvas context
 * @param x Left position
 * @param y Top position
 * @param width Total width
 * @param height Bar height
 * @param percent Fill percentage (0-1)
 * @param fillColor Color for the filled portion
 * @param bgColor Background color
 */
export function renderProgressBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  percent: number,
  fillColor = "#2dd4bf",
  bgColor = "#1a1a2e"
): void {
  const clampedPercent = Math.max(0, Math.min(1, percent));
  const fillWidth = Math.floor(width * clampedPercent);
  
  // Background
  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y, width, height);
  
  // Fill
  if (fillWidth > 0) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y, fillWidth, height);
  }
  
  // Border
  ctx.strokeStyle = "#333344";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
}

/**
 * Render a character stat block (name, HP/MP bars, level)
 * @param ctx Canvas context
 * @param x Left position
 * @param y Top position
 * @param name Character name
 * @param level Character level
 * @param hp Current HP
 * @param maxHp Maximum HP
 * @param mp Current MP
 * @param maxMp Maximum MP
 */
export function renderCharacterStatBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  name: string,
  level: number,
  hp: number,
  maxHp: number,
  mp: number,
  maxMp: number
): void {
  const barWidth = 60;
  const barHeight = 6;
  
  // Name
  ctx.font = "10px monospace";
  ctx.fillStyle = UI_COLORS.textWhite;
  ctx.fillText(name, x, y);
  
  // Level
  ctx.fillStyle = UI_COLORS.textGray;
  ctx.fillText(`Lv${level}`, x + 70, y);
  
  // HP bar
  ctx.font = "8px monospace";
  ctx.fillStyle = UI_COLORS.textGray;
  ctx.fillText("HP", x, y + 12);
  renderHPBar(ctx, x + 16, y + 6, barWidth, barHeight, hp, maxHp, false);
  ctx.fillStyle = UI_COLORS.textWhite;
  ctx.fillText(`${hp}`, x + 78, y + 12);
  
  // MP bar
  ctx.fillStyle = UI_COLORS.textGray;
  ctx.fillText("MP", x, y + 22);
  renderMPBar(ctx, x + 16, y + 16, barWidth, barHeight, mp, maxMp, false);
  ctx.fillStyle = UI_COLORS.textWhite;
  ctx.fillText(`${mp}`, x + 78, y + 22);
}
