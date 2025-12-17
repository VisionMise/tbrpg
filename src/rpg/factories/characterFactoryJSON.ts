/**
 * Character Factory (JSON-based)
 * --------------------------------------
 * Creates characters using JSON data files.
 */

import {
	type Character,
	type EquipmentSlots,
	createEmptyEquipment,
} from "../stats.js";
import {
	EquipmentSetFactoryJSON,
	getStarterSetIdJSON,
	initializeEquipmentSetsJSON,
} from "./equipmentSetFactoryJSON.js";
import {
	getCharactersData,
	getClassData,
	getCharacterTemplateData,
	getStarterPartyIds,
	getXPConfig,
} from "../dataLoader.js";

// ============================================================
// Character Factory (JSON-based)
// ============================================================

/**
 * Options for character creation.
 */
export interface CharacterCreateOptionsJSON {
	/** Character ID (required). */
	id: string;
	/** Character name (required). */
	name: string;
	/** Character class ID (required). */
	classId: string;
	/** Starting level (default: 1). */
	level?: number;
	/** Equipment set ID to apply (default: starter set for class). */
	equipmentSetId?: string;
	/** Whether to apply equipment (default: true). */
	applyEquipment?: boolean;
	/** Starting skills (default: from template or empty). */
	skills?: string[];
}

/**
 * Calculate XP needed for a specific level using JSON config.
 */
function xpForLevelJSON(level: number): number {
	if (level <= 1) return 0;
	const config = getXPConfig();
	return Math.floor(config.base * Math.pow(level - 1, config.exponent));
}

/**
 * Calculate total XP earned at a level.
 */
function totalXPAtLevelJSON(level: number): number {
	let total = 0;
	for (let i = 2; i <= level; i++) {
		total += xpForLevelJSON(i);
	}
	return total;
}

/**
 * Calculate base stats for a class at a given level using JSON data.
 */
function calculateBaseStatsJSON(classId: string, level: number): Record<string, number> {
	const classData = getClassData(classId);
	if (!classData) {
		throw new Error(`Unknown class: ${classId}`);
	}

	const base = classData.baseStats;
	const growth = classData.growth;
	const lvlMod = level - 1;

	return {
		hp: Math.floor(base.hp + growth.hp * lvlMod),
		mp: Math.floor(base.mp + growth.mp * lvlMod),
		str: Math.floor(base.str + growth.str * lvlMod),
		def: Math.floor(base.def + growth.def * lvlMod),
		int: Math.floor(base.int + growth.int * lvlMod),
		mnd: Math.floor(base.mnd + growth.mnd * lvlMod),
		agi: Math.floor(base.agi + growth.agi * lvlMod),
		lck: Math.floor(base.lck + growth.lck * lvlMod),
	};
}

/**
 * Create a new character using JSON data.
 */
function createCharacterJSON(
	id: string,
	name: string,
	classId: string,
	level = 1
): Character {
	const stats = calculateBaseStatsJSON(classId, level);
	return {
		id,
		name,
		class: classId as any, // Will be cast to CharacterClass enum
		level,
		xp: totalXPAtLevelJSON(level),
		currentHP: stats.hp,
		currentMP: stats.mp,
		equipment: createEmptyEquipment(),
		skills: [],
	};
}

/**
 * Factory for creating fully-equipped characters using JSON data.
 */
export class CharacterFactoryJSON {
	private static initialized = false;

	/**
	 * Initialize the factory (ensures equipment sets exist).
	 */
	static init(): void {
		if (this.initialized) return;
		initializeEquipmentSetsJSON();
		this.initialized = true;
	}

	/**
	 * Create a character with full equipment.
	 * @param options Character creation options
	 */
	static create(options: CharacterCreateOptionsJSON): Character {
		this.init();

		const {
			id,
			name,
			classId,
			level = 1,
			equipmentSetId,
			applyEquipment = true,
			skills = [],
		} = options;

		// Create base character
		const character = createCharacterJSON(id, name, classId, level);

		// Apply skills
		character.skills = [...skills];

		// Apply equipment set
		if (applyEquipment) {
			const setId = equipmentSetId ?? getStarterSetIdJSON(classId);
			const set = EquipmentSetFactoryJSON.getSet(setId);
			if (set) {
				character.equipment = EquipmentSetFactoryJSON.applySet(setId);
			}
		}

		return character;
	}

	/**
	 * Create a character from a JSON template.
	 * @param templateKey Key in characters.json templates
	 * @param id Character ID
	 * @param nameOverride Optional name override
	 */
	static createFromTemplate(
		templateKey: string,
		id: string,
		nameOverride?: string
	): Character {
		const template = getCharacterTemplateData(templateKey);
		if (!template) {
			throw new Error(`Unknown character template: ${templateKey}`);
		}

		return this.create({
			id,
			name: nameOverride ?? template.defaultName,
			classId: template.class,
			level: template.startingLevel,
			skills: template.startingSkills,
		});
	}

	/**
	 * Create a character with a specific equipment tier.
	 * @param options Base options
	 * @param tier Equipment tier to use
	 */
	static createWithTier(
		options: Omit<CharacterCreateOptionsJSON, "equipmentSetId">,
		tier: string
	): Character {
		// Ensure the tier's sets are generated
		EquipmentSetFactoryJSON.createAllClassSetsForTier(tier);

		const setId = `${options.classId}_${tier}_set`;
		return this.create({
			...options,
			equipmentSetId: setId,
		});
	}

	/**
	 * Create a default starter party from JSON config.
	 * @returns Array of characters with starter equipment
	 */
	static createStarterParty(): Character[] {
		const partyIds = getStarterPartyIds();
		return partyIds.map(templateId =>
			this.createFromTemplate(templateId, templateId)
		);
	}

	/**
	 * Create an enemy/NPC character (no equipment).
	 * @param id Character ID
	 * @param name Display name
	 * @param classId Character class ID
	 * @param level Level
	 */
	static createNPC(
		id: string,
		name: string,
		classId: string,
		level: number
	): Character {
		return this.create({
			id,
			name,
			classId,
			level,
			applyEquipment: false,
		});
	}

	/**
	 * Get all available character templates.
	 */
	static getTemplateIds(): string[] {
		return Object.keys(getCharactersData().templates);
	}

	/**
	 * Get all available class IDs.
	 */
	static getClassIds(): string[] {
		return Object.keys(getCharactersData().classes);
	}
}

/**
 * Convenience function for quick character creation.
 * @param name Character name
 * @param classId Character class ID
 * @param level Starting level
 */
export function quickCreateCharacterJSON(
	name: string,
	classId: string,
	level = 1
): Character {
	const id = name.toLowerCase().replace(/\s+/g, "_");
	return CharacterFactoryJSON.create({ id, name, classId, level });
}
