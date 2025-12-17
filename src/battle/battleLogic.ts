/**
 * Battle Logic
 * --------------------------------------
 * Core battle mechanics: damage calculation, turn order, status effects.
 */
import {
	CombatEntity,
	CombatStats,
	BattleAction,
	ActionType,
	ActionResult,
	DamageType,
	Skill,
	StatusEffectType,
	DEFAULT_SKILLS,
	BattleState,
	BattlePhase,
	TargetType,
} from "./battleTypes.js";
import { SKILLS, SkillDefinition, SkillType, SkillTarget } from "../rpg/skills.js";

/**
 * Calculate damage for an attack or skill.
 * Base formula: (ATK * power - DEF / 2) * variance
 */
export function calculateDamage(
	attacker: CombatEntity,
	defender: CombatEntity,
	damageType: DamageType,
	power: number
): { damage: number; isCritical: boolean; isMiss: boolean } {
	// Miss chance based on agility difference
	const hitChance = 0.9 + (attacker.stats.agi - defender.stats.agi) * 0.01;
	if (Math.random() > Math.min(0.99, Math.max(0.5, hitChance))) {
		return { damage: 0, isCritical: false, isMiss: true };
	}

	let atk: number;
	let def: number;

	if (damageType === DamageType.Physical) {
		atk = attacker.stats.atk;
		def = defender.stats.def;
	} else if (damageType === DamageType.Magical) {
		atk = attacker.stats.matk;
		def = defender.stats.mdef;
	} else if (damageType === DamageType.Healing) {
		// Healing based on MATK
		atk = attacker.stats.matk;
		def = 0;
	} else {
		return { damage: 0, isCritical: false, isMiss: false };
	}

	// Base damage formula
	let baseDamage = Math.max(1, atk * power - def / 2);

	// Critical hit chance (luck-based)
	const critChance = 0.05 + attacker.stats.luk * 0.005;
	const isCritical = Math.random() < critChance;
	if (isCritical) {
		baseDamage *= 1.5;
	}

	// Defending halves damage
	if (defender.isDefending && damageType !== DamageType.Healing) {
		baseDamage *= 0.5;
	}

	// Random variance (±10%)
	const variance = 0.9 + Math.random() * 0.2;
	let finalDamage = Math.floor(baseDamage * variance);

	// Healing is negative damage
	if (damageType === DamageType.Healing) {
		finalDamage = -Math.abs(finalDamage);
	}

	return { damage: finalDamage, isCritical, isMiss: false };
}

/**
 * Convert new SkillType to legacy DamageType.
 */
function skillTypeToDamageType(type: SkillType): DamageType {
	switch (type) {
		case SkillType.Physical: return DamageType.Physical;
		case SkillType.Magic: return DamageType.Magical;
		case SkillType.Healing: return DamageType.Healing;
		default: return DamageType.None;
	}
}

/**
 * Look up a skill from the new SKILLS registry, falling back to DEFAULT_SKILLS.
 * Returns the skill as a legacy Skill object for compatibility.
 */
function lookupSkill(skillId: string): Skill | undefined {
	// Try new skills system first
	const newSkill = SKILLS[skillId];
	if (newSkill) {
		return convertToLegacySkill(newSkill);
	}
	// Fall back to default skills
	return DEFAULT_SKILLS[skillId];
}

/**
 * Convert a SkillDefinition to legacy Skill format.
 */
function convertToLegacySkill(skill: SkillDefinition): Skill {
	return {
		id: skill.id,
		name: skill.name,
		description: skill.description,
		mpCost: skill.mpCost,
		damageType: skillTypeToDamageType(skill.type),
		power: skill.power / 10, // New system uses larger power values
		targetType: convertTargetType(skill.target),
		statusEffect: skill.statusEffect && skill.statusChance ? {
			type: convertStatusEffect(skill.statusEffect),
			chance: skill.statusChance / 100,
			duration: skill.statusDuration ?? 3,
			strength: 5, // Default strength
		} : undefined,
	};
}

/**
 * Convert new target type to legacy target type.
 */
function convertTargetType(target: SkillTarget): TargetType {
	switch (target) {
		case SkillTarget.SingleEnemy: return TargetType.SingleEnemy;
		case SkillTarget.AllEnemies: return TargetType.AllEnemies;
		case SkillTarget.SingleAlly: return TargetType.SingleAlly;
		case SkillTarget.AllAllies: return TargetType.AllAllies;
		case SkillTarget.Self: return TargetType.Self;
		case SkillTarget.SingleAny: return TargetType.SingleEnemy;
		default: return TargetType.SingleEnemy;
	}
}

/**
 * Convert new status effect to legacy status effect type.
 */
function convertStatusEffect(effect: string): StatusEffectType {
	switch (effect) {
		case "poison": return StatusEffectType.Poison;
		case "regen": return StatusEffectType.Regen;
		case "paralyze":
		case "freeze":
		case "sleep": return StatusEffectType.Stun;
		default: return StatusEffectType.Poison;
	}
}

/**
 * Apply damage to an entity and return actual damage dealt.
 */
export function applyDamage(entity: CombatEntity, damage: number): number {
	const oldHP = entity.stats.hp;

	if (damage > 0) {
		// Taking damage
		entity.stats.hp = Math.max(0, entity.stats.hp - damage);
	} else {
		// Healing (damage is negative)
		entity.stats.hp = Math.min(entity.stats.maxHP, entity.stats.hp - damage);
	}

	return oldHP - entity.stats.hp;
}

/**
 * Calculate turn order based on agility.
 */
export function calculateTurnOrder(entities: CombatEntity[]): string[] {
	// Filter alive entities and sort by AGI (highest first)
	return entities
		.filter(e => e.stats.hp > 0)
		.sort((a, b) => b.stats.agi - a.stats.agi)
		.map(e => e.id);
}

/**
 * Execute a battle action and return the result.
 */
export function executeAction(
	state: BattleState,
	action: BattleAction
): ActionResult[] {
	const results: ActionResult[] = [];
	const actor = state.entities.find(e => e.id === action.actorId);

	if (!actor || actor.stats.hp <= 0) {
		return results;
	}

	const targets = action.targetIds
		.map(id => state.entities.find(e => e.id === id))
		.filter((e): e is CombatEntity => e !== undefined);

	switch (action.type) {
		case ActionType.Attack:
			for (const target of targets) {
				const { damage, isCritical, isMiss } = calculateDamage(
					actor,
					target,
					DamageType.Physical,
					1.0
				);

				if (!isMiss) {
					applyDamage(target, damage);
				}

				results.push({
					action,
					damage,
					isCritical,
					isMiss,
					message: isMiss
						? `${actor.name}'s attack missed!`
						: isCritical
						? `Critical hit! ${actor.name} deals ${damage} damage to ${target.name}!`
						: `${actor.name} attacks ${target.name} for ${damage} damage!`,
				});
			}
			break;

		case ActionType.Skill:
			// Look up skill from new system, fall back to legacy
			const skill = lookupSkill(action.skillId || "");
			if (!skill) {
				results.push({
					action,
					damage: 0,
					isCritical: false,
					isMiss: true,
					message: `${actor.name} failed to use skill!`,
				});
				break;
			}

			// Check MP cost
			if (actor.stats.mp < skill.mpCost) {
				results.push({
					action,
					damage: 0,
					isCritical: false,
					isMiss: true,
					message: `${actor.name} doesn't have enough MP!`,
				});
				break;
			}

			// Deduct MP
			actor.stats.mp -= skill.mpCost;

			for (const target of targets) {
				const { damage, isCritical, isMiss } = calculateDamage(
					actor,
					target,
					skill.damageType,
					skill.power
				);

				if (!isMiss && skill.damageType !== DamageType.None) {
					applyDamage(target, damage);
				}

				// Apply status effect
				let appliedEffect: StatusEffectType | undefined;
				if (skill.statusEffect && Math.random() < skill.statusEffect.chance) {
					target.statusEffects.push({
						type: skill.statusEffect.type,
						turnsRemaining: skill.statusEffect.duration,
						strength: skill.statusEffect.strength,
					});
					appliedEffect = skill.statusEffect.type;
				}

				let message = "";
				if (skill.damageType === DamageType.Healing) {
					message = `${actor.name} heals ${target.name} for ${-damage} HP!`;
				} else if (skill.damageType === DamageType.None) {
					message = appliedEffect
						? `${actor.name} inflicts ${appliedEffect} on ${target.name}!`
						: `${actor.name} uses ${skill.name} on ${target.name} but it failed!`;
				} else {
					message = isMiss
						? `${actor.name}'s ${skill.name} missed!`
						: `${actor.name} uses ${skill.name} on ${target.name} for ${damage} damage!`;
				}

				results.push({
					action,
					damage,
					isCritical,
					isMiss,
					appliedEffect,
					message,
				});
			}
			break;

		case ActionType.Defend:
			actor.isDefending = true;
			results.push({
				action,
				damage: 0,
				isCritical: false,
				isMiss: false,
				message: `${actor.name} defends!`,
			});
			break;

		case ActionType.Flee:
			// Flee chance based on average party AGI vs enemy AGI
			const playerAgi = state.entities
				.filter(e => e.isPlayer && e.stats.hp > 0)
				.reduce((sum, e) => sum + e.stats.agi, 0);
			const enemyAgi = state.entities
				.filter(e => !e.isPlayer && e.stats.hp > 0)
				.reduce((sum, e) => sum + e.stats.agi, 0);

			const fleeChance = 0.5 + (playerAgi - enemyAgi) * 0.02;
			const success = Math.random() < Math.min(0.9, Math.max(0.1, fleeChance));

			results.push({
				action,
				damage: 0,
				isCritical: false,
				isMiss: !success,
				message: success
					? "Escaped successfully!"
					: "Couldn't escape!",
			});

			if (success) {
				state.fleeSucceeded = true;
			}
			break;

		case ActionType.Item:
			// TODO: Implement item usage
			results.push({
				action,
				damage: 0,
				isCritical: false,
				isMiss: false,
				message: `${actor.name} uses an item!`,
			});
			break;
	}

	return results;
}

/**
 * Process status effects at the start/end of turn.
 */
export function processStatusEffects(entity: CombatEntity): ActionResult[] {
	const results: ActionResult[] = [];

	entity.statusEffects = entity.statusEffects.filter(effect => {
		let message = "";
		let damage = 0;

		switch (effect.type) {
			case StatusEffectType.Poison:
				damage = effect.strength || 5;
				applyDamage(entity, damage);
				message = `${entity.name} takes ${damage} poison damage!`;
				break;
			case StatusEffectType.Regen:
				damage = -(effect.strength || 5);
				applyDamage(entity, damage);
				message = `${entity.name} regenerates ${-damage} HP!`;
				break;
		}

		effect.turnsRemaining--;

		if (message) {
			results.push({
				action: { actorId: entity.id, type: ActionType.Attack, targetIds: [] },
				damage,
				isCritical: false,
				isMiss: false,
				message,
			});
		}

		return effect.turnsRemaining > 0;
	});

	return results;
}

/**
 * Check if battle is over.
 */
export function checkBattleEnd(state: BattleState): BattlePhase | null {
	if (state.fleeSucceeded) {
		return BattlePhase.Flee;
	}

	const playersAlive = state.entities.some(e => e.isPlayer && e.stats.hp > 0);
	const enemiesAlive = state.entities.some(e => !e.isPlayer && e.stats.hp > 0);

	if (!playersAlive) return BattlePhase.Defeat;
	if (!enemiesAlive) return BattlePhase.Victory;

	return null;
}

/**
 * Simple enemy AI: randomly select an action.
 */
export function getEnemyAction(
	enemy: CombatEntity,
	state: BattleState
): BattleAction {
	const alivePlayerIds = state.entities
		.filter(e => e.isPlayer && e.stats.hp > 0)
		.map(e => e.id);

	const aliveEnemyIds = state.entities
		.filter(e => !e.isPlayer && e.stats.hp > 0)
		.map(e => e.id);

	// 70% attack, 20% skill (if available), 10% defend
	const roll = Math.random();

	if (roll < 0.7 || enemy.skills.length === 0) {
		// Basic attack on random player
		const targetId = alivePlayerIds[Math.floor(Math.random() * alivePlayerIds.length)];
		return {
			actorId: enemy.id,
			type: ActionType.Attack,
			targetIds: [targetId],
		};
	} else if (roll < 0.9 && enemy.skills.length > 0) {
		// Use a random skill
		const skillId = enemy.skills[Math.floor(Math.random() * enemy.skills.length)];
		const skill = DEFAULT_SKILLS[skillId];

		let targetIds: string[] = [];
		if (skill) {
			switch (skill.targetType) {
				case "single_enemy":
					// Enemy's "enemy" is the player
					targetIds = [alivePlayerIds[Math.floor(Math.random() * alivePlayerIds.length)]];
					break;
				case "all_enemies":
					targetIds = alivePlayerIds;
					break;
				case "single_ally":
					targetIds = [aliveEnemyIds[Math.floor(Math.random() * aliveEnemyIds.length)]];
					break;
				case "all_allies":
					targetIds = aliveEnemyIds;
					break;
				case "self":
					targetIds = [enemy.id];
					break;
			}
		}

		return {
			actorId: enemy.id,
			type: ActionType.Skill,
			targetIds,
			skillId,
		};
	} else {
		// Defend
		return {
			actorId: enemy.id,
			type: ActionType.Defend,
			targetIds: [],
		};
	}
}
