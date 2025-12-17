/**
 * Factory Module Index
 * --------------------------------------
 * Re-exports all factory classes and utilities.
 * Includes both legacy (hardcoded) and JSON-based factories.
 */

// Legacy Item Factory (hardcoded templates)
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

// Legacy Equipment Set Factory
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

// Legacy Character Factory
export {
	CHARACTER_TEMPLATES,
	type CharacterTemplate,
	type CharacterCreateOptions,
	CharacterFactory,
	quickCreateCharacter,
} from "./characterFactory.js";

// ============================================================
// JSON-based Factories (data-driven)
// ============================================================

// JSON Item Factory
export { ItemFactoryJSON } from "./itemFactoryJSON.js";

// JSON Equipment Set Factory
export {
	type EquipmentSetJSON,
	type SetBonusJSON,
	EQUIPMENT_SETS_JSON,
	EquipmentSetFactoryJSON,
	initializeEquipmentSetsJSON,
	getStarterSetIdJSON,
} from "./equipmentSetFactoryJSON.js";

// JSON Character Factory
export {
	type CharacterCreateOptionsJSON,
	CharacterFactoryJSON,
	quickCreateCharacterJSON,
} from "./characterFactoryJSON.js";
