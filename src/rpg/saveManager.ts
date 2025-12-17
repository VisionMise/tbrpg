/**
 * Save Manager
 * --------------------------------------
 * Handles game save/load operations with multiple slots,
 * data validation, and version migration support.
 */

import type { Character, EquipmentSlots } from "./stats.js";
import type { InventorySlot } from "./items.js";

// ============================================================
// Save Data Schema
// ============================================================

/**
 * Version of the save data format.
 * Increment when making breaking changes to the save structure.
 */
export const SAVE_VERSION = 1;

/**
 * Maximum number of save slots.
 */
export const MAX_SAVE_SLOTS = 3;

/**
 * LocalStorage key prefix for save slots.
 */
const SAVE_KEY_PREFIX = "tbrpg.save.slot";

/**
 * LocalStorage key for global settings (not per-slot).
 */
const SETTINGS_KEY = "tbrpg.settings";

/**
 * Serializable character data for saves.
 */
export interface SavedCharacter {
	id: string;
	name: string;
	class: string;
	level: number;
	xp: number;
	currentHP: number;
	currentMP: number;
	equipment: EquipmentSlots;
	skills: string[];
}

/**
 * Serializable inventory data.
 */
export interface SavedInventory {
	slots: InventorySlot[];
	gold: number;
}

/**
 * Game progress flags (quests, events, etc.).
 */
export interface GameFlags {
	[key: string]: boolean | number | string;
}

/**
 * Complete save data structure.
 */
export interface SaveData {
	/** Save format version for migration. */
	version: number;
	/** Slot number (1-3). */
	slot: number;
	/** ISO timestamp when saved. */
	savedAt: string;
	/** Total playtime in seconds. */
	playtime: number;
	/** Current scene/map name. */
	location: string;
	/** Player position on map. */
	position: { x: number; y: number };
	/** Party members. */
	party: SavedCharacter[];
	/** Inventory contents and gold. */
	inventory: SavedInventory;
	/** Game progress flags. */
	flags: GameFlags;
}

/**
 * Preview data for save slot selection UI.
 */
export interface SaveSlotPreview {
	slot: number;
	exists: boolean;
	leaderName?: string;
	leaderClass?: string;
	leaderLevel?: number;
	location?: string;
	playtime?: number;
	savedAt?: string;
}

// ============================================================
// Save Manager Class
// ============================================================

/**
 * Manages save/load operations.
 */
export class SaveManager {
	/**
	 * Get the localStorage key for a slot.
	 */
	private static getSlotKey(slot: number): string {
		return `${SAVE_KEY_PREFIX}${slot}`;
	}

	/**
	 * Check if a slot number is valid.
	 */
	private static isValidSlot(slot: number): boolean {
		return slot >= 1 && slot <= MAX_SAVE_SLOTS;
	}

	/**
	 * Save game data to a slot.
	 * @returns True if save was successful.
	 */
	static save(data: Omit<SaveData, "version" | "savedAt">): boolean {
		if (!this.isValidSlot(data.slot)) {
			console.error(`[SaveManager] Invalid slot number: ${data.slot}`);
			return false;
		}

		try {
			const saveData: SaveData = {
				...data,
				version: SAVE_VERSION,
				savedAt: new Date().toISOString(),
			};

			const json = JSON.stringify(saveData);
			localStorage.setItem(this.getSlotKey(data.slot), json);
			console.log(`[SaveManager] Saved to slot ${data.slot}`);
			return true;
		} catch (err) {
			console.error("[SaveManager] Failed to save:", err);
			return false;
		}
	}

	/**
	 * Load game data from a slot.
	 * @returns Save data or null if slot is empty/corrupted.
	 */
	static load(slot: number): SaveData | null {
		if (!this.isValidSlot(slot)) {
			console.error(`[SaveManager] Invalid slot number: ${slot}`);
			return null;
		}

		try {
			const json = localStorage.getItem(this.getSlotKey(slot));
			if (!json) return null;

			const data = JSON.parse(json) as SaveData;

			// Validate basic structure
			if (!this.validateSaveData(data)) {
				console.warn(`[SaveManager] Slot ${slot} failed validation`);
				return null;
			}

			// Migrate if needed
			const migrated = this.migrateSave(data);

			console.log(`[SaveManager] Loaded slot ${slot}`);
			return migrated;
		} catch (err) {
			console.error(`[SaveManager] Failed to load slot ${slot}:`, err);
			return null;
		}
	}

	/**
	 * Delete a save slot.
	 */
	static delete(slot: number): boolean {
		if (!this.isValidSlot(slot)) return false;

		try {
			localStorage.removeItem(this.getSlotKey(slot));
			console.log(`[SaveManager] Deleted slot ${slot}`);
			return true;
		} catch (err) {
			console.error(`[SaveManager] Failed to delete slot ${slot}:`, err);
			return false;
		}
	}

	/**
	 * Check if a slot has save data.
	 */
	static slotExists(slot: number): boolean {
		if (!this.isValidSlot(slot)) return false;
		return localStorage.getItem(this.getSlotKey(slot)) !== null;
	}

	/**
	 * Get preview data for all slots.
	 */
	static getAllSlotPreviews(): SaveSlotPreview[] {
		const previews: SaveSlotPreview[] = [];

		for (let slot = 1; slot <= MAX_SAVE_SLOTS; slot++) {
			previews.push(this.getSlotPreview(slot));
		}

		return previews;
	}

	/**
	 * Get preview data for a single slot.
	 */
	static getSlotPreview(slot: number): SaveSlotPreview {
		const data = this.load(slot);

		if (!data) {
			return { slot, exists: false };
		}

		const leader = data.party[0];
		return {
			slot,
			exists: true,
			leaderName: leader?.name,
			leaderClass: leader?.class,
			leaderLevel: leader?.level,
			location: data.location,
			playtime: data.playtime,
			savedAt: data.savedAt,
		};
	}

	/**
	 * Validate save data structure.
	 */
	private static validateSaveData(data: any): data is SaveData {
		if (!data || typeof data !== "object") return false;

		// Required fields
		if (typeof data.version !== "number") return false;
		if (typeof data.slot !== "number") return false;
		if (typeof data.savedAt !== "string") return false;
		if (typeof data.playtime !== "number") return false;
		if (typeof data.location !== "string") return false;
		if (!Array.isArray(data.party)) return false;
		if (!data.inventory || typeof data.inventory !== "object") return false;
		if (!data.position || typeof data.position !== "object") return false;

		// Validate party structure
		for (const char of data.party) {
			if (!this.validateCharacter(char)) return false;
		}

		return true;
	}

	/**
	 * Validate character data structure.
	 */
	private static validateCharacter(char: any): char is SavedCharacter {
		if (!char || typeof char !== "object") return false;
		if (typeof char.id !== "string") return false;
		if (typeof char.name !== "string") return false;
		if (typeof char.class !== "string") return false;
		if (typeof char.level !== "number") return false;
		if (typeof char.xp !== "number") return false;
		if (typeof char.currentHP !== "number") return false;
		if (typeof char.currentMP !== "number") return false;
		return true;
	}

	/**
	 * Migrate save data to current version.
	 */
	private static migrateSave(data: SaveData): SaveData {
		let current = { ...data };

		// Add migration steps as needed
		// Example: if (current.version < 2) { ... current.version = 2; }

		return current;
	}

	/**
	 * Create a backup of a slot before overwriting.
	 */
	static backup(slot: number): boolean {
		const data = this.load(slot);
		if (!data) return false;

		try {
			const backupKey = `${this.getSlotKey(slot)}.backup`;
			localStorage.setItem(backupKey, JSON.stringify(data));
			return true;
		} catch {
			return false;
		}
	}

	/**
	 * Restore from backup.
	 */
	static restoreBackup(slot: number): boolean {
		if (!this.isValidSlot(slot)) return false;

		try {
			const backupKey = `${this.getSlotKey(slot)}.backup`;
			const json = localStorage.getItem(backupKey);
			if (!json) return false;

			localStorage.setItem(this.getSlotKey(slot), json);
			return true;
		} catch {
			return false;
		}
	}
}

// ============================================================
// Helper Functions
// ============================================================

/**
 * Format playtime in seconds to HH:MM:SS string.
 */
export function formatPlaytime(seconds: number): string {
	const hours = Math.floor(seconds / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	const secs = Math.floor(seconds % 60);

	const pad = (n: number) => n.toString().padStart(2, "0");

	if (hours > 0) {
		return `${hours}:${pad(minutes)}:${pad(secs)}`;
	}
	return `${pad(minutes)}:${pad(secs)}`;
}

/**
 * Format save timestamp for display.
 */
export function formatSaveDate(isoString: string): string {
	try {
		const date = new Date(isoString);
		return date.toLocaleDateString() + " " + date.toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit",
		});
	} catch {
		return "Unknown";
	}
}

/**
 * Convert a Character to SavedCharacter for serialization.
 */
export function characterToSaved(char: Character): SavedCharacter {
	return {
		id: char.id,
		name: char.name,
		class: char.class,
		level: char.level,
		xp: char.xp,
		currentHP: char.currentHP,
		currentMP: char.currentMP,
		equipment: { ...char.equipment },
		skills: [...char.skills],
	};
}

/**
 * Convert SavedCharacter back to Character.
 */
export function savedToCharacter(saved: SavedCharacter): Character {
	return {
		id: saved.id,
		name: saved.name,
		class: saved.class as any, // CharacterClass enum
		level: saved.level,
		xp: saved.xp,
		currentHP: saved.currentHP,
		currentMP: saved.currentMP,
		equipment: { ...saved.equipment },
		skills: [...saved.skills],
	};
}
