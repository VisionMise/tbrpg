/**
 * Merchant System
 * --------------------------------------
 * Handles shop inventories, buy/sell operations, and pricing.
 * Uses data loaded via dataLoader.ts.
 */

import { getItem, Item, isEquipment, isConsumable, ItemCategory } from "./items.js";
import { playerInventory } from "./inventory.js";
import { getShopData, getShopsData, ShopData, ShopDialogData } from "./dataLoader.js";

// ============================================================
// Shop Types (re-export from dataLoader)
// ============================================================

export type { ShopData, ShopDialogData } from "./dataLoader.js";

/**
 * Shop type categories.
 */
export interface ShopTypeDefinition {
	name: string;
	canBuyCategories: string[];
	canSellCategories: string[];
}

// ============================================================
// Shop Types Data (loaded alongside shops)
// ============================================================

let shopTypesData: Record<string, ShopTypeDefinition> = {};

/**
 * Initialize shop types from loaded data.
 * Called after loadGameData().
 */
export function initShopTypes(): void {
	// Default shop types - can be extended from JSON
	shopTypesData = {
		general: {
			name: "General Store",
			canBuyCategories: ["consumable", "material"],
			canSellCategories: ["consumable", "material", "keyitem"],
		},
		weapon: {
			name: "Weapon Shop",
			canBuyCategories: ["weapon"],
			canSellCategories: ["weapon"],
		},
		armor: {
			name: "Armor Shop",
			canBuyCategories: ["armor", "shield", "accessory"],
			canSellCategories: ["armor", "shield", "accessory"],
		},
		inn: {
			name: "Inn",
			canBuyCategories: [],
			canSellCategories: [],
		},
		magic: {
			name: "Magic Shop",
			canBuyCategories: ["consumable", "accessory"],
			canSellCategories: ["consumable", "accessory"],
		},
	};
	console.log("[Merchant] Shop types initialized");
}

/**
 * Get a shop definition by ID.
 */
export function getShop(shopId: string): ShopData | undefined {
	return getShopData(shopId);
}

/**
 * Get all shop IDs.
 */
export function getShopIds(): string[] {
	return getShopsData().shops.map(s => s.id);
}

/**
 * Get shop type definition.
 */
export function getShopType(typeId: string): ShopTypeDefinition | undefined {
	return shopTypesData[typeId];
}

// ============================================================
// Shop Instance (runtime state)
// ============================================================

/**
 * Active shop instance with runtime state.
 */
export class Shop {
	private definition: ShopData;
	/** Runtime stock (tracks purchases). */
	private runtimeStock: Map<string, number> = new Map();

	constructor(shopId: string) {
		const def = getShop(shopId);
		if (!def) {
			throw new Error(`Unknown shop: ${shopId}`);
		}
		this.definition = def;

		// Initialize runtime stock from definition
		if (def.inventory) {
			for (const item of def.inventory) {
				this.runtimeStock.set(item.itemId, item.stock);
			}
		}
	}

	/**
	 * Get shop ID.
	 */
	getId(): string {
		return this.definition.id;
	}

	/**
	 * Get shop name.
	 */
	getName(): string {
		return this.definition.name;
	}

	/**
	 * Get shop type.
	 */
	getType(): string {
		return this.definition.type;
	}

	/**
	 * Get dialog message.
	 */
	getDialog(key: keyof ShopDialogData): string {
		return this.definition.dialog[key] ?? "";
	}

	/**
	 * Get buy price for an item.
	 */
	getBuyPrice(itemId: string): number {
		const item = getItem(itemId);
		if (!item) return 0;
		const markup = this.definition.buyMarkup ?? 1.0;
		return Math.ceil(item.buyPrice * markup);
	}

	/**
	 * Get sell price for an item.
	 */
	getSellPrice(itemId: string): number {
		const item = getItem(itemId);
		if (!item) return 0;
		const markdown = this.definition.sellMarkdown ?? 0.5;
		return Math.floor(item.sellPrice * markdown);
	}

	/**
	 * Get available items for purchase.
	 */
	getAvailableItems(): Array<{ item: Item; stock: number; price: number }> {
		const items: Array<{ item: Item; stock: number; price: number }> = [];

		if (!this.definition.inventory) return items;

		for (const invItem of this.definition.inventory) {
			const stock = this.runtimeStock.get(invItem.itemId) ?? 0;
			if (stock === 0) continue; // Out of stock

			const item = getItem(invItem.itemId);
			if (!item) continue;

			items.push({
				item,
				stock: stock === -1 ? -1 : stock,
				price: this.getBuyPrice(invItem.itemId),
			});
		}

		return items;
	}

	/**
	 * Check if shop can buy this item category.
	 */
	canBuyCategory(category: string): boolean {
		const shopType = getShopType(this.definition.type);
		if (!shopType) return false;
		return shopType.canSellCategories.includes(category);
	}

	/**
	 * Check if player can sell an item here.
	 */
	canSellItem(itemId: string): boolean {
		const item = getItem(itemId);
		if (!item) return false;
		if (item.sellPrice <= 0) return false;
		return this.canBuyCategory(item.category);
	}

	/**
	 * Attempt to buy an item.
	 * @returns Success message or error string
	 */
	buyItem(itemId: string, quantity = 1): { success: boolean; message: string } {
		const item = getItem(itemId);
		if (!item) {
			return { success: false, message: "Item not found." };
		}

		const stock = this.runtimeStock.get(itemId) ?? 0;
		if (stock === 0) {
			return { success: false, message: this.getDialog("noStock") || "Item out of stock." };
		}
		if (stock > 0 && stock < quantity) {
			return { success: false, message: `Only ${stock} in stock.` };
		}

		const totalPrice = this.getBuyPrice(itemId) * quantity;
		if (playerInventory.getGold() < totalPrice) {
			return { success: false, message: this.getDialog("noMoney") || "Not enough gold." };
		}

		if (!playerInventory.hasSpace() && !playerInventory.hasItem(itemId)) {
			return { success: false, message: "Inventory full!" };
		}

		// Execute transaction
		playerInventory.removeGold(totalPrice);
		playerInventory.addItem(itemId, quantity);

		// Update stock
		if (stock > 0) {
			this.runtimeStock.set(itemId, stock - quantity);
		}

		return { success: true, message: `Bought ${item.name} x${quantity}!` };
	}

	/**
	 * Attempt to sell an item.
	 * @returns Success message or error string
	 */
	sellItem(itemId: string, quantity = 1): { success: boolean; message: string } {
		const item = getItem(itemId);
		if (!item) {
			return { success: false, message: "Item not found." };
		}

		if (!this.canSellItem(itemId)) {
			return { success: false, message: "I can't buy that item." };
		}

		const owned = playerInventory.getQuantity(itemId);
		if (owned < quantity) {
			return { success: false, message: `You only have ${owned}.` };
		}

		const totalPrice = this.getSellPrice(itemId) * quantity;

		// Execute transaction
		playerInventory.removeItem(itemId, quantity);
		playerInventory.addGold(totalPrice);

		return { success: true, message: `Sold ${item.name} x${quantity} for ${totalPrice}G!` };
	}

	/**
	 * Inn: Rest the party (if this is an inn).
	 */
	rest(): { success: boolean; message: string } {
		if (this.definition.type !== "inn") {
			return { success: false, message: "This isn't an inn." };
		}

		const cost = this.definition.restCost ?? 50;
		if (playerInventory.getGold() < cost) {
			return { success: false, message: this.getDialog("noMoney") || "Not enough gold." };
		}

		playerInventory.removeGold(cost);
		return { success: true, message: this.getDialog("thanks") || "You feel refreshed!" };
	}

	/**
	 * Get rest cost (for inns).
	 */
	getRestCost(): number {
		return this.definition.restCost ?? 0;
	}
}

// ============================================================
// Active Shop State
// ============================================================

/** Currently active shop (if any). */
let activeShop: Shop | null = null;

/**
 * Open a shop.
 */
export function openShop(shopId: string): Shop {
	activeShop = new Shop(shopId);
	return activeShop;
}

/**
 * Close the current shop.
 */
export function closeShop(): void {
	activeShop = null;
}

/**
 * Get the currently active shop.
 */
export function getActiveShop(): Shop | null {
	return activeShop;
}
