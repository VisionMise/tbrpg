/**
 * Character Stats System
 * --------------------------------------
 * Defines character attributes, stat calculations, and level progression.
 * Follows traditional RPG conventions (Final Fantasy style).
 */

/**
 * Base attributes that grow with level.
 * These are "raw" stats before equipment bonuses.
 */
export interface BaseStats {
	/** Hit Points - health pool. */
	hp: number;
	/** Magic Points - spell/skill resource. */
	mp: number;
	/** Strength - physical attack power. */
	str: number;
	/** Defense - physical damage reduction. */
	def: number;
	/** Intelligence - magic attack power. */
	int: number;
	/** Mind - magic damage reduction. */
	mnd: number;
	/** Agility - turn order and evasion. */
	agi: number;
	/** Luck - critical chance and rare drops. */
	lck: number;
}

/**
 * Computed stats derived from base stats + equipment + buffs.
 * Used during combat calculations.
 */
export interface DerivedStats extends BaseStats {
	/** Maximum HP (base HP may be modified). */
	maxHP: number;
	/** Maximum MP. */
	maxMP: number;
	/** Physical attack power (STR + weapon). */
	attack: number;
	/** Physical defense (DEF + armor). */
	defense: number;
	/** Magical attack power (INT + weapon). */
	magicAttack: number;
	/** Magical defense (MND + armor). */
	magicDefense: number;
	/** Critical hit chance (0-100). */
	critChance: number;
	/** Evasion chance (0-100). */
	evasion: number;
}

/**
 * Character class types - determines stat growth.
 */
export enum CharacterClass {
	Fighter = "fighter",     // High STR/DEF, low INT
	Mage = "mage",           // High INT/MND, low STR
	Thief = "thief",         // High AGI/LCK, balanced others
	Cleric = "cleric",       // High MND, balanced INT/DEF
	Ranger = "ranger",       // Balanced STR/AGI
	Paladin = "paladin",     // High DEF/MND, moderate STR
}

/**
 * Base stats at level 1 for each class.
 */
export const CLASS_BASE_STATS: Record<CharacterClass, BaseStats> = {
	[CharacterClass.Fighter]: { hp: 50, mp: 10, str: 12, def: 10, int: 4, mnd: 6, agi: 6, lck: 5 },
	[CharacterClass.Mage]: { hp: 30, mp: 40, str: 4, def: 5, int: 14, mnd: 10, agi: 6, lck: 6 },
	[CharacterClass.Thief]: { hp: 35, mp: 15, str: 8, def: 6, int: 6, mnd: 6, agi: 14, lck: 12 },
	[CharacterClass.Cleric]: { hp: 40, mp: 30, str: 6, def: 8, int: 8, mnd: 12, agi: 5, lck: 6 },
	[CharacterClass.Ranger]: { hp: 40, mp: 20, str: 10, def: 7, int: 6, mnd: 7, agi: 10, lck: 8 },
	[CharacterClass.Paladin]: { hp: 45, mp: 20, str: 9, def: 12, int: 5, mnd: 10, agi: 4, lck: 5 },
};

/**
 * Stat growth multipliers per level for each class.
 * Applied as: stat = base + floor(growth * (level - 1))
 */
export const CLASS_GROWTH: Record<CharacterClass, BaseStats> = {
	[CharacterClass.Fighter]: { hp: 12, mp: 2, str: 3, def: 2.5, int: 0.5, mnd: 1, agi: 1.5, lck: 1 },
	[CharacterClass.Mage]: { hp: 6, mp: 8, str: 0.5, def: 0.5, int: 3.5, mnd: 2, agi: 1, lck: 1.5 },
	[CharacterClass.Thief]: { hp: 8, mp: 3, str: 2, def: 1, int: 1, mnd: 1, agi: 3, lck: 3 },
	[CharacterClass.Cleric]: { hp: 9, mp: 6, str: 1, def: 1.5, int: 1.5, mnd: 3, agi: 1, lck: 1.5 },
	[CharacterClass.Ranger]: { hp: 9, mp: 4, str: 2.5, def: 1.5, int: 1, mnd: 1.5, agi: 2.5, lck: 2 },
	[CharacterClass.Paladin]: { hp: 10, mp: 4, str: 2, def: 3, int: 0.5, mnd: 2.5, agi: 0.5, lck: 1 },
};

/**
 * XP required to reach a given level.
 * Uses a standard quadratic formula: XP = base * level^exponent
 */
const XP_BASE = 100;
const XP_EXPONENT = 1.5;

/**
 * Calculate XP needed for a specific level.
 */
export function xpForLevel(level: number): number {
	if (level <= 1) return 0;
	return Math.floor(XP_BASE * Math.pow(level - 1, XP_EXPONENT));
}

/**
 * Calculate XP needed for the next level.
 */
export function xpToNextLevel(currentLevel: number): number {
	return xpForLevel(currentLevel + 1);
}

/**
 * Calculate total XP earned at a level.
 */
export function totalXPAtLevel(level: number): number {
	let total = 0;
	for (let i = 2; i <= level; i++) {
		total += xpForLevel(i);
	}
	return total;
}

/**
 * Calculate base stats for a class at a given level.
 */
export function calculateBaseStats(charClass: CharacterClass, level: number): BaseStats {
	const base = CLASS_BASE_STATS[charClass];
	const growth = CLASS_GROWTH[charClass];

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
 * Calculate derived stats from base stats and bonuses.
 * @param base Base stats (from level/class).
 * @param bonuses Stat bonuses (from equipment, buffs).
 */
export function calculateDerivedStats(
	base: BaseStats,
	bonuses: Partial<BaseStats> = {}
): DerivedStats {
	const b = (stat: keyof BaseStats) => bonuses[stat] ?? 0;

	const hp = base.hp + b("hp");
	const mp = base.mp + b("mp");
	const str = base.str + b("str");
	const def = base.def + b("def");
	const int = base.int + b("int");
	const mnd = base.mnd + b("mnd");
	const agi = base.agi + b("agi");
	const lck = base.lck + b("lck");

	return {
		hp,
		mp,
		str,
		def,
		int,
		mnd,
		agi,
		lck,
		maxHP: hp,
		maxMP: mp,
		attack: str * 2 + Math.floor(str / 4),
		defense: def * 2 + Math.floor(def / 4),
		magicAttack: int * 2 + Math.floor(int / 4),
		magicDefense: mnd * 2 + Math.floor(mnd / 4),
		critChance: Math.min(50, Math.floor(lck / 2) + 5),
		evasion: Math.min(50, Math.floor(agi / 3) + 5),
	};
}

/**
 * Character data structure for party members.
 */
export interface Character {
	/** Unique identifier. */
	id: string;
	/** Display name. */
	name: string;
	/** Character class. */
	class: CharacterClass;
	/** Current level (1-99). */
	level: number;
	/** Current experience points. */
	xp: number;
	/** Current HP (can be less than max). */
	currentHP: number;
	/** Current MP. */
	currentMP: number;
	/** Equipped item IDs by slot. */
	equipment: EquipmentSlots;
	/** Learned skill IDs. */
	skills: string[];
}

/**
 * Equipment slot definitions.
 */
export enum EquipSlot {
	Weapon = "weapon",
	OffHand = "offhand",
	Head = "head",
	Body = "body",
	Accessory1 = "accessory1",
	Accessory2 = "accessory2",
}

/**
 * Equipment slots mapped to item IDs (null if empty).
 */
export type EquipmentSlots = Record<EquipSlot, string | null>;

/**
 * Create empty equipment slots.
 */
export function createEmptyEquipment(): EquipmentSlots {
	return {
		[EquipSlot.Weapon]: null,
		[EquipSlot.OffHand]: null,
		[EquipSlot.Head]: null,
		[EquipSlot.Body]: null,
		[EquipSlot.Accessory1]: null,
		[EquipSlot.Accessory2]: null,
	};
}

/**
 * Create a new character with default stats.
 */
export function createCharacter(
	id: string,
	name: string,
	charClass: CharacterClass,
	level = 1
): Character {
	const stats = calculateBaseStats(charClass, level);
	return {
		id,
		name,
		class: charClass,
		level,
		xp: totalXPAtLevel(level),
		currentHP: stats.hp,
		currentMP: stats.mp,
		equipment: createEmptyEquipment(),
		skills: [],
	};
}

/**
 * Check if character can level up.
 */
export function canLevelUp(character: Character): boolean {
	return character.xp >= xpToNextLevel(character.level) && character.level < 99;
}

/**
 * Level up a character and return new stats gained.
 * Also learns any new skills available at the new level.
 */
export function levelUp(character: Character): BaseStats | null {
	if (!canLevelUp(character)) return null;

	const oldStats = calculateBaseStats(character.class, character.level);
	character.level++;
	const newStats = calculateBaseStats(character.class, character.level);

	// Calculate stat gains
	const gains: BaseStats = {
		hp: newStats.hp - oldStats.hp,
		mp: newStats.mp - oldStats.mp,
		str: newStats.str - oldStats.str,
		def: newStats.def - oldStats.def,
		int: newStats.int - oldStats.int,
		mnd: newStats.mnd - oldStats.mnd,
		agi: newStats.agi - oldStats.agi,
		lck: newStats.lck - oldStats.lck,
	};

	// Update current HP/MP
	character.currentHP += gains.hp;
	character.currentMP += gains.mp;

	// Learn new skills at this level (deferred to avoid circular import)
	// Skills are learned via learnSkillsForLevel() called separately

	return gains;
}

/**
 * Add XP to a character and return number of level-ups.
 */
export function addXP(character: Character, amount: number): number {
	character.xp += amount;
	let levelUps = 0;
	while (canLevelUp(character)) {
		levelUp(character);
		levelUps++;
	}
	return levelUps;
}

/**
 * Fully heal a character.
 */
export function fullHeal(character: Character): void {
	const stats = calculateBaseStats(character.class, character.level);
	character.currentHP = stats.hp;
	character.currentMP = stats.mp;
}

/**
 * Learn a skill for a character.
 * @returns true if skill was learned, false if already known
 */
export function learnSkill(character: Character, skillId: string): boolean {
	if (character.skills.includes(skillId)) {
		return false;
	}
	character.skills.push(skillId);
	return true;
}

/**
 * Check if character knows a skill.
 */
export function knowsSkill(character: Character, skillId: string): boolean {
	return character.skills.includes(skillId);
}

/**
 * Get class ID as string for skill lookup.
 */
export function getClassId(character: Character): string {
	return character.class;
}
