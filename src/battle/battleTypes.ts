/**
 * Battle Types
 * --------------------------------------
 * Core data structures for the turn-based combat system.
 * Defines entities, stats, skills, and battle state.
 */

/**
 * Base stats for any combatant (player or enemy).
 */
export interface CombatStats {
	/** Maximum Hit Points. */
	maxHP: number;
	/** Current Hit Points (0 = defeated). */
	hp: number;
	/** Maximum Magic Points. */
	maxMP: number;
	/** Current Magic Points. */
	mp: number;
	/** Attack power - affects physical damage dealt. */
	atk: number;
	/** Defense - reduces physical damage taken. */
	def: number;
	/** Magic Attack - affects magical damage dealt. */
	matk: number;
	/** Magic Defense - reduces magical damage taken. */
	mdef: number;
	/** Agility - determines turn order and dodge chance. */
	agi: number;
	/** Luck - affects critical hits and item drops. */
	luk: number;
}

/**
 * Entity in combat (player party member or enemy).
 */
export interface CombatEntity {
	/** Unique ID within the battle. */
	id: string;
	/** Display name. */
	name: string;
	/** Current stats. */
	stats: CombatStats;
	/** Whether this is a player-controlled entity. */
	isPlayer: boolean;
	/** List of skill IDs this entity can use. */
	skills: string[];
	/** Whether entity is defending (halves damage this turn). */
	isDefending: boolean;
	/** Status effects currently applied. */
	statusEffects: StatusEffect[];
	/** Level (for XP/scaling purposes). */
	level: number;
}

/**
 * Status effect applied to a combatant.
 */
export interface StatusEffect {
	/** Effect type identifier. */
	type: StatusEffectType;
	/** Remaining turns. */
	turnsRemaining: number;
	/** Effect strength (e.g., poison damage per turn). */
	strength?: number;
}

/**
 * Available status effect types.
 */
export enum StatusEffectType {
	Poison = "poison",       // Damage over time
	Regen = "regen",         // Heal over time
	Stun = "stun",           // Skip turn
	AtkUp = "atk_up",        // Increased ATK
	AtkDown = "atk_down",    // Decreased ATK
	DefUp = "def_up",        // Increased DEF
	DefDown = "def_down",    // Decreased DEF
}

/**
 * Skill definition.
 */
export interface Skill {
	/** Unique skill ID. */
	id: string;
	/** Display name. */
	name: string;
	/** Description text. */
	description: string;
	/** MP cost to use. */
	mpCost: number;
	/** Damage type. */
	damageType: DamageType;
	/** Base power (multiplier for damage formula). */
	power: number;
	/** Who can be targeted. */
	targetType: TargetType;
	/** Optional status effect to apply. */
	statusEffect?: {
		type: StatusEffectType;
		chance: number;  // 0-1 probability
		duration: number;
		strength?: number;
	};
	/** Animation/effect identifier. */
	animation?: string;
}

/**
 * Damage type enumeration.
 */
export enum DamageType {
	Physical = "physical",
	Magical = "magical",
	Healing = "healing",
	None = "none",  // Status-only skills
}

/**
 * Valid target types for skills.
 */
export enum TargetType {
	SingleEnemy = "single_enemy",
	AllEnemies = "all_enemies",
	SingleAlly = "single_ally",
	AllAllies = "all_allies",
	Self = "self",
}

/**
 * Action selected by a combatant for their turn.
 */
export interface BattleAction {
	/** The entity performing the action. */
	actorId: string;
	/** Type of action. */
	type: ActionType;
	/** Target entity ID(s). */
	targetIds: string[];
	/** Skill ID if using a skill. */
	skillId?: string;
	/** Item ID if using an item. */
	itemId?: string;
}

/**
 * Types of battle actions.
 */
export enum ActionType {
	Attack = "attack",       // Basic physical attack
	Skill = "skill",         // Use a skill
	Item = "item",           // Use an item
	Defend = "defend",       // Defend (reduce damage)
	Flee = "flee",           // Attempt to escape
}

/**
 * Phases of battle state machine.
 */
export enum BattlePhase {
	Intro = "intro",             // Battle start animation
	TurnStart = "turn_start",    // Beginning of turn (apply effects)
	SelectAction = "select",      // Player selecting action
	SelectTarget = "target",      // Player selecting target
	Execute = "execute",          // Actions being performed
	TurnEnd = "turn_end",         // End of turn cleanup
	Victory = "victory",          // Player won
	Defeat = "defeat",            // Player lost
	Flee = "flee",                // Escaped
}

/**
 * Result of executing an action.
 */
export interface ActionResult {
	/** The action that was performed. */
	action: BattleAction;
	/** Damage dealt (negative for healing). */
	damage: number;
	/** Whether it was a critical hit. */
	isCritical: boolean;
	/** Whether the target dodged. */
	isMiss: boolean;
	/** Status effect applied (if any). */
	appliedEffect?: StatusEffectType;
	/** Message to display. */
	message: string;
}

/**
 * Complete battle state.
 */
export interface BattleState {
	/** Current phase. */
	phase: BattlePhase;
	/** All combatants. */
	entities: CombatEntity[];
	/** Turn order (entity IDs). */
	turnOrder: string[];
	/** Current turn index in turnOrder. */
	currentTurnIndex: number;
	/** Actions queued for execution. */
	actionQueue: BattleAction[];
	/** Results from last execution. */
	lastResults: ActionResult[];
	/** Turn number (for status effect tracking). */
	turnNumber: number;
	/** Whether flee attempt succeeded. */
	fleeSucceeded: boolean;
}

/**
 * Create default stats for a given level.
 */
export function createDefaultStats(level: number): CombatStats {
	const baseHP = 20 + level * 10;
	const baseMP = 10 + level * 5;
	const baseStat = 5 + Math.floor(level * 1.5);

	return {
		maxHP: baseHP,
		hp: baseHP,
		maxMP: baseMP,
		mp: baseMP,
		atk: baseStat,
		def: baseStat,
		matk: baseStat,
		mdef: baseStat,
		agi: baseStat,
		luk: baseStat,
	};
}

/**
 * Create a player entity.
 */
export function createPlayerEntity(
	id: string,
	name: string,
	level: number,
	skills: string[] = []
): CombatEntity {
	return {
		id,
		name,
		stats: createDefaultStats(level),
		isPlayer: true,
		skills,
		isDefending: false,
		statusEffects: [],
		level,
	};
}

/**
 * Create an enemy entity.
 */
export function createEnemyEntity(
	id: string,
	name: string,
	level: number,
	skills: string[] = [],
	statModifiers: Partial<CombatStats> = {}
): CombatEntity {
	const stats = { ...createDefaultStats(level), ...statModifiers };
	return {
		id,
		name,
		stats,
		isPlayer: false,
		skills,
		isDefending: false,
		statusEffects: [],
		level,
	};
}

/**
 * Default skills available in battle.
 */
export const DEFAULT_SKILLS: Record<string, Skill> = {
	fire: {
		id: "fire",
		name: "Fire",
		description: "A small fireball",
		mpCost: 5,
		damageType: DamageType.Magical,
		power: 1.2,
		targetType: TargetType.SingleEnemy,
	},
	heal: {
		id: "heal",
		name: "Heal",
		description: "Restore HP",
		mpCost: 8,
		damageType: DamageType.Healing,
		power: 1.5,
		targetType: TargetType.SingleAlly,
	},
	poison: {
		id: "poison",
		name: "Poison",
		description: "Inflict poison",
		mpCost: 6,
		damageType: DamageType.None,
		power: 0,
		targetType: TargetType.SingleEnemy,
		statusEffect: {
			type: StatusEffectType.Poison,
			chance: 0.7,
			duration: 3,
			strength: 5,
		},
	},
};
