/**
 * Skill System
 * --------------------------------------
 * Defines skills and abilities that characters can use in battle.
 * Skills have MP costs, damage formulas, targeting rules, and effects.
 */

import type { BaseStats, Character } from "./stats.js";
import { learnSkill, getClassId } from "./stats.js";

// ============================================================
// Skill Types & Enums
// ============================================================

/**
 * Skill categories.
 */
export enum SkillType {
	/** Physical attack skill - uses STR, blocked by DEF. */
	Physical = "physical",
	/** Magical attack skill - uses INT, blocked by MND. */
	Magic = "magic",
	/** Healing skill - restores HP/MP or removes debuffs. */
	Healing = "healing",
	/** Support skill - buffs allies. */
	Support = "support",
	/** Debuff skill - weakens enemies. */
	Debuff = "debuff",
}

/**
 * Skill targeting options.
 */
export enum SkillTarget {
	/** Single enemy. */
	SingleEnemy = "single_enemy",
	/** All enemies. */
	AllEnemies = "all_enemies",
	/** Self only. */
	Self = "self",
	/** Single ally. */
	SingleAlly = "single_ally",
	/** All allies. */
	AllAllies = "all_allies",
	/** Single target (ally or enemy). */
	SingleAny = "single_any",
}

/**
 * Element types for skills.
 */
export enum Element {
	None = "none",
	Fire = "fire",
	Ice = "ice",
	Lightning = "lightning",
	Earth = "earth",
	Wind = "wind",
	Water = "water",
	Light = "light",
	Dark = "dark",
}

/**
 * Status effects that skills can apply.
 */
export enum StatusEffect {
	None = "none",
	Poison = "poison",       // Damage over time
	Burn = "burn",           // Fire damage over time
	Freeze = "freeze",       // Skip turn chance
	Paralyze = "paralyze",   // Skip turn chance
	Sleep = "sleep",         // Skip turn until hit
	Blind = "blind",         // Reduced accuracy
	Silence = "silence",     // Cannot use magic
	Slow = "slow",           // Reduced AGI
	Haste = "haste",         // Increased AGI
	Protect = "protect",     // Increased DEF
	Shell = "shell",         // Increased MND
	Regen = "regen",         // HP recovery over time
	Berserk = "berserk",     // Auto-attack with increased STR
}

// ============================================================
// Skill Definition
// ============================================================

/**
 * Skill definition with all properties.
 */
export interface SkillDefinition {
	/** Unique skill ID. */
	id: string;
	/** Display name. */
	name: string;
	/** Description. */
	description: string;
	/** Skill type/category. */
	type: SkillType;
	/** Element type. */
	element: Element;
	/** MP cost to use. */
	mpCost: number;
	/** Base power (multiplied by stats). */
	power: number;
	/** Accuracy percentage (100 = always hit). */
	accuracy: number;
	/** Targeting type. */
	target: SkillTarget;
	/** Status effect to apply (optional). */
	statusEffect?: StatusEffect;
	/** Chance to apply status (0-100). */
	statusChance?: number;
	/** Status duration in turns. */
	statusDuration?: number;
	/** Animation/visual effect ID (optional). */
	animation?: string;
	/** Required level to learn (0 = always known). */
	learnLevel: number;
	/** Classes that can learn this skill (empty = all). */
	learnableBy: string[];
}

// ============================================================
// Skill Registry
// ============================================================

/**
 * Global registry of all skills.
 */
export const SKILLS: Record<string, SkillDefinition> = {};

/**
 * Register a skill in the global registry.
 */
export function registerSkill(skill: SkillDefinition): void {
	SKILLS[skill.id] = skill;
}

/**
 * Get a skill by ID.
 */
export function getSkill(id: string): SkillDefinition | undefined {
	return SKILLS[id];
}

/**
 * Get all skills learnable by a class at or below a certain level.
 */
export function getSkillsForClass(classId: string, maxLevel: number): SkillDefinition[] {
	return Object.values(SKILLS).filter(skill => {
		const canLearn = skill.learnableBy.length === 0 || skill.learnableBy.includes(classId);
		return canLearn && skill.learnLevel <= maxLevel;
	});
}

/**
 * Get skill IDs learnable by a class at a specific level (not before).
 */
export function getSkillsAtLevel(classId: string, level: number): SkillDefinition[] {
	return Object.values(SKILLS).filter(skill => {
		const canLearn = skill.learnableBy.length === 0 || skill.learnableBy.includes(classId);
		return canLearn && skill.learnLevel === level;
	});
}

/**
 * Learn all skills available to a character at their current level.
 * @returns Array of newly learned skill names
 */
export function learnSkillsForLevel(character: Character): string[] {
	const classId = getClassId(character);
	const availableSkills = getSkillsForClass(classId, character.level);
	const learned: string[] = [];

	for (const skill of availableSkills) {
		if (learnSkill(character, skill.id)) {
			learned.push(skill.name);
		}
	}

	return learned;
}

/**
 * Initialize a character's starting skills.
 * Call this when creating a new character.
 */
export function initializeCharacterSkills(character: Character): void {
	learnSkillsForLevel(character);
}

// ============================================================
// Damage Calculation
// ============================================================

/**
 * Calculate skill damage.
 * @param skill The skill being used
 * @param user The character using the skill
 * @param target The target's stats
 * @returns Calculated damage (before variance)
 */
export function calculateSkillDamage(
	skill: SkillDefinition,
	user: { stats: BaseStats },
	target: { stats: BaseStats }
): number {
	let damage = 0;

	switch (skill.type) {
		case SkillType.Physical:
			// Physical: (STR * power / 10) - (DEF / 2)
			damage = (user.stats.str * skill.power / 10) - (target.stats.def / 2);
			break;

		case SkillType.Magic:
			// Magic: (INT * power / 10) - (MND / 2)
			damage = (user.stats.int * skill.power / 10) - (target.stats.mnd / 2);
			break;

		case SkillType.Healing:
			// Healing: (MND * power / 8) - no defense
			damage = -(user.stats.mnd * skill.power / 8); // Negative = healing
			break;

		case SkillType.Support:
		case SkillType.Debuff:
			// Support/Debuff don't deal direct damage
			damage = 0;
			break;
	}

	// Apply variance (±10%)
	const variance = 0.9 + Math.random() * 0.2;
	damage = Math.floor(damage * variance);

	// Minimum damage of 1 for offensive skills
	if (skill.type === SkillType.Physical || skill.type === SkillType.Magic) {
		damage = Math.max(1, damage);
	}

	return damage;
}

/**
 * Check if a skill hits based on accuracy.
 * @param skill The skill being used
 * @param user The character using the skill
 * @param target The target (for evasion)
 * @returns True if the skill hits
 */
export function checkSkillAccuracy(
	skill: SkillDefinition,
	user: { stats: BaseStats },
	target: { stats: BaseStats }
): boolean {
	// Base hit chance from skill
	let hitChance = skill.accuracy;

	// Modify by user's LCK vs target's AGI
	hitChance += (user.stats.lck - target.stats.agi) / 2;

	// Clamp to 5-99% range
	hitChance = Math.max(5, Math.min(99, hitChance));

	return Math.random() * 100 < hitChance;
}

/**
 * Check if a status effect is applied.
 */
export function checkStatusApplication(skill: SkillDefinition): boolean {
	if (!skill.statusEffect || skill.statusEffect === StatusEffect.None) {
		return false;
	}
	const chance = skill.statusChance ?? 0;
	return Math.random() * 100 < chance;
}

// ============================================================
// Default Skills (registered on load)
// ============================================================

/**
 * Initialize default skills.
 * Called when module loads.
 */
function initializeDefaultSkills(): void {
	// Basic attack (everyone has this)
	registerSkill({
		id: "attack",
		name: "Attack",
		description: "A basic physical attack.",
		type: SkillType.Physical,
		element: Element.None,
		mpCost: 0,
		power: 10,
		accuracy: 95,
		target: SkillTarget.SingleEnemy,
		learnLevel: 0,
		learnableBy: [],
	});

	// Defend (everyone has this)
	registerSkill({
		id: "defend",
		name: "Defend",
		description: "Guard against attacks, reducing damage taken.",
		type: SkillType.Support,
		element: Element.None,
		mpCost: 0,
		power: 0,
		accuracy: 100,
		target: SkillTarget.Self,
		learnLevel: 0,
		learnableBy: [],
	});

	// Fighter skills
	registerSkill({
		id: "power_strike",
		name: "Power Strike",
		description: "A powerful blow that deals heavy damage.",
		type: SkillType.Physical,
		element: Element.None,
		mpCost: 5,
		power: 18,
		accuracy: 90,
		target: SkillTarget.SingleEnemy,
		learnLevel: 3,
		learnableBy: ["fighter", "paladin"],
	});

	registerSkill({
		id: "whirlwind",
		name: "Whirlwind",
		description: "Spin attack hitting all enemies.",
		type: SkillType.Physical,
		element: Element.Wind,
		mpCost: 12,
		power: 12,
		accuracy: 85,
		target: SkillTarget.AllEnemies,
		learnLevel: 8,
		learnableBy: ["fighter"],
	});

	// Mage skills
	registerSkill({
		id: "fire",
		name: "Fire",
		description: "Basic fire magic.",
		type: SkillType.Magic,
		element: Element.Fire,
		mpCost: 4,
		power: 14,
		accuracy: 100,
		target: SkillTarget.SingleEnemy,
		statusEffect: StatusEffect.Burn,
		statusChance: 15,
		statusDuration: 3,
		learnLevel: 1,
		learnableBy: ["mage"],
	});

	registerSkill({
		id: "blizzard",
		name: "Blizzard",
		description: "Ice magic that may freeze.",
		type: SkillType.Magic,
		element: Element.Ice,
		mpCost: 6,
		power: 16,
		accuracy: 100,
		target: SkillTarget.SingleEnemy,
		statusEffect: StatusEffect.Freeze,
		statusChance: 20,
		statusDuration: 2,
		learnLevel: 4,
		learnableBy: ["mage"],
	});

	registerSkill({
		id: "thunder",
		name: "Thunder",
		description: "Lightning magic that may paralyze.",
		type: SkillType.Magic,
		element: Element.Lightning,
		mpCost: 8,
		power: 18,
		accuracy: 100,
		target: SkillTarget.SingleEnemy,
		statusEffect: StatusEffect.Paralyze,
		statusChance: 25,
		statusDuration: 2,
		learnLevel: 7,
		learnableBy: ["mage"],
	});

	registerSkill({
		id: "firaga",
		name: "Firaga",
		description: "Powerful fire magic hitting all enemies.",
		type: SkillType.Magic,
		element: Element.Fire,
		mpCost: 20,
		power: 22,
		accuracy: 100,
		target: SkillTarget.AllEnemies,
		statusEffect: StatusEffect.Burn,
		statusChance: 30,
		statusDuration: 3,
		learnLevel: 15,
		learnableBy: ["mage"],
	});

	// Thief skills
	registerSkill({
		id: "steal",
		name: "Steal",
		description: "Attempt to steal an item from the enemy.",
		type: SkillType.Physical,
		element: Element.None,
		mpCost: 0,
		power: 0,
		accuracy: 60,
		target: SkillTarget.SingleEnemy,
		learnLevel: 1,
		learnableBy: ["thief"],
	});

	registerSkill({
		id: "backstab",
		name: "Backstab",
		description: "A sneaky attack with high critical chance.",
		type: SkillType.Physical,
		element: Element.None,
		mpCost: 6,
		power: 20,
		accuracy: 85,
		target: SkillTarget.SingleEnemy,
		learnLevel: 5,
		learnableBy: ["thief"],
	});

	registerSkill({
		id: "smoke_bomb",
		name: "Smoke Bomb",
		description: "Blind all enemies with smoke.",
		type: SkillType.Debuff,
		element: Element.None,
		mpCost: 10,
		power: 0,
		accuracy: 80,
		target: SkillTarget.AllEnemies,
		statusEffect: StatusEffect.Blind,
		statusChance: 70,
		statusDuration: 3,
		learnLevel: 10,
		learnableBy: ["thief"],
	});

	// Cleric skills
	registerSkill({
		id: "cure",
		name: "Cure",
		description: "Restore HP to one ally.",
		type: SkillType.Healing,
		element: Element.Light,
		mpCost: 4,
		power: 15,
		accuracy: 100,
		target: SkillTarget.SingleAlly,
		learnLevel: 1,
		learnableBy: ["cleric", "paladin"],
	});

	registerSkill({
		id: "cura",
		name: "Cura",
		description: "Restore moderate HP to one ally.",
		type: SkillType.Healing,
		element: Element.Light,
		mpCost: 10,
		power: 30,
		accuracy: 100,
		target: SkillTarget.SingleAlly,
		learnLevel: 8,
		learnableBy: ["cleric"],
	});

	registerSkill({
		id: "curaga",
		name: "Curaga",
		description: "Restore HP to all allies.",
		type: SkillType.Healing,
		element: Element.Light,
		mpCost: 25,
		power: 25,
		accuracy: 100,
		target: SkillTarget.AllAllies,
		learnLevel: 18,
		learnableBy: ["cleric"],
	});

	registerSkill({
		id: "protect",
		name: "Protect",
		description: "Increase an ally's defense.",
		type: SkillType.Support,
		element: Element.None,
		mpCost: 6,
		power: 0,
		accuracy: 100,
		target: SkillTarget.SingleAlly,
		statusEffect: StatusEffect.Protect,
		statusChance: 100,
		statusDuration: 5,
		learnLevel: 4,
		learnableBy: ["cleric", "paladin"],
	});

	registerSkill({
		id: "shell",
		name: "Shell",
		description: "Increase an ally's magic defense.",
		type: SkillType.Support,
		element: Element.None,
		mpCost: 6,
		power: 0,
		accuracy: 100,
		target: SkillTarget.SingleAlly,
		statusEffect: StatusEffect.Shell,
		statusChance: 100,
		statusDuration: 5,
		learnLevel: 6,
		learnableBy: ["cleric"],
	});

	registerSkill({
		id: "esuna",
		name: "Esuna",
		description: "Remove status ailments from an ally.",
		type: SkillType.Healing,
		element: Element.Light,
		mpCost: 8,
		power: 0,
		accuracy: 100,
		target: SkillTarget.SingleAlly,
		learnLevel: 10,
		learnableBy: ["cleric"],
	});

	registerSkill({
		id: "holy",
		name: "Holy",
		description: "Powerful light magic.",
		type: SkillType.Magic,
		element: Element.Light,
		mpCost: 30,
		power: 35,
		accuracy: 100,
		target: SkillTarget.SingleEnemy,
		learnLevel: 25,
		learnableBy: ["cleric"],
	});

	// Ranger skills
	registerSkill({
		id: "aimed_shot",
		name: "Aimed Shot",
		description: "A precise shot that never misses.",
		type: SkillType.Physical,
		element: Element.None,
		mpCost: 4,
		power: 14,
		accuracy: 100,
		target: SkillTarget.SingleEnemy,
		learnLevel: 2,
		learnableBy: ["ranger"],
	});

	registerSkill({
		id: "rain_of_arrows",
		name: "Rain of Arrows",
		description: "Fire arrows at all enemies.",
		type: SkillType.Physical,
		element: Element.None,
		mpCost: 15,
		power: 10,
		accuracy: 85,
		target: SkillTarget.AllEnemies,
		learnLevel: 12,
		learnableBy: ["ranger"],
	});

	registerSkill({
		id: "poison_arrow",
		name: "Poison Arrow",
		description: "An arrow tipped with venom.",
		type: SkillType.Physical,
		element: Element.None,
		mpCost: 8,
		power: 12,
		accuracy: 90,
		target: SkillTarget.SingleEnemy,
		statusEffect: StatusEffect.Poison,
		statusChance: 60,
		statusDuration: 4,
		learnLevel: 6,
		learnableBy: ["ranger", "thief"],
	});

	// Paladin skills
	registerSkill({
		id: "smite",
		name: "Smite",
		description: "A holy strike that deals bonus damage to undead.",
		type: SkillType.Physical,
		element: Element.Light,
		mpCost: 8,
		power: 16,
		accuracy: 95,
		target: SkillTarget.SingleEnemy,
		learnLevel: 5,
		learnableBy: ["paladin"],
	});

	registerSkill({
		id: "divine_shield",
		name: "Divine Shield",
		description: "Grant Protect and Shell to self.",
		type: SkillType.Support,
		element: Element.Light,
		mpCost: 15,
		power: 0,
		accuracy: 100,
		target: SkillTarget.Self,
		statusEffect: StatusEffect.Protect,
		statusChance: 100,
		statusDuration: 5,
		learnLevel: 12,
		learnableBy: ["paladin"],
	});

	console.log("[Skills] Default skills initialized");
}

// Initialize on module load
initializeDefaultSkills();
