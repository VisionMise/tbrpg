/**
 * Equipment Set Factory
 * --------------------------------------
 * Defines equipment set presets for character classes and progression tiers.
 * Equipment sets can provide bonuses when wearing complete sets.
 */

import { CharacterClass, EquipSlot, type EquipmentSlots, createEmptyEquipment } from "../stats.js";
import { Material, ItemFactory } from "./itemFactory.js";
import type { EquipmentDefinition } from "../items.js";
import { ITEMS, registerItem } from "../items.js";

// ============================================================
// Equipment Set Tiers
// ============================================================

/**
 * Equipment tier levels.
 */
export enum EquipmentTier {
	Starter = "starter",     // Level 1-5
	Basic = "basic",         // Level 5-10
	Intermediate = "intermediate", // Level 10-20
	Advanced = "advanced",   // Level 20-35
	Elite = "elite",         // Level 35-50
	Legendary = "legendary", // Level 50+
}

/**
 * Material progression by tier.
 */
export const TIER_MATERIALS: Record<EquipmentTier, {
	metal: Material;
	fabric: Material;
	magic: Material;
}> = {
	[EquipmentTier.Starter]: {
		metal: Material.Bronze,
		fabric: Material.Leather,
		magic: Material.Oak,
	},
	[EquipmentTier.Basic]: {
		metal: Material.Iron,
		fabric: Material.Leather,
		magic: Material.Ash,
	},
	[EquipmentTier.Intermediate]: {
		metal: Material.Steel,
		fabric: Material.Silk,
		magic: Material.Ash,
	},
	[EquipmentTier.Advanced]: {
		metal: Material.Silver,
		fabric: Material.Silk,
		magic: Material.Yew,
	},
	[EquipmentTier.Elite]: {
		metal: Material.Mithril,
		fabric: Material.Enchanted,
		magic: Material.Yew,
	},
	[EquipmentTier.Legendary]: {
		metal: Material.Adamant,
		fabric: Material.Enchanted,
		magic: Material.Crystal,
	},
};

// ============================================================
// Class Equipment Configurations
// ============================================================

/**
 * Equipment configuration for a class.
 */
export interface ClassEquipmentConfig {
	/** Weapon template key. */
	weapon: string;
	/** Material type for weapon. */
	weaponMaterial: "metal" | "magic";
	/** Off-hand template (null if none). */
	offhand: string | null;
	/** Head armor template. */
	head: string;
	/** Body armor template. */
	body: string;
	/** Material type for armor. */
	armorMaterial: "metal" | "fabric";
}

/**
 * Class-specific equipment configurations.
 */
export const CLASS_EQUIPMENT_CONFIG: Record<CharacterClass, ClassEquipmentConfig> = {
	[CharacterClass.Fighter]: {
		weapon: "sword",
		weaponMaterial: "metal",
		offhand: "shield",
		head: "helm",
		body: "chain_mail",
		armorMaterial: "metal",
	},
	[CharacterClass.Mage]: {
		weapon: "staff",
		weaponMaterial: "magic",
		offhand: null,
		head: "circlet",
		body: "robe",
		armorMaterial: "fabric",
	},
	[CharacterClass.Thief]: {
		weapon: "dagger",
		weaponMaterial: "metal",
		offhand: null,
		head: "cap",
		body: "vest",
		armorMaterial: "fabric",
	},
	[CharacterClass.Cleric]: {
		weapon: "mace",
		weaponMaterial: "metal",
		offhand: "shield",
		head: "helm",
		body: "robe",
		armorMaterial: "fabric",
	},
	[CharacterClass.Ranger]: {
		weapon: "bow",
		weaponMaterial: "magic",
		offhand: null,
		head: "cap",
		body: "vest",
		armorMaterial: "fabric",
	},
	[CharacterClass.Paladin]: {
		weapon: "sword",
		weaponMaterial: "metal",
		offhand: "shield",
		head: "helm",
		body: "plate_armor",
		armorMaterial: "metal",
	},
};

// ============================================================
// Equipment Set Definition
// ============================================================

/**
 * An equipment set containing item IDs for each slot.
 */
export interface EquipmentSet {
	/** Unique set identifier. */
	id: string;
	/** Display name. */
	name: string;
	/** Description. */
	description: string;
	/** Target class (or null for universal). */
	targetClass: CharacterClass | null;
	/** Equipment tier. */
	tier: EquipmentTier;
	/** Item IDs by slot. */
	items: Partial<Record<EquipSlot, string>>;
	/** Set bonus when all items equipped (optional). */
	setBonus?: SetBonus;
}

/**
 * Bonus provided when wearing a complete set.
 */
export interface SetBonus {
	/** Required pieces for bonus. */
	requiredPieces: number;
	/** Stat bonuses. */
	stats?: Partial<Record<string, number>>;
	/** Special effect description. */
	effect?: string;
}

/**
 * Registry of all equipment sets.
 */
export const EQUIPMENT_SETS: Record<string, EquipmentSet> = {};

// ============================================================
// Equipment Set Factory
// ============================================================

/**
 * Factory for generating equipment sets.
 */
export class EquipmentSetFactory {
	/**
	 * Generate a class-specific equipment set for a tier.
	 * @param charClass Character class
	 * @param tier Equipment tier
	 */
	static createClassSet(charClass: CharacterClass, tier: EquipmentTier): EquipmentSet {
		const config = CLASS_EQUIPMENT_CONFIG[charClass];
		const materials = TIER_MATERIALS[tier];

		const weaponMat = config.weaponMaterial === "metal" ? materials.metal : materials.magic;
		const armorMat = config.armorMaterial === "metal" ? materials.metal : materials.fabric;

		// Generate items and register them
		const items: Partial<Record<EquipSlot, string>> = {};

		// Weapon
		const weapon = ItemFactory.createWeapon(config.weapon, weaponMat);
		this.ensureItemRegistered(weapon);
		items[EquipSlot.Weapon] = weapon.id;

		// Off-hand
		if (config.offhand) {
			const offhand = ItemFactory.createArmor(config.offhand, armorMat);
			this.ensureItemRegistered(offhand);
			items[EquipSlot.OffHand] = offhand.id;
		}

		// Head - use circlet with magic materials for mages, else use metal/fabric
		let headMat = armorMat;
		if (config.head === "circlet") {
			// Circlets use silver/mithril/crystal - map from tier
			headMat = tier === EquipmentTier.Starter || tier === EquipmentTier.Basic
				? Material.Silver
				: tier === EquipmentTier.Legendary
					? Material.Crystal
					: Material.Mithril;
		}
		const head = ItemFactory.createArmor(config.head, headMat);
		this.ensureItemRegistered(head);
		items[EquipSlot.Head] = head.id;

		// Body
		const body = ItemFactory.createArmor(config.body, armorMat);
		this.ensureItemRegistered(body);
		items[EquipSlot.Body] = body.id;

		// Generate set ID and name
		const className = charClass.charAt(0).toUpperCase() + charClass.slice(1);
		const tierName = tier.charAt(0).toUpperCase() + tier.slice(1);
		const setId = `${charClass}_${tier}_set`;
		const setName = `${tierName} ${className} Set`;

		const set: EquipmentSet = {
			id: setId,
			name: setName,
			description: `A ${tier} equipment set tailored for ${className}s.`,
			targetClass: charClass,
			tier,
			items,
			setBonus: this.getDefaultSetBonus(charClass, tier),
		};

		EQUIPMENT_SETS[setId] = set;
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
	private static getDefaultSetBonus(charClass: CharacterClass, tier: EquipmentTier): SetBonus | undefined {
		// Only provide set bonuses for intermediate tier and above
		if (tier === EquipmentTier.Starter || tier === EquipmentTier.Basic) {
			return undefined;
		}

		const bonusMultiplier = {
			[EquipmentTier.Starter]: 0,
			[EquipmentTier.Basic]: 0,
			[EquipmentTier.Intermediate]: 1,
			[EquipmentTier.Advanced]: 2,
			[EquipmentTier.Elite]: 3,
			[EquipmentTier.Legendary]: 5,
		}[tier];

		const classBonuses: Record<CharacterClass, SetBonus> = {
			[CharacterClass.Fighter]: {
				requiredPieces: 3,
				stats: { str: 5 * bonusMultiplier, def: 3 * bonusMultiplier },
				effect: `+${5 * bonusMultiplier} STR, +${3 * bonusMultiplier} DEF`,
			},
			[CharacterClass.Mage]: {
				requiredPieces: 3,
				stats: { int: 6 * bonusMultiplier, mp: 10 * bonusMultiplier },
				effect: `+${6 * bonusMultiplier} INT, +${10 * bonusMultiplier} MP`,
			},
			[CharacterClass.Thief]: {
				requiredPieces: 3,
				stats: { agi: 5 * bonusMultiplier, lck: 4 * bonusMultiplier },
				effect: `+${5 * bonusMultiplier} AGI, +${4 * bonusMultiplier} LCK`,
			},
			[CharacterClass.Cleric]: {
				requiredPieces: 3,
				stats: { mnd: 5 * bonusMultiplier, hp: 15 * bonusMultiplier },
				effect: `+${5 * bonusMultiplier} MND, +${15 * bonusMultiplier} HP`,
			},
			[CharacterClass.Ranger]: {
				requiredPieces: 3,
				stats: { str: 3 * bonusMultiplier, agi: 4 * bonusMultiplier },
				effect: `+${3 * bonusMultiplier} STR, +${4 * bonusMultiplier} AGI`,
			},
			[CharacterClass.Paladin]: {
				requiredPieces: 3,
				stats: { def: 5 * bonusMultiplier, mnd: 3 * bonusMultiplier },
				effect: `+${5 * bonusMultiplier} DEF, +${3 * bonusMultiplier} MND`,
			},
		};

		return classBonuses[charClass];
	}

	/**
	 * Generate all equipment sets for all classes at a specific tier.
	 */
	static createAllClassSetsForTier(tier: EquipmentTier): EquipmentSet[] {
		const sets: EquipmentSet[] = [];
		for (const charClass of Object.values(CharacterClass)) {
			sets.push(this.createClassSet(charClass, tier));
		}
		return sets;
	}

	/**
	 * Generate all equipment sets for all tiers and classes.
	 */
	static createAllSets(): EquipmentSet[] {
		const sets: EquipmentSet[] = [];
		for (const tier of Object.values(EquipmentTier)) {
			sets.push(...this.createAllClassSetsForTier(tier));
		}
		return sets;
	}

	/**
	 * Get a set by ID.
	 */
	static getSet(setId: string): EquipmentSet | undefined {
		return EQUIPMENT_SETS[setId];
	}

	/**
	 * Get all sets for a specific class.
	 */
	static getSetsForClass(charClass: CharacterClass): EquipmentSet[] {
		return Object.values(EQUIPMENT_SETS).filter(
			set => set.targetClass === charClass || set.targetClass === null
		);
	}

	/**
	 * Apply an equipment set to a character's equipment slots.
	 * @param setId Equipment set ID
	 * @returns EquipmentSlots with items from the set
	 */
	static applySet(setId: string): EquipmentSlots {
		const set = EQUIPMENT_SETS[setId];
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
		const set = EQUIPMENT_SETS[setId];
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
	static getActiveSetBonus(equipment: EquipmentSlots, setId: string): SetBonus | undefined {
		const set = EQUIPMENT_SETS[setId];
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
export function initializeEquipmentSets(): void {
	// Generate starter sets for immediate use
	EquipmentSetFactory.createAllClassSetsForTier(EquipmentTier.Starter);
	EquipmentSetFactory.createAllClassSetsForTier(EquipmentTier.Basic);
}

/**
 * Get the starter set ID for a character class.
 */
export function getStarterSetId(charClass: CharacterClass): string {
	return `${charClass}_${EquipmentTier.Starter}_set`;
}
