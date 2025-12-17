/**
 * Character Factory
 * --------------------------------------
 * Enhanced character creation with automatic equipment assignment.
 * Wraps the base createCharacter function with factory features.
 */

import {
	type Character,
	CharacterClass,
	createCharacter,
	calculateBaseStats,
	totalXPAtLevel,
} from "../stats.js";
import {
	EquipmentSetFactory,
	getStarterSetId,
	initializeEquipmentSets,
	type EquipmentSet,
	EquipmentTier,
} from "./equipmentSetFactory.js";

// ============================================================
// Character Templates
// ============================================================

/**
 * Predefined character templates for quick party creation.
 */
export interface CharacterTemplate {
	/** Default name. */
	defaultName: string;
	/** Character class. */
	class: CharacterClass;
	/** Starting level. */
	startingLevel: number;
	/** Starting skills (IDs). */
	startingSkills: string[];
	/** Description/backstory. */
	description: string;
}

/**
 * Predefined hero templates.
 */
export const CHARACTER_TEMPLATES: Record<string, CharacterTemplate> = {
	hero: {
		defaultName: "Hero",
		class: CharacterClass.Fighter,
		startingLevel: 1,
		startingSkills: ["attack"],
		description: "A brave warrior destined for greatness.",
	},
	mira: {
		defaultName: "Mira",
		class: CharacterClass.Mage,
		startingLevel: 1,
		startingSkills: ["fire", "ice"],
		description: "A talented young mage with untapped potential.",
	},
	thane: {
		defaultName: "Thane",
		class: CharacterClass.Thief,
		startingLevel: 1,
		startingSkills: ["steal", "backstab"],
		description: "A cunning rogue with quick hands.",
	},
	elena: {
		defaultName: "Elena",
		class: CharacterClass.Cleric,
		startingLevel: 1,
		startingSkills: ["heal", "protect"],
		description: "A devoted healer serving the light.",
	},
	finn: {
		defaultName: "Finn",
		class: CharacterClass.Ranger,
		startingLevel: 1,
		startingSkills: ["aim", "track"],
		description: "A skilled hunter from the northern woods.",
	},
	roland: {
		defaultName: "Roland",
		class: CharacterClass.Paladin,
		startingLevel: 1,
		startingSkills: ["smite", "shield_bash"],
		description: "A holy knight sworn to protect the innocent.",
	},
};

// ============================================================
// Character Factory
// ============================================================

/**
 * Options for character creation.
 */
export interface CharacterCreateOptions {
	/** Character ID (required). */
	id: string;
	/** Character name (required). */
	name: string;
	/** Character class (required). */
	class: CharacterClass;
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
 * Factory for creating fully-equipped characters.
 */
export class CharacterFactory {
	private static initialized = false;

	/**
	 * Initialize the factory (ensures equipment sets exist).
	 */
	static init(): void {
		if (this.initialized) return;
		initializeEquipmentSets();
		this.initialized = true;
	}

	/**
	 * Create a character with full equipment.
	 * @param options Character creation options
	 */
	static create(options: CharacterCreateOptions): Character {
		this.init();

		const {
			id,
			name,
			class: charClass,
			level = 1,
			equipmentSetId,
			applyEquipment = true,
			skills = [],
		} = options;

		// Create base character
		const character = createCharacter(id, name, charClass, level);

		// Apply skills
		character.skills = [...skills];

		// Apply equipment set
		if (applyEquipment) {
			const setId = equipmentSetId ?? getStarterSetId(charClass);
			const set = EquipmentSetFactory.getSet(setId);
			if (set) {
				character.equipment = EquipmentSetFactory.applySet(setId);
			}
		}

		return character;
	}

	/**
	 * Create a character from a template.
	 * @param templateKey Key in CHARACTER_TEMPLATES
	 * @param id Character ID
	 * @param nameOverride Optional name override
	 */
	static createFromTemplate(
		templateKey: string,
		id: string,
		nameOverride?: string
	): Character {
		const template = CHARACTER_TEMPLATES[templateKey];
		if (!template) {
			throw new Error(`Unknown character template: ${templateKey}`);
		}

		return this.create({
			id,
			name: nameOverride ?? template.defaultName,
			class: template.class,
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
		options: Omit<CharacterCreateOptions, "equipmentSetId">,
		tier: EquipmentTier
	): Character {
		// Ensure the tier's sets are generated
		EquipmentSetFactory.createAllClassSetsForTier(tier);

		const setId = `${options.class}_${tier}_set`;
		return this.create({
			...options,
			equipmentSetId: setId,
		});
	}

	/**
	 * Create a default starter party.
	 * @returns Array of 4 characters with starter equipment
	 */
	static createStarterParty(): Character[] {
		return [
			this.createFromTemplate("hero", "hero"),
			this.createFromTemplate("mira", "mira"),
			this.createFromTemplate("elena", "elena"),
			this.createFromTemplate("thane", "thane"),
		];
	}

	/**
	 * Create an enemy/NPC character (no equipment).
	 * @param id Character ID
	 * @param name Display name
	 * @param charClass Character class
	 * @param level Level
	 */
	static createNPC(
		id: string,
		name: string,
		charClass: CharacterClass,
		level: number
	): Character {
		return this.create({
			id,
			name,
			class: charClass,
			level,
			applyEquipment: false,
		});
	}

	/**
	 * Get all available character templates.
	 */
	static getTemplates(): Record<string, CharacterTemplate> {
		return { ...CHARACTER_TEMPLATES };
	}

	/**
	 * Get a specific template.
	 */
	static getTemplate(key: string): CharacterTemplate | undefined {
		return CHARACTER_TEMPLATES[key];
	}
}

/**
 * Convenience function for quick character creation.
 * @param name Character name
 * @param charClass Character class
 * @param level Starting level
 */
export function quickCreateCharacter(
	name: string,
	charClass: CharacterClass,
	level = 1
): Character {
	const id = name.toLowerCase().replace(/\s+/g, "_");
	return CharacterFactory.create({ id, name, class: charClass, level });
}
