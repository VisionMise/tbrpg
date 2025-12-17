/**
 * Item Factory (JSON-based)
 * --------------------------------------
 * Template-based item generation system using JSON data files.
 * Loads templates from web/data/items.json and materials.json.
 */

import {
	ItemCategory,
	ItemRarity,
	WeaponType,
	ArmorType,
	type EquipmentDefinition,
	type ConsumableDefinition,
	type ItemEffect,
} from "../items.js";
import type { BaseStats, EquipSlot } from "../stats.js";
import {
	getItemsData,
	getMaterialsData,
	getRarityMultiplier,
	type WeaponTemplateData,
	type ArmorTemplateData,
	type ConsumableData,
	type AccessoryData,
	type MaterialData,
} from "../dataLoader.js";

// ============================================================
// Type Mappings (JSON string → TypeScript enum)
// ============================================================

const WEAPON_TYPE_MAP: Record<string, WeaponType> = {
	sword: WeaponType.Sword,
	axe: WeaponType.Axe,
	spear: WeaponType.Spear,
	bow: WeaponType.Bow,
	staff: WeaponType.Staff,
	dagger: WeaponType.Dagger,
	mace: WeaponType.Mace,
	fist: WeaponType.Fist,
};

const ARMOR_TYPE_MAP: Record<string, ArmorType> = {
	heavy: ArmorType.HeavyArmor,
	light: ArmorType.LightArmor,
	robe: ArmorType.Robe,
	shield: ArmorType.Shield,
	helmet: ArmorType.Helmet,
	hat: ArmorType.Hat,
};

const RARITY_MAP: Record<string, ItemRarity> = {
	common: ItemRarity.Common,
	uncommon: ItemRarity.Uncommon,
	rare: ItemRarity.Rare,
	epic: ItemRarity.Epic,
	legendary: ItemRarity.Legendary,
};

const CATEGORY_MAP: Record<string, ItemCategory> = {
	weapon: ItemCategory.Weapon,
	armor: ItemCategory.Armor,
	shield: ItemCategory.Shield,
	accessory: ItemCategory.Accessory,
	consumable: ItemCategory.Consumable,
	keyitem: ItemCategory.KeyItem,
	material: ItemCategory.Material,
};

// ============================================================
// Item Factory (Data-Driven)
// ============================================================

/**
 * Factory class for generating items from JSON templates.
 */
export class ItemFactoryJSON {
	/**
	 * Generate a weapon from JSON template and material.
	 * @param templateId Template ID from items.json
	 * @param materialId Material ID from materials.json
	 * @param rarityOverride Optional rarity override
	 */
	static createWeapon(
		templateId: string,
		materialId: string,
		rarityOverride?: ItemRarity
	): EquipmentDefinition {
		const itemsData = getItemsData();
		const materialsData = getMaterialsData();

		const template = itemsData.weaponTemplates.find(w => w.id === templateId);
		if (!template) {
			throw new Error(`Unknown weapon template: ${templateId}`);
		}

		const matProps = materialsData.materials[materialId];
		if (!matProps) {
			throw new Error(`Unknown material: ${materialId}`);
		}

		if (!template.compatibleMaterials.includes(materialId)) {
			throw new Error(`Material ${materialId} not compatible with ${templateId}`);
		}

		const rarity = rarityOverride ?? RARITY_MAP[matProps.rarity] ?? ItemRarity.Common;
		const rarityMult = getRarityMultiplier(matProps.rarity);

		// Generate ID
		const id = `${materialId}_${templateId}`.toLowerCase().replace(/\s+/g, "_");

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
			weaponType: WEAPON_TYPE_MAP[template.type],
			minLevel: matProps.minLevel,
		};
	}

	/**
	 * Generate armor from JSON template and material.
	 */
	static createArmor(
		templateId: string,
		materialId: string,
		rarityOverride?: ItemRarity
	): EquipmentDefinition {
		const itemsData = getItemsData();
		const materialsData = getMaterialsData();

		const template = itemsData.armorTemplates.find(a => a.id === templateId);
		if (!template) {
			throw new Error(`Unknown armor template: ${templateId}`);
		}

		const matProps = materialsData.materials[materialId];
		if (!matProps) {
			throw new Error(`Unknown material: ${materialId}`);
		}

		if (!template.compatibleMaterials.includes(materialId)) {
			throw new Error(`Material ${materialId} not compatible with ${templateId}`);
		}

		const rarity = rarityOverride ?? RARITY_MAP[matProps.rarity] ?? ItemRarity.Common;
		const rarityMult = getRarityMultiplier(matProps.rarity);

		const id = `${materialId}_${templateId}`.toLowerCase().replace(/\s+/g, "_");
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
			category: template.slot === "offhand" ? ItemCategory.Shield : ItemCategory.Armor,
			rarity,
			buyPrice: basePrice,
			sellPrice: Math.floor(basePrice / 2),
			stackLimit: 1,
			slot: template.slot as EquipSlot,
			stats,
			armorType: ARMOR_TYPE_MAP[template.type],
			minLevel: matProps.minLevel,
		};
	}

	/**
	 * Generate consumable from JSON template.
	 */
	static createConsumable(templateId: string): ConsumableDefinition {
		const itemsData = getItemsData();
		const template = itemsData.consumables.find(c => c.id === templateId);
		if (!template) {
			throw new Error(`Unknown consumable template: ${templateId}`);
		}

		return {
			id: template.id,
			name: template.name,
			description: template.description,
			category: ItemCategory.Consumable,
			rarity: RARITY_MAP[template.rarity] ?? ItemRarity.Common,
			buyPrice: template.buyPrice,
			sellPrice: Math.floor(template.buyPrice / 2),
			stackLimit: template.stackLimit,
			effect: template.effect as ItemEffect,
			usableInBattle: template.usableInBattle,
			usableInField: template.usableInField,
		};
	}

	/**
	 * Generate accessory from JSON data.
	 */
	static createAccessory(accessoryId: string): EquipmentDefinition {
		const itemsData = getItemsData();
		const accessory = itemsData.accessories.find(a => a.id === accessoryId);
		if (!accessory) {
			throw new Error(`Unknown accessory: ${accessoryId}`);
		}

		return {
			id: accessory.id,
			name: accessory.name,
			description: accessory.description,
			category: ItemCategory.Accessory,
			rarity: RARITY_MAP[accessory.rarity] ?? ItemRarity.Common,
			buyPrice: accessory.buyPrice,
			sellPrice: Math.floor(accessory.buyPrice / 2),
			stackLimit: 1,
			slot: accessory.slot as EquipSlot,
			stats: accessory.stats as Partial<BaseStats>,
		};
	}

	/**
	 * Get all material IDs.
	 */
	static getMaterialIds(): string[] {
		return Object.keys(getMaterialsData().materials);
	}

	/**
	 * Get all weapon template IDs.
	 */
	static getWeaponTemplateIds(): string[] {
		return getItemsData().weaponTemplates.map(w => w.id);
	}

	/**
	 * Get all armor template IDs.
	 */
	static getArmorTemplateIds(): string[] {
		return getItemsData().armorTemplates.map(a => a.id);
	}

	/**
	 * Get all consumable IDs.
	 */
	static getConsumableIds(): string[] {
		return getItemsData().consumables.map(c => c.id);
	}

	/**
	 * Get all accessory IDs.
	 */
	static getAccessoryIds(): string[] {
		return getItemsData().accessories.map(a => a.id);
	}

	/**
	 * Generate all weapons for a given material.
	 */
	static createAllWeaponsForMaterial(materialId: string): EquipmentDefinition[] {
		const weapons: EquipmentDefinition[] = [];
		for (const template of getItemsData().weaponTemplates) {
			if (template.compatibleMaterials.includes(materialId)) {
				weapons.push(this.createWeapon(template.id, materialId));
			}
		}
		return weapons;
	}

	/**
	 * Generate all armor for a given material.
	 */
	static createAllArmorForMaterial(materialId: string): EquipmentDefinition[] {
		const armor: EquipmentDefinition[] = [];
		for (const template of getItemsData().armorTemplates) {
			if (template.compatibleMaterials.includes(materialId)) {
				armor.push(this.createArmor(template.id, materialId));
			}
		}
		return armor;
	}

	/**
	 * Generate all consumables.
	 */
	static createAllConsumables(): ConsumableDefinition[] {
		return getItemsData().consumables.map(c => this.createConsumable(c.id));
	}

	/**
	 * Generate all accessories.
	 */
	static createAllAccessories(): EquipmentDefinition[] {
		return getItemsData().accessories.map(a => this.createAccessory(a.id));
	}

	/**
	 * Generate a complete equipment tier (all weapons + armor for a material).
	 */
	static createEquipmentTier(materialId: string): EquipmentDefinition[] {
		return [
			...this.createAllWeaponsForMaterial(materialId),
			...this.createAllArmorForMaterial(materialId),
		];
	}
}
