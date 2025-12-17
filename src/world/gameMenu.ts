/**
 * Game Menu Scene
 * --------------------------------------
 * Main in-game menu with access to Items, Equipment, Status, and other options.
 * Displays party info and allows navigation to sub-menus.
 */
import type { Scene, FrameInput } from "../types.js";
import { Action } from "../types.js";
import { MenuBase } from "../ui/menuBase.js";
import { getParty, getCharacterStats } from "../rpg/party.js";
import { playerInventory } from "../rpg/inventory.js";
import type { Character, DerivedStats } from "../rpg/stats.js";

const SCREEN_WIDTH = 320;
const SCREEN_HEIGHT = 180;

/**
 * Menu state enum.
 */
enum MenuState {
	Main = "main",
	Items = "items",
	Equipment = "equipment",
	Status = "status",
	Save = "save",
}

/**
 * Main menu options.
 */
class MainMenu extends MenuBase {
	private onSelect: (option: string) => void;

	constructor(onSelect: (option: string) => void) {
		super(["Items", "Equipment", "Status", "Save", "Close"]);
		this.onSelect = onSelect;
	}

	protected onConfirm(label: string): void {
		this.onSelect(label);
	}

	protected onCancel(): void {
		this.onSelect("Close");
	}
}

/**
 * Item menu for viewing and using items.
 */
class ItemMenu extends MenuBase {
	private onBack: () => void;
	private onUseItem: (itemId: string) => void;
	private itemIds: string[] = [];

	constructor(onBack: () => void, onUseItem: (itemId: string) => void) {
		super([]);
		this.onBack = onBack;
		this.onUseItem = onUseItem;
		this.refreshItems();
	}

	refreshItems(): void {
		const slots = playerInventory.getSlots();
		this.itemIds = [];
		const labels: string[] = [];

		for (const slot of slots) {
			const item = (window as any).ITEMS?.[slot.itemId];
			if (item) {
				labels.push(`${item.name} x${slot.quantity}`);
				this.itemIds.push(slot.itemId);
			} else {
				labels.push(`${slot.itemId} x${slot.quantity}`);
				this.itemIds.push(slot.itemId);
			}
		}

		if (labels.length === 0) {
			labels.push("(No items)");
			this.itemIds = [];
		}

		this.setItems(labels);
	}

	protected onConfirm(label: string): void {
		if (this.itemIds.length > 0) {
			const itemId = this.itemIds[this.selectedIndex];
			if (itemId) {
				this.onUseItem(itemId);
				this.refreshItems();
			}
		}
	}

	protected onCancel(): void {
		this.onBack();
	}
}

/**
 * Game menu scene state.
 */
let currentState: MenuState = MenuState.Main;
let mainMenu: MainMenu | null = null;
let itemMenu: ItemMenu | null = null;
let selectedPartyIndex = 0;
let message: string | null = null;
let messageTimer = 0;

export const gameMenu: Scene = {
	init() {
		currentState = MenuState.Main;
		selectedPartyIndex = 0;
		message = null;

		mainMenu = new MainMenu((option) => {
			switch (option) {
				case "Items":
					currentState = MenuState.Items;
					itemMenu = new ItemMenu(
						() => { currentState = MenuState.Main; },
						(itemId) => {
							// TODO: Use item on party member
							message = `Used ${itemId}`;
							messageTimer = 1.5;
						}
					);
					break;
				case "Equipment":
					currentState = MenuState.Equipment;
					break;
				case "Status":
					currentState = MenuState.Status;
					break;
				case "Save":
					(window as any).engine?.setScene("saveLoad");
					break;
				case "Close":
					returnToGame();
					break;
			}
		});
	},

	update(dt: number, input: FrameInput) {
		// Update message timer
		if (message && messageTimer > 0) {
			messageTimer -= dt;
			if (messageTimer <= 0) {
				message = null;
			}
		}

		switch (currentState) {
			case MenuState.Main:
				mainMenu?.handleInput(input);
				break;

			case MenuState.Items:
				itemMenu?.handleInput(input);
				break;

			case MenuState.Equipment:
			case MenuState.Status:
				// Navigate party members
				if (input.justPressed[Action.Left]) {
					selectedPartyIndex = Math.max(0, selectedPartyIndex - 1);
				}
				if (input.justPressed[Action.Right]) {
					selectedPartyIndex = Math.min(getParty().length - 1, selectedPartyIndex + 1);
				}
				if (input.justPressed[Action.Cancel]) {
					currentState = MenuState.Main;
				}
				break;
		}
	},

	render(ctx: CanvasRenderingContext2D) {
		// Dark background
		ctx.fillStyle = "#0b0e1a";
		ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

		// Party sidebar
		renderPartySidebar(ctx);

		// Main content area
		switch (currentState) {
			case MenuState.Main:
				mainMenu?.render(ctx, 100, 10, 100, 120);
				renderGoldDisplay(ctx);
				break;

			case MenuState.Items:
				itemMenu?.render(ctx, 100, 10, 140, 150);
				break;

			case MenuState.Equipment:
				renderEquipmentScreen(ctx);
				break;

			case MenuState.Status:
				renderStatusScreen(ctx);
				break;
		}

		// Message overlay
		if (message) {
			renderMessage(ctx, message);
		}
	},

	destroy() {
		mainMenu = null;
		itemMenu = null;
		message = null;
	}
};

/**
 * Return to the previous scene.
 */
function returnToGame(): void {
	(window as any).engine?.setScene("overworld");
}

/**
 * Render party info sidebar.
 */
function renderPartySidebar(ctx: CanvasRenderingContext2D): void {
	const party = getParty();

	// Sidebar background
	ctx.fillStyle = "#0e1525";
	ctx.fillRect(0, 0, 95, SCREEN_HEIGHT);
	ctx.strokeStyle = "#2dd4bf";
	ctx.lineWidth = 1;
	ctx.strokeRect(0, 0, 95, SCREEN_HEIGHT);

	ctx.font = "10px monospace";

	party.forEach((member, i) => {
		const y = 10 + i * 42;
		const isSelected = (currentState === MenuState.Status || currentState === MenuState.Equipment)
			&& i === selectedPartyIndex;

		// Selection highlight
		if (isSelected) {
			ctx.fillStyle = "#1f2937";
			ctx.fillRect(2, y - 2, 91, 40);
		}

		// Name
		ctx.fillStyle = "#ffffff";
		ctx.fillText(member.name, 5, y + 10);

		// HP bar
		const stats = getCharacterStats(member);
		const hpPercent = member.currentHP / stats.maxHP;
		ctx.fillStyle = "#333333";
		ctx.fillRect(5, y + 15, 85, 6);
		ctx.fillStyle = hpPercent > 0.3 ? "#22c55e" : "#ef4444";
		ctx.fillRect(5, y + 15, 85 * hpPercent, 6);

		// HP text
		ctx.fillStyle = "#ffffff";
		ctx.fillText(`HP:${member.currentHP}/${stats.maxHP}`, 5, y + 30);

		// Level
		ctx.fillStyle = "#aaaaaa";
		ctx.fillText(`Lv${member.level}`, 65, y + 10);
	});
}

/**
 * Render gold display.
 */
function renderGoldDisplay(ctx: CanvasRenderingContext2D): void {
	ctx.fillStyle = "#ffcc00";
	ctx.font = "12px monospace";
	ctx.fillText(`Gold: ${playerInventory.getGold()}`, 100, 145);
}

/**
 * Render equipment screen.
 */
function renderEquipmentScreen(ctx: CanvasRenderingContext2D): void {
	const party = getParty();
	const member = party[selectedPartyIndex];
	if (!member) return;

	// Title
	ctx.fillStyle = "#ffffff";
	ctx.font = "12px monospace";
	ctx.fillText(`Equipment - ${member.name}`, 105, 20);

	// Equipment slots
	const slots = ["Weapon", "Off-Hand", "Head", "Body", "Acc. 1", "Acc. 2"];
	const slotKeys = ["weapon", "offhand", "head", "body", "accessory1", "accessory2"];

	ctx.font = "10px monospace";
	slots.forEach((slotName, i) => {
		const y = 35 + i * 18;
		const itemId = member.equipment[slotKeys[i] as keyof typeof member.equipment];

		ctx.fillStyle = "#888888";
		ctx.fillText(slotName + ":", 105, y);

		ctx.fillStyle = "#ffffff";
		const itemName = itemId ? (itemId.charAt(0).toUpperCase() + itemId.slice(1).replace(/_/g, " ")) : "(Empty)";
		ctx.fillText(itemName, 165, y);
	});

	// Instructions
	ctx.fillStyle = "#666666";
	ctx.fillText("← → Select character | ESC Back", 100, 170);
}

/**
 * Render status screen.
 */
function renderStatusScreen(ctx: CanvasRenderingContext2D): void {
	const party = getParty();
	const member = party[selectedPartyIndex];
	if (!member) return;

	const stats = getCharacterStats(member);

	// Title
	ctx.fillStyle = "#ffffff";
	ctx.font = "12px monospace";
	ctx.fillText(`${member.name} - ${member.class}`, 105, 20);

	// Stats in two columns
	ctx.font = "10px monospace";

	const leftStats = [
		`Level: ${member.level}`,
		`HP: ${member.currentHP}/${stats.maxHP}`,
		`MP: ${member.currentMP}/${stats.maxMP}`,
		`STR: ${stats.str}`,
		`DEF: ${stats.def}`,
	];

	const rightStats = [
		`XP: ${member.xp}`,
		`INT: ${stats.int}`,
		`MND: ${stats.mnd}`,
		`AGI: ${stats.agi}`,
		`LCK: ${stats.lck}`,
	];

	leftStats.forEach((stat, i) => {
		ctx.fillStyle = "#ffffff";
		ctx.fillText(stat, 105, 40 + i * 14);
	});

	rightStats.forEach((stat, i) => {
		ctx.fillStyle = "#ffffff";
		ctx.fillText(stat, 200, 40 + i * 14);
	});

	// Derived stats
	ctx.fillStyle = "#2dd4bf";
	ctx.fillText("Combat Stats:", 105, 120);
	ctx.fillStyle = "#ffffff";
	ctx.fillText(`ATK: ${stats.attack}  MAG: ${stats.magicAttack}`, 105, 134);
	ctx.fillText(`DEF: ${stats.defense}  MDEF: ${stats.magicDefense}`, 105, 148);
	ctx.fillText(`CRIT: ${stats.critChance}%  EVA: ${stats.evasion}%`, 105, 162);
}

/**
 * Render message overlay.
 */
function renderMessage(ctx: CanvasRenderingContext2D, text: string): void {
	ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
	ctx.fillRect(80, 70, 160, 40);
	ctx.strokeStyle = "#2dd4bf";
	ctx.lineWidth = 2;
	ctx.strokeRect(80, 70, 160, 40);

	ctx.fillStyle = "#ffffff";
	ctx.font = "12px monospace";
	ctx.textAlign = "center";
	ctx.fillText(text, SCREEN_WIDTH / 2, 95);
	ctx.textAlign = "left";
}

// Register with engine
if (typeof window !== "undefined" && (window as any).engine) {
	(window as any).engine.register("gameMenu", gameMenu);
}
