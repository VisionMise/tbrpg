/**
 * Inventory System
 * --------------------------------------
 * Manages item storage, stacking, and operations for the player party.
 */
import { InventorySlot, Item, ITEMS, isConsumable, isEquipment, getItem } from "./items.js";

/**
 * Default inventory capacity.
 */
const DEFAULT_CAPACITY = 50;

/**
 * Inventory manager class.
 */
export class Inventory {
	/** Inventory slots. */
	private slots: InventorySlot[] = [];
	/** Maximum number of unique item stacks. */
	private capacity: number;
	/** Gold/currency amount. */
	private gold: number = 0;

	/**
	 * Create an inventory with given capacity.
	 */
	constructor(capacity = DEFAULT_CAPACITY) {
		this.capacity = capacity;
	}

	/**
	 * Get current gold amount.
	 */
	getGold(): number {
		return this.gold;
	}

	/**
	 * Add gold to inventory.
	 */
	addGold(amount: number): void {
		this.gold = Math.max(0, this.gold + amount);
	}

	/**
	 * Remove gold from inventory.
	 * @returns True if successful (had enough gold).
	 */
	removeGold(amount: number): boolean {
		if (this.gold < amount) return false;
		this.gold -= amount;
		return true;
	}

	/**
	 * Check if inventory has space for a new stack.
	 */
	hasSpace(): boolean {
		return this.slots.length < this.capacity;
	}

	/**
	 * Get number of filled slots.
	 */
	getFilledSlots(): number {
		return this.slots.length;
	}

	/**
	 * Get capacity.
	 */
	getCapacity(): number {
		return this.capacity;
	}

	/**
	 * Get all slots.
	 */
	getSlots(): ReadonlyArray<InventorySlot> {
		return this.slots;
	}

	/**
	 * Get quantity of a specific item.
	 */
	getQuantity(itemId: string): number {
		const slot = this.slots.find(s => s.itemId === itemId);
		return slot?.quantity ?? 0;
	}

	/**
	 * Check if inventory contains at least one of an item.
	 */
	hasItem(itemId: string): boolean {
		return this.getQuantity(itemId) > 0;
	}

	/**
	 * Find slot index for an item.
	 */
	private findSlotIndex(itemId: string): number {
		return this.slots.findIndex(s => s.itemId === itemId);
	}

	/**
	 * Add items to inventory.
	 * @returns Number of items actually added (may be less if full).
	 */
	addItem(itemId: string, quantity = 1): number {
		const item = getItem(itemId);
		if (!item) {
			console.warn(`[Inventory] Unknown item: ${itemId}`);
			return 0;
		}

		let remaining = quantity;
		const stackLimit = item.stackLimit;

		// Try to add to existing stack first
		const existingIndex = this.findSlotIndex(itemId);
		if (existingIndex >= 0) {
			const slot = this.slots[existingIndex];
			const canAdd = Math.min(remaining, stackLimit - slot.quantity);
			slot.quantity += canAdd;
			remaining -= canAdd;
		}

		// Create new stacks as needed
		while (remaining > 0 && this.hasSpace()) {
			const stackSize = Math.min(remaining, stackLimit);
			this.slots.push({ itemId, quantity: stackSize });
			remaining -= stackSize;
		}

		return quantity - remaining;
	}

	/**
	 * Remove items from inventory.
	 * @returns Number of items actually removed.
	 */
	removeItem(itemId: string, quantity = 1): number {
		const index = this.findSlotIndex(itemId);
		if (index < 0) return 0;

		const slot = this.slots[index];
		const toRemove = Math.min(quantity, slot.quantity);
		slot.quantity -= toRemove;

		// Remove empty slot
		if (slot.quantity <= 0) {
			this.slots.splice(index, 1);
		}

		return toRemove;
	}

	/**
	 * Use a consumable item.
	 * @returns The item effect, or null if item cannot be used.
	 */
	useItem(itemId: string): Item | null {
		const item = getItem(itemId);
		if (!item || !isConsumable(item)) return null;
		if (!this.hasItem(itemId)) return null;

		this.removeItem(itemId, 1);
		return item;
	}

	/**
	 * Sort inventory by category, then by name.
	 */
	sort(): void {
		this.slots.sort((a, b) => {
			const itemA = getItem(a.itemId);
			const itemB = getItem(b.itemId);
			if (!itemA || !itemB) return 0;

			// Sort by category first
			if (itemA.category !== itemB.category) {
				return itemA.category.localeCompare(itemB.category);
			}

			// Then by name
			return itemA.name.localeCompare(itemB.name);
		});
	}

	/**
	 * Get items by category.
	 */
	getItemsByCategory(category: string): InventorySlot[] {
		return this.slots.filter(slot => {
			const item = getItem(slot.itemId);
			return item?.category === category;
		});
	}

	/**
	 * Clear all items (keeps gold).
	 */
	clear(): void {
		this.slots = [];
	}

	/**
	 * Serialize for save data.
	 */
	serialize(): InventoryData {
		return {
			slots: [...this.slots],
			gold: this.gold,
			capacity: this.capacity,
		};
	}

	/**
	 * Deserialize from save data.
	 */
	static deserialize(data: InventoryData): Inventory {
		const inv = new Inventory(data.capacity);
		inv.slots = [...data.slots];
		inv.gold = data.gold;
		return inv;
	}
}

/**
 * Serializable inventory data structure.
 */
export interface InventoryData {
	slots: InventorySlot[];
	gold: number;
	capacity: number;
}

/**
 * Global player inventory instance.
 */
export const playerInventory = new Inventory();

/**
 * Give starting items to player.
 */
export function giveStarterItems(): void {
	playerInventory.addItem("potion", 5);
	playerInventory.addItem("ether", 2);
	playerInventory.addItem("bronze_sword", 1);
	playerInventory.addItem("leather_armor", 1);
	playerInventory.addGold(100);
}
