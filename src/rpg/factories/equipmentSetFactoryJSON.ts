/**
 * Equipment Set Factory (JSON-based)
 * --------------------------------------
 * Generates equipment sets using JSON data files.
 */

import { EquipSlot, type EquipmentSlots, createEmptyEquipment } from "../stats.js";
import { ItemFactoryJSON } from "./itemFactoryJSON.js";
import type { EquipmentDefinition } from "../items.js";
import { ITEMS, registerItem } from "../items.js";
import {
	getMaterialsData,
	getCharactersData,
	getTierMaterials,
	type TierMaterials,
} from "../dataLoader.js";

// ============================================================
// Equipment Set Definition
// ============================================================

/**
 * An equipment set containing item IDs for each slot.
 */
export interface EquipmentSetJSON {
	/** Unique set identifier. */
	id: string;
	/** Display name. */
	name: string;
	/** Description. */
	description: string;
	/** Target class (or null for universal). */
	targetClass: string | null;
	/** Equipment tier. */
	tier: string;
	/** Item IDs by slot. */
	items: Partial<Record<EquipSlot, string>>;
	/** Set bonus when all items equipped (optional). */
	setBonus?: SetBonusJSON;
}

/**
 * Bonus provided when wearing a complete set.
 */
export interface SetBonusJSON {
	/** Required pieces for bonus. */
	requiredPieces: number;
	/** Stat bonuses. */
	stats?: Record<string, number>;
	/** Special effect description. */
	effect?: string;
}

/**
 * Registry of all equipment sets.
 */
export const EQUIPMENT_SETS_JSON: Record<string, EquipmentSetJSON> = {};

// ============================================================
// Equipment Set Factory (JSON-based)
// ============================================================

/**
 * Factory for generating equipment sets from JSON data.
 */
export class EquipmentSetFactoryJSON {
	/**
	 * Generate a class-specific equipment set for a tier.
	 * @param classId Character class ID from characters.json
	 * @param tier Equipment tier from materials.json
	 */
	static createClassSet(classId: string, tier: string): EquipmentSetJSON {
		const charactersData = getCharactersData();
		const classData = charactersData.classes[classId];
		if (!classData) {
			throw new Error(`Unknown class: ${classId}`);
		}

		const tierMaterials = getTierMaterials(tier);
		if (!tierMaterials) {
			throw new Error(`Unknown tier: ${tier}`);
		}

		const config = classData.equipment;
		const weaponMat = config.weaponMaterial === "metal" ? tierMaterials.metal : tierMaterials.magic;
		const armorMat = config.armorMaterial === "metal" ? tierMaterials.metal : tierMaterials.fabric;

		// Generate items and register them
		const items: Partial<Record<EquipSlot, string>> = {};

		// Weapon
		const weapon = ItemFactoryJSON.createWeapon(config.weapon, weaponMat);
		this.ensureItemRegistered(weapon);
		items[EquipSlot.Weapon] = weapon.id;

		// Off-hand (shields always use metal material)
		if (config.offhand) {
			const offhandMat = tierMaterials.metal; // Shields use metal
			const offhand = ItemFactoryJSON.createArmor(config.offhand, offhandMat);
			this.ensureItemRegistered(offhand);
			items[EquipSlot.OffHand] = offhand.id;
		}

		// Head - circlets use magic materials, helms use metal, caps use fabric
		let headMat = armorMat;
		if (config.head === "circlet") {
			// Circlets use magic materials (oak, ash, yew, crystal)
			headMat = tierMaterials.magic;
		} else if (config.head === "helm") {
			// Helms always use metal materials
			headMat = tierMaterials.metal;
		}
		const head = ItemFactoryJSON.createArmor(config.head, headMat);
		this.ensureItemRegistered(head);
		items[EquipSlot.Head] = head.id;

		// Body
		const body = ItemFactoryJSON.createArmor(config.body, armorMat);
		this.ensureItemRegistered(body);
		items[EquipSlot.Body] = body.id;

		// Generate set ID and name
		const className = classData.name;
		const tierName = tier.charAt(0).toUpperCase() + tier.slice(1);
		const setId = `${classId}_${tier}_set`;
		const setName = `${tierName} ${className} Set`;

		const set: EquipmentSetJSON = {
			id: setId,
			name: setName,
			description: `A ${tier} equipment set tailored for ${className}s.`,
			targetClass: classId,
			tier,
			items,
			setBonus: this.getDefaultSetBonus(classId, tier),
		};

		EQUIPMENT_SETS_JSON[setId] = set;
		return set;
	}

	/**
	 * Ensure an item is registered in the ITEMS registry.
	 */
	private static ensureItemRegistered(item: EquipmentDefinition): void {
		if (!ITEMS[item.id]) {
			registerItem(item);
		}
	}

	/**
	 * Get default set bonus for a class/tier combination.
	 */
	private static getDefaultSetBonus(classId: string, tier: string): SetBonusJSON | undefined {
		// Only provide set bonuses for intermediate tier and above
		if (tier === "starter" || tier === "basic") {
			return undefined;
		}

		const bonusMultiplier: Record<string, number> = {
			starter: 0,
			basic: 0,
			intermediate: 1,
			advanced: 2,
			elite: 3,
			legendary: 5,
		};

		const mult = bonusMultiplier[tier] ?? 0;
		if (mult === 0) return undefined;

		const classBonuses: Record<string, SetBonusJSON> = {
			fighter: {
				requiredPieces: 3,
				stats: { str: 5 * mult, def: 3 * mult },
				effect: `+${5 * mult} STR, +${3 * mult} DEF`,
			},
			mage: {
				requiredPieces: 3,
				stats: { int: 6 * mult, mp: 10 * mult },
				effect: `+${6 * mult} INT, +${10 * mult} MP`,
			},
			thief: {
				requiredPieces: 3,
				stats: { agi: 5 * mult, lck: 4 * mult },
				effect: `+${5 * mult} AGI, +${4 * mult} LCK`,
			},
			cleric: {
				requiredPieces: 3,
				stats: { mnd: 5 * mult, hp: 15 * mult },
				effect: `+${5 * mult} MND, +${15 * mult} HP`,
			},
			ranger: {
				requiredPieces: 3,
				stats: { str: 3 * mult, agi: 4 * mult },
				effect: `+${3 * mult} STR, +${4 * mult} AGI`,
			},
			paladin: {
				requiredPieces: 3,
				stats: { def: 5 * mult, mnd: 3 * mult },
				effect: `+${5 * mult} DEF, +${3 * mult} MND`,
			},
		};

		return classBonuses[classId];
	}

	/**
	 * Generate all equipment sets for all classes at a specific tier.
	 */
	static createAllClassSetsForTier(tier: string): EquipmentSetJSON[] {
		const charactersData = getCharactersData();
		const sets: EquipmentSetJSON[] = [];
		for (const classId of Object.keys(charactersData.classes)) {
			sets.push(this.createClassSet(classId, tier));
		}
		return sets;
	}

	/**
	 * Generate all equipment sets for all tiers and classes.
	 */
	static createAllSets(): EquipmentSetJSON[] {
		const materialsData = getMaterialsData();
		const sets: EquipmentSetJSON[] = [];
		for (const tier of Object.keys(materialsData.equipmentTiers)) {
			sets.push(...this.createAllClassSetsForTier(tier));
		}
		return sets;
	}

	/**
	 * Get a set by ID.
	 */
	static getSet(setId: string): EquipmentSetJSON | undefined {
		return EQUIPMENT_SETS_JSON[setId];
	}

	/**
	 * Get all sets for a specific class.
	 */
	static getSetsForClass(classId: string): EquipmentSetJSON[] {
		return Object.values(EQUIPMENT_SETS_JSON).filter(
			set => set.targetClass === classId || set.targetClass === null
		);
	}

	/**
	 * Apply an equipment set to a character's equipment slots.
	 * @param setId Equipment set ID
	 * @returns EquipmentSlots with items from the set
	 */
	static applySet(setId: string): EquipmentSlots {
		const set = EQUIPMENT_SETS_JSON[setId];
		if (!set) {
			throw new Error(`Unknown equipment set: ${setId}`);
		}

		const equipment = createEmptyEquipment();
		for (const [slot, itemId] of Object.entries(set.items)) {
			if (itemId) {
				equipment[slot as EquipSlot] = itemId;
			}
		}
		return equipment;
	}

	/**
	 * Check if a character has a complete set equipped.
	 * @param equipment Character's current equipment
	 * @param setId Set to check
	 * @returns Number of matching pieces
	 */
	static countSetPieces(equipment: EquipmentSlots, setId: string): number {
		const set = EQUIPMENT_SETS_JSON[setId];
		if (!set) return 0;

		let count = 0;
		for (const [slot, itemId] of Object.entries(set.items)) {
			if (itemId && equipment[slot as EquipSlot] === itemId) {
				count++;
			}
		}
		return count;
	}

	/**
	 * Get set bonus if enough pieces are equipped.
	 * @param equipment Character's current equipment
	 * @param setId Set to check
	 * @returns SetBonus if threshold met, undefined otherwise
	 */
	static getActiveSetBonus(equipment: EquipmentSlots, setId: string): SetBonusJSON | undefined {
		const set = EQUIPMENT_SETS_JSON[setId];
		if (!set || !set.setBonus) return undefined;

		const pieces = this.countSetPieces(equipment, setId);
		if (pieces >= set.setBonus.requiredPieces) {
			return set.setBonus;
		}
		return undefined;
	}
}

/**
 * Initialize all starter equipment sets.
 * Call this during game initialization.
 */
export function initializeEquipmentSetsJSON(): void {
	// Generate starter sets for immediate use
	EquipmentSetFactoryJSON.createAllClassSetsForTier("starter");
	EquipmentSetFactoryJSON.createAllClassSetsForTier("basic");
}

/**
 * Get the starter set ID for a character class.
 */
export function getStarterSetIdJSON(classId: string): string {
	return `${classId}_starter_set`;
}
