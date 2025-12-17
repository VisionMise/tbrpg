/**
 * Item & Equipment System
 * --------------------------------------
 * Defines items, equipment, consumables, and their effects.
 * Items can provide stat bonuses, be consumed for effects, or be sold.
 */
import type { BaseStats, EquipSlot, CharacterClass } from "./stats.js";

/**
 * Item categories.
 */
export enum ItemCategory {
	/** Weapons - equipped in weapon slot. */
	Weapon = "weapon",
	/** Armor - equipped in body/head slots. */
	Armor = "armor",
	/** Shields - equipped in offhand slot. */
	Shield = "shield",
	/** Accessories - rings, amulets, etc. */
	Accessory = "accessory",
	/** Consumables - potions, food, etc. */
	Consumable = "consumable",
	/** Key Items - quest items, non-sellable. */
	KeyItem = "keyitem",
	/** Materials - crafting components. */
	Material = "material",
}

/**
 * Item rarity affecting stats and sell price.
 */
export enum ItemRarity {
	Common = "common",       // Gray - base stats
	Uncommon = "uncommon",   // Green - +10% stats
	Rare = "rare",           // Blue - +25% stats
	Epic = "epic",           // Purple - +50% stats
	Legendary = "legendary", // Orange - +100% stats, unique effects
}

/**
 * Rarity multipliers for stat bonuses.
 */
export const RARITY_MULTIPLIERS: Record<ItemRarity, number> = {
	[ItemRarity.Common]: 1.0,
	[ItemRarity.Uncommon]: 1.1,
	[ItemRarity.Rare]: 1.25,
	[ItemRarity.Epic]: 1.5,
	[ItemRarity.Legendary]: 2.0,
};

/**
 * Weapon type enumeration.
 */
export enum WeaponType {
	Sword = "sword",
	Axe = "axe",
	Spear = "spear",
	Bow = "bow",
	Staff = "staff",
	Dagger = "dagger",
	Mace = "mace",
	Fist = "fist",
}

/**
 * Armor type enumeration.
 */
export enum ArmorType {
	HeavyArmor = "heavy",
	LightArmor = "light",
	Robe = "robe",
	Shield = "shield",
	Helmet = "helmet",
	Hat = "hat",
}

/**
 * Effect that triggers when an item is used.
 */
export interface ItemEffect {
	/** Effect type identifier. */
	type: "heal_hp" | "heal_mp" | "buff" | "cure_status" | "damage" | "revive";
	/** Effect value (HP restored, buff strength, etc.). */
	value: number;
	/** Duration for buffs (in turns). */
	duration?: number;
	/** Target stat for buffs. */
	stat?: keyof BaseStats;
}

/**
 * Base item definition.
 */
export interface ItemDefinition {
	/** Unique item ID. */
	id: string;
	/** Display name. */
	name: string;
	/** Item description. */
	description: string;
	/** Category. */
	category: ItemCategory;
	/** Rarity. */
	rarity: ItemRarity;
	/** Buy price (0 = cannot buy). */
	buyPrice: number;
	/** Sell price (0 = cannot sell). */
	sellPrice: number;
	/** Stack limit (1 = non-stackable). */
	stackLimit: number;
	/** Icon sprite key (for future use). */
	icon?: string;
}

/**
 * Equipment-specific properties.
 */
export interface EquipmentDefinition extends ItemDefinition {
	/** Which slot this equips to. */
	slot: EquipSlot;
	/** Stat bonuses provided. */
	stats: Partial<BaseStats>;
	/** Classes that can equip this (empty = all). */
	allowedClasses?: CharacterClass[];
	/** Minimum level to equip. */
	minLevel?: number;
	/** Weapon type (if weapon). */
	weaponType?: WeaponType;
	/** Armor type (if armor/shield). */
	armorType?: ArmorType;
}

/**
 * Consumable-specific properties.
 */
export interface ConsumableDefinition extends ItemDefinition {
	/** Effect when used. */
	effect: ItemEffect;
	/** Can be used in battle. */
	usableInBattle: boolean;
	/** Can be used in field/menu. */
	usableInField: boolean;
}

/**
 * Type union for all item types.
 */
export type Item = ItemDefinition | EquipmentDefinition | ConsumableDefinition;

/**
 * Type guard for equipment.
 */
export function isEquipment(item: Item): item is EquipmentDefinition {
	return "slot" in item;
}

/**
 * Type guard for consumables.
 */
export function isConsumable(item: Item): item is ConsumableDefinition {
	return "effect" in item;
}

/**
 * Inventory slot containing item ID and quantity.
 */
export interface InventorySlot {
	itemId: string;
	quantity: number;
}

// ============================================================
// Default Item Database
// ============================================================

/**
 * Item registry - all defined items in the game.
 */
export const ITEMS: Record<string, Item> = {};

/**
 * Register an item in the database.
 * Exported for use by factory classes.
 */
export function registerItem<T extends Item>(item: T): T {
	ITEMS[item.id] = item;
	return item;
}

// ----- CONSUMABLES -----

registerItem<ConsumableDefinition>({
	id: "potion",
	name: "Potion",
	description: "Restores 50 HP.",
	category: ItemCategory.Consumable,
	rarity: ItemRarity.Common,
	buyPrice: 50,
	sellPrice: 25,
	stackLimit: 99,
	effect: { type: "heal_hp", value: 50 },
	usableInBattle: true,
	usableInField: true,
});

registerItem<ConsumableDefinition>({
	id: "hi_potion",
	name: "Hi-Potion",
	description: "Restores 150 HP.",
	category: ItemCategory.Consumable,
	rarity: ItemRarity.Uncommon,
	buyPrice: 200,
	sellPrice: 100,
	stackLimit: 99,
	effect: { type: "heal_hp", value: 150 },
	usableInBattle: true,
	usableInField: true,
});

registerItem<ConsumableDefinition>({
	id: "ether",
	name: "Ether",
	description: "Restores 30 MP.",
	category: ItemCategory.Consumable,
	rarity: ItemRarity.Common,
	buyPrice: 100,
	sellPrice: 50,
	stackLimit: 99,
	effect: { type: "heal_mp", value: 30 },
	usableInBattle: true,
	usableInField: true,
});

registerItem<ConsumableDefinition>({
	id: "antidote",
	name: "Antidote",
	description: "Cures poison.",
	category: ItemCategory.Consumable,
	rarity: ItemRarity.Common,
	buyPrice: 30,
	sellPrice: 15,
	stackLimit: 99,
	effect: { type: "cure_status", value: 0 },
	usableInBattle: true,
	usableInField: true,
});

registerItem<ConsumableDefinition>({
	id: "phoenix_down",
	name: "Phoenix Down",
	description: "Revives a KO'd ally with 25% HP.",
	category: ItemCategory.Consumable,
	rarity: ItemRarity.Rare,
	buyPrice: 500,
	sellPrice: 250,
	stackLimit: 20,
	effect: { type: "revive", value: 0.25 },
	usableInBattle: true,
	usableInField: true,
});

// ----- WEAPONS -----

registerItem<EquipmentDefinition>({
	id: "bronze_sword",
	name: "Bronze Sword",
	description: "A basic sword made of bronze.",
	category: ItemCategory.Weapon,
	rarity: ItemRarity.Common,
	buyPrice: 100,
	sellPrice: 50,
	stackLimit: 1,
	slot: "weapon" as EquipSlot,
	stats: { str: 5 },
	weaponType: WeaponType.Sword,
});

registerItem<EquipmentDefinition>({
	id: "iron_sword",
	name: "Iron Sword",
	description: "A sturdy iron sword.",
	category: ItemCategory.Weapon,
	rarity: ItemRarity.Common,
	buyPrice: 300,
	sellPrice: 150,
	stackLimit: 1,
	slot: "weapon" as EquipSlot,
	stats: { str: 10 },
	weaponType: WeaponType.Sword,
	minLevel: 5,
});

registerItem<EquipmentDefinition>({
	id: "oak_staff",
	name: "Oak Staff",
	description: "A wooden staff that enhances magic.",
	category: ItemCategory.Weapon,
	rarity: ItemRarity.Common,
	buyPrice: 80,
	sellPrice: 40,
	stackLimit: 1,
	slot: "weapon" as EquipSlot,
	stats: { int: 6, mnd: 3 },
	weaponType: WeaponType.Staff,
});

registerItem<EquipmentDefinition>({
	id: "hunters_bow",
	name: "Hunter's Bow",
	description: "A well-crafted bow for hunting.",
	category: ItemCategory.Weapon,
	rarity: ItemRarity.Common,
	buyPrice: 150,
	sellPrice: 75,
	stackLimit: 1,
	slot: "weapon" as EquipSlot,
	stats: { str: 4, agi: 3 },
	weaponType: WeaponType.Bow,
});

registerItem<EquipmentDefinition>({
	id: "iron_dagger",
	name: "Iron Dagger",
	description: "A quick, lightweight dagger.",
	category: ItemCategory.Weapon,
	rarity: ItemRarity.Common,
	buyPrice: 80,
	sellPrice: 40,
	stackLimit: 1,
	slot: "weapon" as EquipSlot,
	stats: { str: 3, agi: 4, lck: 2 },
	weaponType: WeaponType.Dagger,
});

// ----- ARMOR -----

registerItem<EquipmentDefinition>({
	id: "leather_armor",
	name: "Leather Armor",
	description: "Basic protective leather armor.",
	category: ItemCategory.Armor,
	rarity: ItemRarity.Common,
	buyPrice: 100,
	sellPrice: 50,
	stackLimit: 1,
	slot: "body" as EquipSlot,
	stats: { def: 5 },
	armorType: ArmorType.LightArmor,
});

registerItem<EquipmentDefinition>({
	id: "chain_mail",
	name: "Chain Mail",
	description: "Armor made of interlocking metal rings.",
	category: ItemCategory.Armor,
	rarity: ItemRarity.Common,
	buyPrice: 300,
	sellPrice: 150,
	stackLimit: 1,
	slot: "body" as EquipSlot,
	stats: { def: 10, agi: -2 },
	armorType: ArmorType.HeavyArmor,
	minLevel: 5,
});

registerItem<EquipmentDefinition>({
	id: "cloth_robe",
	name: "Cloth Robe",
	description: "A simple robe that enhances magic.",
	category: ItemCategory.Armor,
	rarity: ItemRarity.Common,
	buyPrice: 80,
	sellPrice: 40,
	stackLimit: 1,
	slot: "body" as EquipSlot,
	stats: { def: 2, mnd: 4 },
	armorType: ArmorType.Robe,
});

registerItem<EquipmentDefinition>({
	id: "leather_cap",
	name: "Leather Cap",
	description: "A simple leather cap.",
	category: ItemCategory.Armor,
	rarity: ItemRarity.Common,
	buyPrice: 50,
	sellPrice: 25,
	stackLimit: 1,
	slot: "head" as EquipSlot,
	stats: { def: 2 },
	armorType: ArmorType.Hat,
});

registerItem<EquipmentDefinition>({
	id: "iron_helm",
	name: "Iron Helm",
	description: "A sturdy iron helmet.",
	category: ItemCategory.Armor,
	rarity: ItemRarity.Common,
	buyPrice: 150,
	sellPrice: 75,
	stackLimit: 1,
	slot: "head" as EquipSlot,
	stats: { def: 5 },
	armorType: ArmorType.Helmet,
	minLevel: 5,
});

registerItem<EquipmentDefinition>({
	id: "wooden_shield",
	name: "Wooden Shield",
	description: "A basic wooden shield.",
	category: ItemCategory.Armor,
	rarity: ItemRarity.Common,
	buyPrice: 80,
	sellPrice: 40,
	stackLimit: 1,
	slot: "offhand" as EquipSlot,
	stats: { def: 3 },
	armorType: ArmorType.Shield,
});

// ----- ACCESSORIES -----

registerItem<EquipmentDefinition>({
	id: "power_ring",
	name: "Power Ring",
	description: "A ring that boosts strength.",
	category: ItemCategory.Accessory,
	rarity: ItemRarity.Uncommon,
	buyPrice: 500,
	sellPrice: 250,
	stackLimit: 1,
	slot: "accessory1" as EquipSlot,
	stats: { str: 5 },
});

registerItem<EquipmentDefinition>({
	id: "magic_ring",
	name: "Magic Ring",
	description: "A ring that boosts intelligence.",
	category: ItemCategory.Accessory,
	rarity: ItemRarity.Uncommon,
	buyPrice: 500,
	sellPrice: 250,
	stackLimit: 1,
	slot: "accessory1" as EquipSlot,
	stats: { int: 5 },
});

registerItem<EquipmentDefinition>({
	id: "luck_pendant",
	name: "Luck Pendant",
	description: "A pendant that brings good fortune.",
	category: ItemCategory.Accessory,
	rarity: ItemRarity.Rare,
	buyPrice: 1000,
	sellPrice: 500,
	stackLimit: 1,
	slot: "accessory2" as EquipSlot,
	stats: { lck: 10 },
});

/**
 * Get an item by ID.
 */
export function getItem(id: string): Item | undefined {
	return ITEMS[id];
}

/**
 * Get all items of a category.
 */
export function getItemsByCategory(category: ItemCategory): Item[] {
	return Object.values(ITEMS).filter(item => item.category === category);
}

/**
 * Calculate equipment stat bonuses with rarity modifier.
 */
export function getEquipmentStats(item: EquipmentDefinition): Partial<BaseStats> {
	const multiplier = RARITY_MULTIPLIERS[item.rarity];
	const result: Partial<BaseStats> = {};

	for (const [key, value] of Object.entries(item.stats)) {
		if (typeof value === "number") {
			result[key as keyof BaseStats] = Math.floor(value * multiplier);
		}
	}

	return result;
}
