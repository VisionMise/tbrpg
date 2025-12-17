/**
 * Battle Menu
 * --------------------------------------
 * Menu system for player actions during battle.
 * Extends MenuBase with battle-specific functionality.
 */
import { MenuBase } from "../ui/menuBase.js";
import { Action, FrameInput } from "../types.js";
import { ActionType, CombatEntity, DEFAULT_SKILLS, TargetType } from "./battleTypes.js";
import { SKILLS, SkillTarget } from "../rpg/skills.js";

/**
 * Menu state for multi-level battle menus.
 */
export enum BattleMenuState {
	MainMenu = "main",      // Attack, Skills, Items, Defend, Flee
	SkillMenu = "skills",   // List of skills
	ItemMenu = "items",     // List of items
	TargetSelect = "target" // Selecting target
}

/**
 * Selected action ready to execute.
 */
export interface SelectedAction {
	type: ActionType;
	skillId?: string;
	itemId?: string;
	targetIds: string[];
}

/**
 * Callback when player has selected a complete action.
 */
export type ActionSelectedCallback = (action: SelectedAction) => void;

/**
 * Main battle menu.
 */
class MainBattleMenu extends MenuBase {
	private onSelect: (item: string) => void;

	constructor(onSelect: (item: string) => void) {
		super(["Attack", "Skills", "Items", "Defend", "Flee"]);
		this.onSelect = onSelect;
	}

	protected onConfirm(label: string): void {
		this.onSelect(label);
	}

	protected onCancel(): void {
		// Can't cancel from main menu during battle
	}
}

/**
 * Look up a skill by ID from both skill registries.
 */
function lookupSkill(skillId: string): { name: string; mpCost: number; targetType: TargetType } | null {
	// Try new skills system first
	const newSkill = SKILLS[skillId];
	if (newSkill) {
		return {
			name: newSkill.name,
			mpCost: newSkill.mpCost,
			targetType: convertTargetType(newSkill.target),
		};
	}
	// Fall back to default skills
	const legacySkill = DEFAULT_SKILLS[skillId];
	if (legacySkill) {
		return {
			name: legacySkill.name,
			mpCost: legacySkill.mpCost,
			targetType: legacySkill.targetType,
		};
	}
	return null;
}

/**
 * Convert new SkillTarget to legacy TargetType.
 */
function convertTargetType(target: SkillTarget): TargetType {
	switch (target) {
		case SkillTarget.SingleEnemy: return TargetType.SingleEnemy;
		case SkillTarget.AllEnemies: return TargetType.AllEnemies;
		case SkillTarget.SingleAlly: return TargetType.SingleAlly;
		case SkillTarget.AllAllies: return TargetType.AllAllies;
		case SkillTarget.Self: return TargetType.Self;
		case SkillTarget.SingleAny: return TargetType.SingleEnemy; // Default to enemy
		default: return TargetType.SingleEnemy;
	}
}

/**
 * Skill selection menu.
 */
class SkillMenu extends MenuBase {
	private entity: CombatEntity;
	private onSelect: (skillId: string) => void;
	private onBack: () => void;
	private skillIds: string[] = [];

	constructor(
		entity: CombatEntity,
		onSelect: (skillId: string) => void,
		onBack: () => void
	) {
		// Build skill list with MP costs
		const items: string[] = [];
		const skillIds: string[] = [];

		for (const skillId of entity.skills) {
			const skill = lookupSkill(skillId);
			if (skill) {
				items.push(`${skill.name} (${skill.mpCost} MP)`);
				skillIds.push(skillId);
			}
		}

		if (items.length === 0) {
			items.push("(No skills)");
		}

		super(items);
		this.entity = entity;
		this.onSelect = onSelect;
		this.onBack = onBack;
		this.skillIds = skillIds;
	}

	protected onConfirm(label: string): void {
		const idx = this.selectedIndex;
		if (idx < this.skillIds.length) {
			this.onSelect(this.skillIds[idx]);
		}
	}

	protected onCancel(): void {
		this.onBack();
	}
}

/**
 * Target selection menu.
 */
class TargetMenu extends MenuBase {
	private targets: CombatEntity[];
	private onSelect: (targetId: string) => void;
	private onBack: () => void;

	constructor(
		targets: CombatEntity[],
		onSelect: (targetId: string) => void,
		onBack: () => void
	) {
		const items = targets.map(t => `${t.name} (${t.stats.hp}/${t.stats.maxHP})`);
		super(items);
		this.targets = targets;
		this.onSelect = onSelect;
		this.onBack = onBack;
	}

	protected onConfirm(_label: string): void {
		const target = this.targets[this.selectedIndex];
		if (target) {
			this.onSelect(target.id);
		}
	}

	protected onCancel(): void {
		this.onBack();
	}

	getSelectedTarget(): CombatEntity | null {
		return this.targets[this.selectedIndex] || null;
	}
}

/**
 * Complete battle menu system managing all sub-menus.
 */
export class BattleMenuSystem {
	private state: BattleMenuState = BattleMenuState.MainMenu;
	private mainMenu: MainBattleMenu;
	private skillMenu: SkillMenu | null = null;
	private targetMenu: TargetMenu | null = null;

	private currentEntity: CombatEntity;
	private enemies: CombatEntity[];
	private allies: CombatEntity[];
	private onActionSelected: ActionSelectedCallback;

	private pendingAction: Partial<SelectedAction> = {};

	constructor(
		entity: CombatEntity,
		enemies: CombatEntity[],
		allies: CombatEntity[],
		onActionSelected: ActionSelectedCallback
	) {
		this.currentEntity = entity;
		this.enemies = enemies.filter(e => e.stats.hp > 0);
		this.allies = allies.filter(e => e.stats.hp > 0);
		this.onActionSelected = onActionSelected;

		this.mainMenu = new MainBattleMenu(this.handleMainSelect.bind(this));
	}

	/**
	 * Handle main menu selection.
	 */
	private handleMainSelect(label: string): void {
		switch (label) {
			case "Attack":
				this.pendingAction = { type: ActionType.Attack };
				this.showTargetMenu(this.enemies);
				break;

			case "Skills":
				if (this.currentEntity.skills.length > 0) {
					this.state = BattleMenuState.SkillMenu;
					this.skillMenu = new SkillMenu(
						this.currentEntity,
						this.handleSkillSelect.bind(this),
						() => {
							this.state = BattleMenuState.MainMenu;
							this.skillMenu = null;
						}
					);
				}
				break;

			case "Items":
				// TODO: Item menu
				break;

			case "Defend":
				this.onActionSelected({
					type: ActionType.Defend,
					targetIds: [],
				});
				break;

			case "Flee":
				this.onActionSelected({
					type: ActionType.Flee,
					targetIds: [],
				});
				break;
		}
	}

	/**
	 * Handle skill selection.
	 */
	private handleSkillSelect(skillId: string): void {
		const skill = lookupSkill(skillId);
		if (!skill) return;

		// Check MP
		if (this.currentEntity.stats.mp < skill.mpCost) {
			// Not enough MP - stay in skill menu
			return;
		}

		this.pendingAction = {
			type: ActionType.Skill,
			skillId,
		};

		// Determine targets based on skill
		let targets: CombatEntity[];
		switch (skill.targetType) {
			case TargetType.SingleEnemy:
				targets = this.enemies;
				break;
			case TargetType.AllEnemies:
				this.onActionSelected({
					...this.pendingAction as SelectedAction,
					targetIds: this.enemies.map(e => e.id),
				});
				this.resetToMain();
				return;
			case TargetType.SingleAlly:
				targets = this.allies;
				break;
			case TargetType.AllAllies:
				this.onActionSelected({
					...this.pendingAction as SelectedAction,
					targetIds: this.allies.map(e => e.id),
				});
				this.resetToMain();
				return;
			case TargetType.Self:
				this.onActionSelected({
					...this.pendingAction as SelectedAction,
					targetIds: [this.currentEntity.id],
				});
				this.resetToMain();
				return;
			default:
				targets = this.enemies;
		}

		this.showTargetMenu(targets);
	}

	/**
	 * Show target selection menu.
	 */
	private showTargetMenu(targets: CombatEntity[]): void {
		this.state = BattleMenuState.TargetSelect;
		this.targetMenu = new TargetMenu(
			targets,
			this.handleTargetSelect.bind(this),
			() => {
				// Go back to previous menu
				if (this.pendingAction.type === ActionType.Skill) {
					this.state = BattleMenuState.SkillMenu;
				} else {
					this.state = BattleMenuState.MainMenu;
				}
				this.targetMenu = null;
			}
		);
	}

	/**
	 * Handle target selection.
	 */
	private handleTargetSelect(targetId: string): void {
		this.onActionSelected({
			type: this.pendingAction.type!,
			skillId: this.pendingAction.skillId,
			itemId: this.pendingAction.itemId,
			targetIds: [targetId],
		});
		this.resetToMain();
	}

	/**
	 * Reset to main menu.
	 */
	private resetToMain(): void {
		this.state = BattleMenuState.MainMenu;
		this.skillMenu = null;
		this.targetMenu = null;
		this.pendingAction = {};
	}

	/**
	 * Handle input for current menu state.
	 */
	handleInput(input: FrameInput): void {
		switch (this.state) {
			case BattleMenuState.MainMenu:
				this.mainMenu.handleInput(input);
				break;
			case BattleMenuState.SkillMenu:
				this.skillMenu?.handleInput(input);
				break;
			case BattleMenuState.TargetSelect:
				this.targetMenu?.handleInput(input);
				break;
		}
	}

	/**
	 * Render current menu.
	 */
	render(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
		switch (this.state) {
			case BattleMenuState.MainMenu:
				this.mainMenu.render(ctx, x, y, w, h);
				break;
			case BattleMenuState.SkillMenu:
				this.skillMenu?.render(ctx, x, y, w, h);
				break;
			case BattleMenuState.TargetSelect:
				this.targetMenu?.render(ctx, x, y, w, h);
				break;
		}
	}

	/**
	 * Get current state for UI hints.
	 */
	getState(): BattleMenuState {
		return this.state;
	}

	/**
	 * Get currently highlighted target (for visual feedback).
	 */
	getHighlightedTarget(): CombatEntity | null {
		if (this.state === BattleMenuState.TargetSelect && this.targetMenu) {
			return this.targetMenu.getSelectedTarget();
		}
		return null;
	}
}
