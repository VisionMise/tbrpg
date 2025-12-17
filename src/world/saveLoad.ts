/**
 * Save/Load Scene
 * --------------------------------------
 * Multi-slot save/load system with previews.
 * Supports 3 save slots with party leader, level, playtime, and location display.
 */
import type { Scene, FrameInput } from "../types.js";
import { Action } from "../types.js";
import { MenuBase } from "../ui/menuBase.js";
import {
	SaveManager,
	SaveSlotPreview,
	formatPlaytime,
	formatSaveDate,
	MAX_SAVE_SLOTS,
} from "../rpg/saveManager.js";

/** Screen dimensions. */
const SCREEN_WIDTH = 320;
const SCREEN_HEIGHT = 180;

/**
 * Mode of the save/load scene.
 */
export enum SaveLoadMode {
	Load = "load",
	Save = "save",
}

/**
 * Current mode - set before entering scene.
 */
let currentMode: SaveLoadMode = SaveLoadMode.Load;

/**
 * Set the mode before transitioning to this scene.
 */
export function setSaveLoadMode(mode: SaveLoadMode): void {
	currentMode = mode;
}

/**
 * Slot selection menu.
 */
class SlotMenu extends MenuBase {
	private previews: SaveSlotPreview[];
	private mode: SaveLoadMode;
	private onSelect: (slot: number) => void;
	private onBack: () => void;

	constructor(
		mode: SaveLoadMode,
		onSelect: (slot: number) => void,
		onBack: () => void
	) {
		const previews = SaveManager.getAllSlotPreviews();
		const labels = previews.map((p, i) => `Slot ${i + 1}`);
		labels.push("Back");

		super(labels);
		this.previews = previews;
		this.mode = mode;
		this.onSelect = onSelect;
		this.onBack = onBack;
	}

	protected onConfirm(label: string): void {
		if (label === "Back") {
			this.onBack();
			return;
		}

		const slotIndex = this.selectedIndex;
		if (slotIndex >= 0 && slotIndex < MAX_SAVE_SLOTS) {
			this.onSelect(slotIndex + 1);
		}
	}

	protected onCancel(): void {
		this.onBack();
	}

	/**
	 * Get the currently highlighted slot preview.
	 */
	getSelectedPreview(): SaveSlotPreview | null {
		if (this.selectedIndex < this.previews.length) {
			return this.previews[this.selectedIndex];
		}
		return null;
	}

	/**
	 * Refresh previews after a save.
	 */
	refresh(): void {
		this.previews = SaveManager.getAllSlotPreviews();
	}
}

/**
 * Confirmation dialog for overwriting saves.
 */
class ConfirmMenu extends MenuBase {
	private onYes: () => void;
	private onNo: () => void;

	constructor(onYes: () => void, onNo: () => void) {
		super(["Yes", "No"]);
		this.selectedIndex = 1; // Default to "No"
		this.onYes = onYes;
		this.onNo = onNo;
	}

	protected onConfirm(label: string): void {
		if (label === "Yes") {
			this.onYes();
		} else {
			this.onNo();
		}
	}

	protected onCancel(): void {
		this.onNo();
	}
}

/**
 * Save/Load scene state.
 */
enum SceneState {
	SlotSelect,
	ConfirmOverwrite,
	Message,
}

/**
 * Save/Load scene implementation.
 */
class SaveLoadScene implements Scene {
	private mode: SaveLoadMode = SaveLoadMode.Load;
	private state: SceneState = SceneState.SlotSelect;
	private slotMenu: SlotMenu | null = null;
	private confirmMenu: ConfirmMenu | null = null;
	private message: string = "";
	private messageTimer: number = 0;
	private pendingSlot: number = 0;

	init(): void {
		this.mode = currentMode;
		this.state = SceneState.SlotSelect;
		this.message = "";
		this.messageTimer = 0;

		this.slotMenu = new SlotMenu(
			this.mode,
			this.handleSlotSelect.bind(this),
			this.handleBack.bind(this)
		);
	}

	private handleSlotSelect(slot: number): void {
		const preview = SaveManager.getSlotPreview(slot);

		if (this.mode === SaveLoadMode.Load) {
			if (!preview.exists) {
				this.showMessage("No save data in this slot.");
				return;
			}
			this.loadSlot(slot);
		} else {
			// Save mode
			if (preview.exists) {
				// Confirm overwrite
				this.pendingSlot = slot;
				this.state = SceneState.ConfirmOverwrite;
				this.confirmMenu = new ConfirmMenu(
					() => this.saveToSlot(slot),
					() => {
						this.state = SceneState.SlotSelect;
						this.confirmMenu = null;
					}
				);
			} else {
				this.saveToSlot(slot);
			}
		}
	}

	private loadSlot(slot: number): void {
		const data = SaveManager.load(slot);
		if (!data) {
			this.showMessage("Failed to load save data.");
			return;
		}

		// Store loaded data for the game to use
		(window as any).loadedSaveData = data;

		// Transition to the saved location
		(window as any).engine?.setScene(data.location || "overworld");
	}

	private saveToSlot(slot: number): void {
		// Get current game state (this should come from a GameState singleton)
		const gameState = (window as any).gameState;

		if (!gameState) {
			this.showMessage("No game in progress to save.");
			this.state = SceneState.SlotSelect;
			this.confirmMenu = null;
			return;
		}

		// Create backup before overwriting
		SaveManager.backup(slot);

		const success = SaveManager.save({
			slot,
			playtime: gameState.playtime || 0,
			location: gameState.currentScene || "overworld",
			position: gameState.position || { x: 0, y: 0 },
			party: gameState.party || [],
			inventory: gameState.inventory || { slots: [], gold: 0 },
			flags: gameState.flags || {},
		});

		if (success) {
			this.showMessage("Game saved!");
			this.slotMenu?.refresh();
		} else {
			this.showMessage("Failed to save game.");
		}

		this.state = SceneState.SlotSelect;
		this.confirmMenu = null;
	}

	private showMessage(msg: string): void {
		this.message = msg;
		this.messageTimer = 2.0;
		this.state = SceneState.Message;
	}

	private handleBack(): void {
		(window as any).engine?.setScene("title");
	}

	update(dt: number, input: FrameInput): void {
		// Handle message timeout
		if (this.state === SceneState.Message) {
			this.messageTimer -= dt;
			if (this.messageTimer <= 0 || input.justPressed[Action.Confirm]) {
				this.state = SceneState.SlotSelect;
				this.message = "";
			}
			return;
		}

		// Handle input based on state
		switch (this.state) {
			case SceneState.SlotSelect:
				this.slotMenu?.handleInput(input);
				break;
			case SceneState.ConfirmOverwrite:
				this.confirmMenu?.handleInput(input);
				break;
		}
	}

	render(ctx: CanvasRenderingContext2D): void {
		// Background
		ctx.fillStyle = "#0b0e1a";
		ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

		// Title
		ctx.fillStyle = "#2dd4bf";
		ctx.font = "16px monospace";
		const title = this.mode === SaveLoadMode.Load ? "Load Game" : "Save Game";
		ctx.fillText(title, 12, 24);

		// Render slot menu
		if (this.slotMenu) {
			this.slotMenu.render(ctx, 12, 40, 100, 100);
		}

		// Render preview panel
		this.renderPreviewPanel(ctx);

		// Render confirmation dialog
		if (this.state === SceneState.ConfirmOverwrite && this.confirmMenu) {
			this.renderConfirmDialog(ctx);
		}

		// Render message
		if (this.state === SceneState.Message && this.message) {
			this.renderMessage(ctx);
		}
	}

	private renderPreviewPanel(ctx: CanvasRenderingContext2D): void {
		const preview = this.slotMenu?.getSelectedPreview();
		const panelX = 130;
		const panelY = 40;
		const panelW = 180;
		const panelH = 100;

		// Panel background
		ctx.fillStyle = "#0e1525cc";
		ctx.fillRect(panelX, panelY, panelW, panelH);
		ctx.strokeStyle = "#2dd4bf";
		ctx.lineWidth = 1;
		ctx.strokeRect(panelX, panelY, panelW, panelH);

		ctx.fillStyle = "#ffffff";
		ctx.font = "10px monospace";

		if (!preview || !preview.exists) {
			ctx.fillStyle = "#888888";
			ctx.fillText("-- Empty Slot --", panelX + 8, panelY + 24);
			return;
		}

		// Leader info
		let y = panelY + 16;
		ctx.fillStyle = "#2dd4bf";
		ctx.fillText(preview.leaderName || "Unknown", panelX + 8, y);

		y += 14;
		ctx.fillStyle = "#ffffff";
		ctx.fillText(`Lv.${preview.leaderLevel} ${this.formatClass(preview.leaderClass)}`, panelX + 8, y);

		y += 14;
		ctx.fillText(`Location: ${preview.location || "Unknown"}`, panelX + 8, y);

		y += 14;
		const playtimeStr = preview.playtime !== undefined
			? formatPlaytime(preview.playtime)
			: "--:--";
		ctx.fillText(`Playtime: ${playtimeStr}`, panelX + 8, y);

		y += 14;
		ctx.fillStyle = "#888888";
		ctx.font = "8px monospace";
		const dateStr = preview.savedAt ? formatSaveDate(preview.savedAt) : "Unknown";
		ctx.fillText(`Saved: ${dateStr}`, panelX + 8, y);
	}

	private formatClass(classId?: string): string {
		if (!classId) return "";
		return classId.charAt(0).toUpperCase() + classId.slice(1);
	}

	private renderConfirmDialog(ctx: CanvasRenderingContext2D): void {
		// Darken background
		ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
		ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

		// Dialog box
		const boxW = 200;
		const boxH = 80;
		const boxX = (SCREEN_WIDTH - boxW) / 2;
		const boxY = (SCREEN_HEIGHT - boxH) / 2;

		ctx.fillStyle = "#0e1525";
		ctx.fillRect(boxX, boxY, boxW, boxH);
		ctx.strokeStyle = "#ef4444";
		ctx.lineWidth = 2;
		ctx.strokeRect(boxX, boxY, boxW, boxH);

		ctx.fillStyle = "#ffffff";
		ctx.font = "10px monospace";
		ctx.fillText("Overwrite existing save?", boxX + 12, boxY + 24);

		this.confirmMenu?.render(ctx, boxX + 60, boxY + 40, 80, 36);
	}

	private renderMessage(ctx: CanvasRenderingContext2D): void {
		const boxW = 200;
		const boxH = 40;
		const boxX = (SCREEN_WIDTH - boxW) / 2;
		const boxY = (SCREEN_HEIGHT - boxH) / 2;

		ctx.fillStyle = "#0e1525ee";
		ctx.fillRect(boxX, boxY, boxW, boxH);
		ctx.strokeStyle = "#2dd4bf";
		ctx.lineWidth = 2;
		ctx.strokeRect(boxX, boxY, boxW, boxH);

		ctx.fillStyle = "#ffffff";
		ctx.font = "10px monospace";
		ctx.textAlign = "center";
		ctx.fillText(this.message, SCREEN_WIDTH / 2, boxY + 24);
		ctx.textAlign = "left";
	}

	destroy(): void {
		this.slotMenu = null;
		this.confirmMenu = null;
	}
}

export const saveLoad: Scene = new SaveLoadScene();

// Self-register with engine if available
if (typeof window !== "undefined" && (window as any).engine) {
	(window as any).engine.register("saveLoad", saveLoad);
}
