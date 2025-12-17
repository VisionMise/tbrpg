/**
 * Factory Module Index
 * --------------------------------------
 * Re-exports all factory classes and utilities.
 */

// Item Factory
export {
	Material,
	MATERIAL_PROPERTIES,
	type MaterialProperties,
	WEAPON_TEMPLATES,
	ARMOR_TEMPLATES,
	CONSUMABLE_TEMPLATES,
	type WeaponTemplate,
	type ArmorTemplate,
	type ConsumableTemplate,
	ItemFactory,
	generateFactoryItems,
} from "./itemFactory.js";

// Equipment Set Factory
export {
	EquipmentTier,
	TIER_MATERIALS,
	CLASS_EQUIPMENT_CONFIG,
	type ClassEquipmentConfig,
	type EquipmentSet,
	type SetBonus,
	EQUIPMENT_SETS,
	EquipmentSetFactory,
	initializeEquipmentSets,
	getStarterSetId,
} from "./equipmentSetFactory.js";

// Character Factory
export {
	CHARACTER_TEMPLATES,
	type CharacterTemplate,
	type CharacterCreateOptions,
	CharacterFactory,
	quickCreateCharacter,
} from "./characterFactory.js";
