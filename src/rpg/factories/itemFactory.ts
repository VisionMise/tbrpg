/**
 * Item Factory
 * --------------------------------------
 * Template-based item generation system for weapons, armor, and consumables.
 * Uses material + base type combinations to generate items with proper stats.
 * Reduces boilerplate by ~50% compared to manual item definitions.
 */

import {
	ItemCategory,
	ItemRarity,
	WeaponType,
	ArmorType,
	RARITY_MULTIPLIERS,
	type ItemDefinition,
	type EquipmentDefinition,
	type ConsumableDefinition,
	type ItemEffect,
} from "../items.js";
import type { BaseStats, EquipSlot, CharacterClass } from "../stats.js";

// ============================================================
// Material System
// ============================================================

/**
 * Material types that modify base item stats.
 */
export enum Material {
	// Metals (for weapons/armor)
	Wood = "wood",
	Bronze = "bronze",
	Iron = "iron",
	Steel = "steel",
	Silver = "silver",
	Mithril = "mithril",
	Adamant = "adamant",

	// Fabrics (for robes/light armor)
	Cloth = "cloth",
	Leather = "leather",
	Silk = "silk",
	Enchanted = "enchanted",

	// Magical (for staves/accessories)
	Oak = "oak",
	Ash = "ash",
	Yew = "yew",
	Crystal = "crystal",
}

/**
 * Material properties affecting item generation.
 */
export interface MaterialProperties {
	/** Display name prefix. */
	name: string;
	/** Stat multiplier (1.0 = base). */
	statMultiplier: number;
	/** Price multiplier. */
	priceMultiplier: number;
	/** Default rarity. */
	rarity: ItemRarity;
	/** Minimum level to use. */
	minLevel: number;
}

/**
 * Material property definitions.
 */
export const MATERIAL_PROPERTIES: Record<Material, MaterialProperties> = {
	// Metals
	[Material.Wood]: { name: "Wooden", statMultiplier: 0.6, priceMultiplier: 0.3, rarity: ItemRarity.Common, minLevel: 1 },
	[Material.Bronze]: { name: "Bronze", statMultiplier: 0.8, priceMultiplier: 0.5, rarity: ItemRarity.Common, minLevel: 1 },
	[Material.Iron]: { name: "Iron", statMultiplier: 1.0, priceMultiplier: 1.0, rarity: ItemRarity.Common, minLevel: 5 },
	[Material.Steel]: { name: "Steel", statMultiplier: 1.3, priceMultiplier: 2.0, rarity: ItemRarity.Uncommon, minLevel: 10 },
	[Material.Silver]: { name: "Silver", statMultiplier: 1.5, priceMultiplier: 3.0, rarity: ItemRarity.Rare, minLevel: 15 },
	[Material.Mithril]: { name: "Mithril", statMultiplier: 2.0, priceMultiplier: 5.0, rarity: ItemRarity.Epic, minLevel: 25 },
	[Material.Adamant]: { name: "Adamantite", statMultiplier: 2.5, priceMultiplier: 10.0, rarity: ItemRarity.Legendary, minLevel: 40 },

	// Fabrics
	[Material.Cloth]: { name: "Cloth", statMultiplier: 0.7, priceMultiplier: 0.4, rarity: ItemRarity.Common, minLevel: 1 },
	[Material.Leather]: { name: "Leather", statMultiplier: 1.0, priceMultiplier: 1.0, rarity: ItemRarity.Common, minLevel: 1 },
	[Material.Silk]: { name: "Silk", statMultiplier: 1.4, priceMultiplier: 2.5, rarity: ItemRarity.Uncommon, minLevel: 10 },
	[Material.Enchanted]: { name: "Enchanted", statMultiplier: 2.0, priceMultiplier: 5.0, rarity: ItemRarity.Epic, minLevel: 25 },

	// Magical
	[Material.Oak]: { name: "Oak", statMultiplier: 0.8, priceMultiplier: 0.5, rarity: ItemRarity.Common, minLevel: 1 },
	[Material.Ash]: { name: "Ash", statMultiplier: 1.0, priceMultiplier: 1.0, rarity: ItemRarity.Common, minLevel: 5 },
	[Material.Yew]: { name: "Yew", statMultiplier: 1.5, priceMultiplier: 2.5, rarity: ItemRarity.Rare, minLevel: 15 },
	[Material.Crystal]: { name: "Crystal", statMultiplier: 2.2, priceMultiplier: 6.0, rarity: ItemRarity.Legendary, minLevel: 35 },
};

// ============================================================
// Weapon Templates
// ============================================================

/**
 * Base weapon template defining stats before material modification.
 */
export interface WeaponTemplate {
	/** Base item type. */
	type: WeaponType;
	/** Base name (e.g., "Sword", "Staff"). */
	baseName: string;
	/** Description template ({material} will be replaced). */
	description: string;
	/** Base stats. */
	baseStats: Partial<BaseStats>;
	/** Base price (before material multiplier). */
	basePrice: number;
	/** Classes that can equip (empty = all). */
	allowedClasses?: CharacterClass[];
	/** Compatible materials. */
	compatibleMaterials: Material[];
}

/**
 * Predefined weapon templates.
 */
export const WEAPON_TEMPLATES: Record<string, WeaponTemplate> = {
	sword: {
		type: WeaponType.Sword,
		baseName: "Sword",
		description: "A {material} blade, well-balanced for combat.",
		baseStats: { str: 8 },
		basePrice: 150,
		compatibleMaterials: [Material.Bronze, Material.Iron, Material.Steel, Material.Silver, Material.Mithril, Material.Adamant],
	},
	greatsword: {
		type: WeaponType.Sword,
		baseName: "Greatsword",
		description: "A massive two-handed {material} sword.",
		baseStats: { str: 14, agi: -2 },
		basePrice: 250,
		compatibleMaterials: [Material.Iron, Material.Steel, Material.Silver, Material.Mithril, Material.Adamant],
	},
	dagger: {
		type: WeaponType.Dagger,
		baseName: "Dagger",
		description: "A quick {material} blade for swift strikes.",
		baseStats: { str: 4, agi: 4, lck: 2 },
		basePrice: 80,
		compatibleMaterials: [Material.Bronze, Material.Iron, Material.Steel, Material.Silver, Material.Mithril],
	},
	axe: {
		type: WeaponType.Axe,
		baseName: "Axe",
		description: "A heavy {material} axe that cleaves through armor.",
		baseStats: { str: 12, agi: -1 },
		basePrice: 180,
		compatibleMaterials: [Material.Bronze, Material.Iron, Material.Steel, Material.Silver, Material.Adamant],
	},
	spear: {
		type: WeaponType.Spear,
		baseName: "Spear",
		description: "A {material}-tipped spear with good reach.",
		baseStats: { str: 7, agi: 2 },
		basePrice: 120,
		compatibleMaterials: [Material.Bronze, Material.Iron, Material.Steel, Material.Mithril],
	},
	staff: {
		type: WeaponType.Staff,
		baseName: "Staff",
		description: "A {material} staff that channels magical energy.",
		baseStats: { int: 8, mnd: 4 },
		basePrice: 100,
		compatibleMaterials: [Material.Oak, Material.Ash, Material.Yew, Material.Crystal],
	},
	rod: {
		type: WeaponType.Staff,
		baseName: "Rod",
		description: "A short {material} rod for focused spellcasting.",
		baseStats: { int: 10, mnd: 2 },
		basePrice: 130,
		compatibleMaterials: [Material.Oak, Material.Ash, Material.Yew, Material.Crystal],
	},
	bow: {
		type: WeaponType.Bow,
		baseName: "Bow",
		description: "A {material} bow for ranged combat.",
		baseStats: { str: 5, agi: 5 },
		basePrice: 140,
		compatibleMaterials: [Material.Oak, Material.Ash, Material.Yew],
	},
	mace: {
		type: WeaponType.Mace,
		baseName: "Mace",
		description: "A heavy {material} mace that crushes foes.",
		baseStats: { str: 10, mnd: 2 },
		basePrice: 160,
		compatibleMaterials: [Material.Bronze, Material.Iron, Material.Steel, Material.Silver],
	},
};

// ============================================================
// Armor Templates
// ============================================================

/**
 * Base armor template.
 */
export interface ArmorTemplate {
	/** Armor type. */
	type: ArmorType;
	/** Base name. */
	baseName: string;
	/** Description template. */
	description: string;
	/** Equipment slot. */
	slot: EquipSlot;
	/** Base stats. */
	baseStats: Partial<BaseStats>;
	/** Base price. */
	basePrice: number;
	/** Allowed classes. */
	allowedClasses?: CharacterClass[];
	/** Compatible materials. */
	compatibleMaterials: Material[];
}

/**
 * Predefined armor templates.
 */
export const ARMOR_TEMPLATES: Record<string, ArmorTemplate> = {
	// Body armor
	plate_armor: {
		type: ArmorType.HeavyArmor,
		baseName: "Plate Armor",
		description: "Heavy {material} plate armor for maximum protection.",
		slot: "body" as EquipSlot,
		baseStats: { def: 12, agi: -3 },
		basePrice: 350,
		compatibleMaterials: [Material.Bronze, Material.Iron, Material.Steel, Material.Mithril, Material.Adamant],
	},
	chain_mail: {
		type: ArmorType.HeavyArmor,
		baseName: "Chain Mail",
		description: "Interlocking {material} rings provide solid defense.",
		slot: "body" as EquipSlot,
		baseStats: { def: 8, agi: -1 },
		basePrice: 200,
		compatibleMaterials: [Material.Bronze, Material.Iron, Material.Steel, Material.Mithril],
	},
	vest: {
		type: ArmorType.LightArmor,
		baseName: "Vest",
		description: "A light {material} vest allowing freedom of movement.",
		slot: "body" as EquipSlot,
		baseStats: { def: 5, agi: 2 },
		basePrice: 120,
		compatibleMaterials: [Material.Leather, Material.Silk],
	},
	robe: {
		type: ArmorType.Robe,
		baseName: "Robe",
		description: "A {material} robe woven with magical threads.",
		slot: "body" as EquipSlot,
		baseStats: { def: 3, mnd: 5, int: 2 },
		basePrice: 100,
		compatibleMaterials: [Material.Cloth, Material.Silk, Material.Enchanted],
	},

	// Head armor
	helm: {
		type: ArmorType.Helmet,
		baseName: "Helm",
		description: "A sturdy {material} helmet.",
		slot: "head" as EquipSlot,
		baseStats: { def: 5 },
		basePrice: 100,
		compatibleMaterials: [Material.Bronze, Material.Iron, Material.Steel, Material.Mithril],
	},
	cap: {
		type: ArmorType.Hat,
		baseName: "Cap",
		description: "A light {material} cap.",
		slot: "head" as EquipSlot,
		baseStats: { def: 2, agi: 1 },
		basePrice: 50,
		compatibleMaterials: [Material.Cloth, Material.Leather, Material.Silk],
	},
	circlet: {
		type: ArmorType.Hat,
		baseName: "Circlet",
		description: "A {material} circlet that enhances mental focus.",
		slot: "head" as EquipSlot,
		baseStats: { def: 1, int: 3, mnd: 2 },
		basePrice: 80,
		compatibleMaterials: [Material.Silver, Material.Mithril, Material.Crystal],
	},

	// Off-hand
	shield: {
		type: ArmorType.Shield,
		baseName: "Shield",
		description: "A {material} shield for blocking attacks.",
		slot: "offhand" as EquipSlot,
		baseStats: { def: 6 },
		basePrice: 120,
		compatibleMaterials: [Material.Wood, Material.Bronze, Material.Iron, Material.Steel, Material.Mithril],
	},
	buckler: {
		type: ArmorType.Shield,
		baseName: "Buckler",
		description: "A small {material} buckler for parrying.",
		slot: "offhand" as EquipSlot,
		baseStats: { def: 3, agi: 1 },
		basePrice: 80,
		compatibleMaterials: [Material.Bronze, Material.Iron, Material.Steel],
	},
};

// ============================================================
// Consumable Templates
// ============================================================

/**
 * Base consumable template.
 */
export interface ConsumableTemplate {
	/** Base name. */
	baseName: string;
	/** Description. */
	description: string;
	/** Effect. */
	effect: ItemEffect;
	/** Base price. */
	basePrice: number;
	/** Usable in battle. */
	usableInBattle: boolean;
	/** Usable in field. */
	usableInField: boolean;
	/** Rarity. */
	rarity: ItemRarity;
}

/**
 * Predefined consumable templates with tiers.
 */
export const CONSUMABLE_TEMPLATES: Record<string, ConsumableTemplate> = {
	// Healing items
	potion: {
		baseName: "Potion",
		description: "Restores 50 HP.",
		effect: { type: "heal_hp", value: 50 },
		basePrice: 50,
		usableInBattle: true,
		usableInField: true,
		rarity: ItemRarity.Common,
	},
	hi_potion: {
		baseName: "Hi-Potion",
		description: "Restores 150 HP.",
		effect: { type: "heal_hp", value: 150 },
		basePrice: 200,
		usableInBattle: true,
		usableInField: true,
		rarity: ItemRarity.Uncommon,
	},
	mega_potion: {
		baseName: "Mega-Potion",
		description: "Restores 500 HP.",
		effect: { type: "heal_hp", value: 500 },
		basePrice: 800,
		usableInBattle: true,
		usableInField: true,
		rarity: ItemRarity.Rare,
	},
	elixir: {
		baseName: "Elixir",
		description: "Fully restores HP and MP.",
		effect: { type: "heal_hp", value: 9999 },
		basePrice: 5000,
		usableInBattle: true,
		usableInField: true,
		rarity: ItemRarity.Legendary,
	},

	// MP items
	ether: {
		baseName: "Ether",
		description: "Restores 30 MP.",
		effect: { type: "heal_mp", value: 30 },
		basePrice: 100,
		usableInBattle: true,
		usableInField: true,
		rarity: ItemRarity.Common,
	},
	hi_ether: {
		baseName: "Hi-Ether",
		description: "Restores 100 MP.",
		effect: { type: "heal_mp", value: 100 },
		basePrice: 400,
		usableInBattle: true,
		usableInField: true,
		rarity: ItemRarity.Uncommon,
	},

	// Status items
	antidote: {
		baseName: "Antidote",
		description: "Cures poison.",
		effect: { type: "cure_status", value: 0 },
		basePrice: 30,
		usableInBattle: true,
		usableInField: true,
		rarity: ItemRarity.Common,
	},
	phoenix_down: {
		baseName: "Phoenix Down",
		description: "Revives a KO'd ally with 25% HP.",
		effect: { type: "revive", value: 0.25 },
		basePrice: 500,
		usableInBattle: true,
		usableInField: true,
		rarity: ItemRarity.Rare,
	},
	phoenix_feather: {
		baseName: "Phoenix Feather",
		description: "Revives a KO'd ally with full HP.",
		effect: { type: "revive", value: 1.0 },
		basePrice: 2000,
		usableInBattle: true,
		usableInField: true,
		rarity: ItemRarity.Epic,
	},
};

// ============================================================
// Item Factory
// ============================================================

/**
 * Factory class for generating items from templates.
 */
export class ItemFactory {
	/**
	 * Generate a weapon from template and material.
	 * @param templateKey Key in WEAPON_TEMPLATES
	 * @param material Material type
	 * @param rarityOverride Optional rarity override
	 */
	static createWeapon(
		templateKey: string,
		material: Material,
		rarityOverride?: ItemRarity
	): EquipmentDefinition {
		const template = WEAPON_TEMPLATES[templateKey];
		if (!template) {
			throw new Error(`Unknown weapon template: ${templateKey}`);
		}

		if (!template.compatibleMaterials.includes(material)) {
			throw new Error(`Material ${material} not compatible with ${templateKey}`);
		}

		const matProps = MATERIAL_PROPERTIES[material];
		const rarity = rarityOverride ?? matProps.rarity;
		const rarityMult = RARITY_MULTIPLIERS[rarity];

		// Generate ID
		const id = `${material}_${templateKey}`.toLowerCase().replace(/\s+/g, "_");

		// Generate name
		const name = `${matProps.name} ${template.baseName}`;

		// Generate description
		const description = template.description.replace("{material}", matProps.name.toLowerCase());

		// Calculate stats
		const stats: Partial<BaseStats> = {};
		for (const [key, value] of Object.entries(template.baseStats)) {
			if (typeof value === "number") {
				stats[key as keyof BaseStats] = Math.floor(value * matProps.statMultiplier * rarityMult);
			}
		}

		// Calculate prices
		const basePrice = Math.floor(template.basePrice * matProps.priceMultiplier * rarityMult);

		return {
			id,
			name,
			description,
			category: ItemCategory.Weapon,
			rarity,
			buyPrice: basePrice,
			sellPrice: Math.floor(basePrice / 2),
			stackLimit: 1,
			slot: "weapon" as EquipSlot,
			stats,
			weaponType: template.type,
			allowedClasses: template.allowedClasses,
			minLevel: matProps.minLevel,
		};
	}

	/**
	 * Generate armor from template and material.
	 */
	static createArmor(
		templateKey: string,
		material: Material,
		rarityOverride?: ItemRarity
	): EquipmentDefinition {
		const template = ARMOR_TEMPLATES[templateKey];
		if (!template) {
			throw new Error(`Unknown armor template: ${templateKey}`);
		}

		if (!template.compatibleMaterials.includes(material)) {
			throw new Error(`Material ${material} not compatible with ${templateKey}`);
		}

		const matProps = MATERIAL_PROPERTIES[material];
		const rarity = rarityOverride ?? matProps.rarity;
		const rarityMult = RARITY_MULTIPLIERS[rarity];

		const id = `${material}_${templateKey}`.toLowerCase().replace(/\s+/g, "_");
		const name = `${matProps.name} ${template.baseName}`;
		const description = template.description.replace("{material}", matProps.name.toLowerCase());

		const stats: Partial<BaseStats> = {};
		for (const [key, value] of Object.entries(template.baseStats)) {
			if (typeof value === "number") {
				// Don't multiply negative stats (penalties)
				if (value < 0) {
					stats[key as keyof BaseStats] = value;
				} else {
					stats[key as keyof BaseStats] = Math.floor(value * matProps.statMultiplier * rarityMult);
				}
			}
		}

		const basePrice = Math.floor(template.basePrice * matProps.priceMultiplier * rarityMult);

		return {
			id,
			name,
			description,
			category: template.slot === ("offhand" as EquipSlot) ? ItemCategory.Shield : ItemCategory.Armor,
			rarity,
			buyPrice: basePrice,
			sellPrice: Math.floor(basePrice / 2),
			stackLimit: 1,
			slot: template.slot,
			stats,
			armorType: template.type,
			allowedClasses: template.allowedClasses,
			minLevel: matProps.minLevel,
		};
	}

	/**
	 * Generate consumable from template.
	 */
	static createConsumable(templateKey: string): ConsumableDefinition {
		const template = CONSUMABLE_TEMPLATES[templateKey];
		if (!template) {
			throw new Error(`Unknown consumable template: ${templateKey}`);
		}

		return {
			id: templateKey,
			name: template.baseName,
			description: template.description,
			category: ItemCategory.Consumable,
			rarity: template.rarity,
			buyPrice: template.basePrice,
			sellPrice: Math.floor(template.basePrice / 2),
			stackLimit: 99,
			effect: { ...template.effect },
			usableInBattle: template.usableInBattle,
			usableInField: template.usableInField,
		};
	}

	/**
	 * Generate all weapons for a given material.
	 */
	static createAllWeaponsForMaterial(material: Material): EquipmentDefinition[] {
		const weapons: EquipmentDefinition[] = [];
		for (const [key, template] of Object.entries(WEAPON_TEMPLATES)) {
			if (template.compatibleMaterials.includes(material)) {
				weapons.push(this.createWeapon(key, material));
			}
		}
		return weapons;
	}

	/**
	 * Generate all armor for a given material.
	 */
	static createAllArmorForMaterial(material: Material): EquipmentDefinition[] {
		const armor: EquipmentDefinition[] = [];
		for (const [key, template] of Object.entries(ARMOR_TEMPLATES)) {
			if (template.compatibleMaterials.includes(material)) {
				armor.push(this.createArmor(key, material));
			}
		}
		return armor;
	}

	/**
	 * Generate all consumables.
	 */
	static createAllConsumables(): ConsumableDefinition[] {
		return Object.keys(CONSUMABLE_TEMPLATES).map(key => this.createConsumable(key));
	}

	/**
	 * Generate a complete equipment tier (all weapons + armor for a material).
	 */
	static createEquipmentTier(material: Material): (EquipmentDefinition)[] {
		return [
			...this.createAllWeaponsForMaterial(material),
			...this.createAllArmorForMaterial(material),
		];
	}
}

/**
 * Generate and return all factory-created items (for bulk registration).
 */
export function generateFactoryItems(): {
	weapons: EquipmentDefinition[];
	armor: EquipmentDefinition[];
	consumables: ConsumableDefinition[];
} {
	const weapons: EquipmentDefinition[] = [];
	const armor: EquipmentDefinition[] = [];

	// Generate equipment for all materials
	const equipmentMaterials = [
		Material.Bronze,
		Material.Iron,
		Material.Steel,
		Material.Silver,
		Material.Mithril,
		Material.Adamant,
		Material.Leather,
		Material.Silk,
		Material.Enchanted,
		Material.Oak,
		Material.Ash,
		Material.Yew,
		Material.Crystal,
	];

	for (const material of equipmentMaterials) {
		weapons.push(...ItemFactory.createAllWeaponsForMaterial(material));
		armor.push(...ItemFactory.createAllArmorForMaterial(material));
	}

	const consumables = ItemFactory.createAllConsumables();

	return { weapons, armor, consumables };
}
