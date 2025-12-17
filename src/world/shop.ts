/**
 * Shop Scene
 * --------------------------------------
 * Buy/Sell interface for merchant interactions.
 * Supports item shops and inns.
 */
import type { Scene, FrameInput } from "../types.js";
import { Action } from "../types.js";
import { MenuBase } from "../ui/menuBase.js";
import { Shop, getActiveShop, closeShop } from "../rpg/merchant.js";
import { playerInventory } from "../rpg/inventory.js";
import { getItem, Item, isEquipment, isConsumable } from "../rpg/items.js";
import { getParty } from "../rpg/party.js";
import { fullHeal } from "../rpg/stats.js";

// ============================================================
// Shop Menu States
// ============================================================

enum ShopState {
	Main,        // Buy/Sell/Exit menu
	Buy,         // Buying items
	Sell,        // Selling items
	Confirm,     // Confirming transaction
	Message,     // Showing result message
}

// ============================================================
// Shop Menus
// ============================================================

/**
 * Main shop menu (Buy/Sell/Exit).
 */
class ShopMainMenu extends MenuBase {
	private onSelect: (choice: string) => void;

	constructor(isInn: boolean, onSelect: (choice: string) => void) {
		const items = isInn ? ["Rest", "Exit"] : ["Buy", "Sell", "Exit"];
		super(items);
		this.onSelect = onSelect;
	}

	protected onConfirm(label: string): void {
		this.onSelect(label);
	}

	protected onCancel(): void {
		this.onSelect("Exit");
	}
}

/**
 * Buy menu showing shop inventory.
 */
class ShopBuyMenu extends MenuBase {
	private shop: Shop;
	private shopItems: Array<{ item: Item; stock: number; price: number }>;
	private onSelect: (itemId: string | null) => void;

	constructor(shop: Shop, onSelect: (itemId: string | null) => void) {
		const items = shop.getAvailableItems();
		const labels = items.map(i => {
			const stockStr = i.stock === -1 ? "∞" : `x${i.stock}`;
			return `${i.item.name} (${stockStr}) - ${i.price}G`;
		});
		labels.push("Back");

		super(labels);
		this.shop = shop;
		this.shopItems = items;
		this.onSelect = onSelect;
	}

	protected onConfirm(label: string): void {
		if (label === "Back") {
			this.onSelect(null);
		} else {
			const idx = this.getSelectedIndex();
			if (idx < this.shopItems.length) {
				this.onSelect(this.shopItems[idx].item.id);
			}
		}
	}

	protected onCancel(): void {
		this.onSelect(null);
	}

	/**
	 * Get the currently selected item (for description panel).
	 */
	getSelectedShopItem(): Item | null {
		const idx = this.getSelectedIndex();
		if (idx < this.shopItems.length) {
			return this.shopItems[idx].item;
		}
		return null;
	}
}

/**
 * Sell menu showing player inventory.
 */
class ShopSellMenu extends MenuBase {
	private shop: Shop;
	private sellableItems: Array<{ item: Item; quantity: number; price: number }>;
	private onSelect: (itemId: string | null) => void;

	constructor(shop: Shop, onSelect: (itemId: string | null) => void) {
		// Filter player inventory to sellable items
		const sellable: Array<{ item: Item; quantity: number; price: number }> = [];
		for (const slot of playerInventory.getSlots()) {
			const item = getItem(slot.itemId);
			if (item && shop.canSellItem(slot.itemId)) {
				sellable.push({
					item,
					quantity: slot.quantity,
					price: shop.getSellPrice(slot.itemId),
				});
			}
		}

		const labels = sellable.map(i => `${i.item.name} x${i.quantity} - ${i.price}G`);
		labels.push("Back");

		super(labels);
		this.shop = shop;
		this.sellableItems = sellable;
		this.onSelect = onSelect;
	}

	protected onConfirm(label: string): void {
		if (label === "Back") {
			this.onSelect(null);
		} else {
			const idx = this.getSelectedIndex();
			if (idx < this.sellableItems.length) {
				this.onSelect(this.sellableItems[idx].item.id);
			}
		}
	}

	protected onCancel(): void {
		this.onSelect(null);
	}

	/**
	 * Get the currently selected item (for description panel).
	 */
	getSelectedSellItem(): Item | null {
		const idx = this.getSelectedIndex();
		if (idx < this.sellableItems.length) {
			return this.sellableItems[idx].item;
		}
		return null;
	}

	/**
	 * Check if there are sellable items.
	 */
	hasSellableItems(): boolean {
		return this.sellableItems.length > 0;
	}
}

// ============================================================
// Shop Scene
// ============================================================

/**
 * Shop scene implementation.
 */
class ShopScene implements Scene {
	private shop: Shop | null = null;
	private state: ShopState = ShopState.Main;

	// Menus
	private mainMenu: ShopMainMenu | null = null;
	private buyMenu: ShopBuyMenu | null = null;
	private sellMenu: ShopSellMenu | null = null;

	// Transaction state
	private selectedItemId: string | null = null;
	private message: string = "";
	private messageTimer: number = 0;

	init(): void {
		this.shop = getActiveShop();
		if (!this.shop) {
			// No shop active, go back
			(window as any).engine?.setScene("overworld");
			return;
		}

		this.state = ShopState.Main;
		this.createMainMenu();
	}

	private createMainMenu(): void {
		const isInn = this.shop?.getType() === "inn";
		this.mainMenu = new ShopMainMenu(isInn, (choice) => {
			if (choice === "Buy") {
				this.state = ShopState.Buy;
				this.buyMenu = new ShopBuyMenu(this.shop!, (itemId) => {
					if (itemId) {
						this.handleBuy(itemId);
					} else {
						this.state = ShopState.Main;
					}
				});
			} else if (choice === "Sell") {
				this.state = ShopState.Sell;
				this.sellMenu = new ShopSellMenu(this.shop!, (itemId) => {
					if (itemId) {
						this.handleSell(itemId);
					} else {
						this.state = ShopState.Main;
					}
				});
			} else if (choice === "Rest") {
				this.handleRest();
			} else if (choice === "Exit") {
				this.exitShop();
			}
		});
	}

	private handleBuy(itemId: string): void {
		const result = this.shop!.buyItem(itemId, 1);
		this.showMessage(result.message);

		// Refresh buy menu
		this.buyMenu = new ShopBuyMenu(this.shop!, (id) => {
			if (id) {
				this.handleBuy(id);
			} else {
				this.state = ShopState.Main;
			}
		});
	}

	private handleSell(itemId: string): void {
		const result = this.shop!.sellItem(itemId, 1);
		this.showMessage(result.message);

		// Refresh sell menu
		this.sellMenu = new ShopSellMenu(this.shop!, (id) => {
			if (id) {
				this.handleSell(id);
			} else {
				this.state = ShopState.Main;
			}
		});
	}

	private handleRest(): void {
		const result = this.shop!.rest();
		if (result.success) {
			// Heal the party
			const party = getParty();
			for (const member of party) {
				fullHeal(member as any);
			}
		}
		this.showMessage(result.message);
	}

	private showMessage(msg: string): void {
		this.message = msg;
		this.messageTimer = 1.5; // Show for 1.5 seconds
	}

	private exitShop(): void {
		closeShop();
		(window as any).engine?.setScene("overworld");
	}

	update(dt: number, input: FrameInput): void {
		// Handle message timer
		if (this.messageTimer > 0) {
			this.messageTimer -= dt;
			if (this.messageTimer <= 0) {
				this.message = "";
			}
			// Don't process input while showing message
			if (input.justPressed[Action.Confirm] || input.justPressed[Action.Cancel]) {
				this.messageTimer = 0;
				this.message = "";
			}
			return;
		}

		// Handle menu input
		switch (this.state) {
			case ShopState.Main:
				this.mainMenu?.handleInput(input);
				break;
			case ShopState.Buy:
				this.buyMenu?.handleInput(input);
				break;
			case ShopState.Sell:
				this.sellMenu?.handleInput(input);
				break;
		}
	}

	render(ctx: CanvasRenderingContext2D): void {
		// Background
		ctx.fillStyle = "#0b0e1a";
		ctx.fillRect(0, 0, 320, 180);

		// Shop name header
		ctx.fillStyle = "#2dd4bf";
		ctx.font = "14px monospace";
		ctx.fillText(this.shop?.getName() ?? "Shop", 12, 20);

		// Gold display
		ctx.fillStyle = "#ffd700";
		ctx.font = "10px monospace";
		ctx.fillText(`Gold: ${playerInventory.getGold()}G`, 220, 20);

		// Greeting text
		ctx.fillStyle = "#aaaaaa";
		ctx.font = "9px monospace";
		const greeting = this.shop?.getDialog("greeting") ?? "";
		ctx.fillText(greeting, 12, 36);

		// Draw appropriate menu
		switch (this.state) {
			case ShopState.Main:
				this.mainMenu?.render(ctx, 12, 50, 80, 60);
				break;
			case ShopState.Buy:
				this.buyMenu?.render(ctx, 12, 50, 200, 110);
				this.renderItemDescription(ctx, this.buyMenu?.getSelectedShopItem() ?? null);
				break;
			case ShopState.Sell:
				if (this.sellMenu?.hasSellableItems()) {
					this.sellMenu?.render(ctx, 12, 50, 200, 110);
					this.renderItemDescription(ctx, this.sellMenu?.getSelectedSellItem() ?? null);
				} else {
					ctx.fillStyle = "#888888";
					ctx.font = "10px monospace";
					ctx.fillText("Nothing to sell here.", 12, 65);
					ctx.fillText("Press [Cancel] to go back.", 12, 80);
				}
				break;
		}

		// Message overlay
		if (this.message) {
			this.renderMessage(ctx);
		}
	}

	private renderItemDescription(ctx: CanvasRenderingContext2D, item: Item | null): void {
		if (!item) return;

		// Description panel
		ctx.fillStyle = "#1a1a2e";
		ctx.fillRect(12, 165, 296, 12);
		ctx.strokeStyle = "#444444";
		ctx.strokeRect(12, 165, 296, 12);

		ctx.fillStyle = "#cccccc";
		ctx.font = "8px monospace";
		ctx.fillText(item.description, 16, 174);
	}

	private renderMessage(ctx: CanvasRenderingContext2D): void {
		// Semi-transparent overlay
		ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
		ctx.fillRect(40, 70, 240, 40);

		ctx.strokeStyle = "#2dd4bf";
		ctx.strokeRect(40, 70, 240, 40);

		ctx.fillStyle = "#ffffff";
		ctx.font = "10px monospace";
		ctx.fillText(this.message, 50, 94);
	}

	destroy(): void {
		this.shop = null;
		this.mainMenu = null;
		this.buyMenu = null;
		this.sellMenu = null;
	}
}

// Export scene instance
export const shop: Scene = new ShopScene();

// Self-register with engine
if (typeof window !== "undefined" && (window as any).engine) {
	(window as any).engine.register("shop", shop);
}
