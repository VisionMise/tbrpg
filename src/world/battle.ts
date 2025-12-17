/**
 * Battle Scene
 * --------------------------------------
 * Turn-based combat scene implementing the battle state machine.
 * Manages combat flow, player input, enemy AI, and visual presentation.
 */
import type { Scene, FrameInput } from "../types.js";
import { Action } from "../types.js";
import {
	BattleState,
	BattlePhase,
	CombatEntity,
	BattleAction,
	ActionResult,
	createPlayerEntity,
	createEnemyEntity,
} from "../battle/battleTypes.js";
import {
	calculateTurnOrder,
	executeAction,
	processStatusEffects,
	checkBattleEnd,
	getEnemyAction,
} from "../battle/battleLogic.js";
import { BattleMenuSystem, SelectedAction } from "../battle/battleMenu.js";

/** Screen dimensions. */
const SCREEN_WIDTH = 320;
const SCREEN_HEIGHT = 180;

/** Animation timing constants. */
const MESSAGE_DISPLAY_TIME = 1.5; // seconds
const INTRO_TIME = 1.0;
const RESULT_DELAY = 0.5;

/**
 * Battle scene state.
 */
let state: BattleState | null = null;
let menuSystem: BattleMenuSystem | null = null;
let messageQueue: string[] = [];
let messageTimer = 0;
let phaseTimer = 0;
let currentActorIndex = 0;
let actionResults: ActionResult[] = [];
let resultIndex = 0;

/**
 * Initialize a new battle with given enemies.
 */
function initBattle(enemyDefs: Array<{ name: string; level: number }>): void {
	// Create player party (single player for now)
	const player = createPlayerEntity("player1", "Hero", 5, ["fire", "heal"]);

	// Create enemies
	const enemies = enemyDefs.map((def, i) =>
		createEnemyEntity(`enemy${i}`, def.name, def.level, ["fire"])
	);

	// Build initial state
	state = {
		phase: BattlePhase.Intro,
		entities: [player, ...enemies],
		turnOrder: [],
		currentTurnIndex: 0,
		actionQueue: [],
		lastResults: [],
		turnNumber: 1,
		fleeSucceeded: false,
	};

	messageQueue = [`${enemies.map(e => e.name).join(" and ")} appeared!`];
	messageTimer = 0;
	phaseTimer = 0;
}

/**
 * Get current actor in turn order.
 */
function getCurrentActor(): CombatEntity | null {
	if (!state || state.turnOrder.length === 0) return null;
	const id = state.turnOrder[state.currentTurnIndex];
	return state.entities.find(e => e.id === id) || null;
}

/**
 * Move to next turn.
 */
function nextTurn(): void {
	if (!state) return;

	state.currentTurnIndex++;
	if (state.currentTurnIndex >= state.turnOrder.length) {
		// End of round
		state.currentTurnIndex = 0;
		state.turnNumber++;

		// Recalculate turn order for new round
		state.turnOrder = calculateTurnOrder(state.entities);

		// Reset defending status
		for (const entity of state.entities) {
			entity.isDefending = false;
		}
	}
}

/**
 * Process action selected by player.
 */
function handlePlayerAction(selected: SelectedAction): void {
	if (!state) return;

	const actor = getCurrentActor();
	if (!actor) return;

	const action: BattleAction = {
		actorId: actor.id,
		type: selected.type,
		targetIds: selected.targetIds,
		skillId: selected.skillId,
		itemId: selected.itemId,
	};

	// Execute immediately
	actionResults = executeAction(state, action);
	resultIndex = 0;
	state.phase = BattlePhase.Execute;
	phaseTimer = 0;
}

/**
 * Battle scene implementation.
 */
export const battle: Scene = {
	init() {
		// Start a test battle
		initBattle([
			{ name: "Slime", level: 3 },
			{ name: "Goblin", level: 4 },
		]);
	},

	update(dt: number, input: FrameInput) {
		if (!state) return;

		// Update message timer
		if (messageQueue.length > 0) {
			messageTimer += dt;
			if (messageTimer >= MESSAGE_DISPLAY_TIME || input.justPressed[Action.Confirm]) {
				messageQueue.shift();
				messageTimer = 0;
			}
			// Don't process other logic while showing messages
			if (messageQueue.length > 0) return;
		}

		// Phase-specific update
		switch (state.phase) {
			case BattlePhase.Intro:
				phaseTimer += dt;
				if (phaseTimer >= INTRO_TIME) {
					// Calculate initial turn order
					state.turnOrder = calculateTurnOrder(state.entities);
					state.currentTurnIndex = 0;
					state.phase = BattlePhase.TurnStart;
					phaseTimer = 0;
				}
				break;

			case BattlePhase.TurnStart:
				// Process status effects for current actor
				const actor = getCurrentActor();
				if (actor) {
					const effectResults = processStatusEffects(actor);
					for (const result of effectResults) {
						messageQueue.push(result.message);
					}

					// Check if actor is still alive
					if (actor.stats.hp <= 0) {
						nextTurn();
						break;
					}

					// Check for stun
					const isStunned = actor.statusEffects.some(e => e.type === "stun");
					if (isStunned) {
						messageQueue.push(`${actor.name} is stunned!`);
						nextTurn();
						break;
					}

					// Move to action selection
					if (actor.isPlayer) {
						state.phase = BattlePhase.SelectAction;
						const enemies = state.entities.filter(e => !e.isPlayer && e.stats.hp > 0);
						const allies = state.entities.filter(e => e.isPlayer && e.stats.hp > 0);
						menuSystem = new BattleMenuSystem(
							actor,
							enemies,
							allies,
							handlePlayerAction
						);
					} else {
						// Enemy turn - AI selects action
						const enemyAction = getEnemyAction(actor, state);
						actionResults = executeAction(state, enemyAction);
						resultIndex = 0;
						state.phase = BattlePhase.Execute;
						phaseTimer = 0;
					}
				} else {
					nextTurn();
				}
				break;

			case BattlePhase.SelectAction:
				// Player is selecting action via menu
				menuSystem?.handleInput(input);
				break;

			case BattlePhase.Execute:
				phaseTimer += dt;
				if (phaseTimer >= RESULT_DELAY) {
					if (resultIndex < actionResults.length) {
						messageQueue.push(actionResults[resultIndex].message);
						resultIndex++;
						phaseTimer = 0;
					} else {
						// Check for battle end
						const endPhase = checkBattleEnd(state);
						if (endPhase) {
							state.phase = endPhase;
							phaseTimer = 0;
						} else {
							// Continue to next turn
							nextTurn();
							state.phase = BattlePhase.TurnStart;
						}
						menuSystem = null;
					}
				}
				break;

			case BattlePhase.Victory:
				messageQueue.push("Victory!");
				// TODO: XP/rewards
				if (input.justPressed[Action.Confirm]) {
					(window as any).engine?.setScene("overworld");
				}
				break;

			case BattlePhase.Defeat:
				messageQueue.push("Defeated...");
				if (input.justPressed[Action.Confirm]) {
					(window as any).engine?.setScene("gameOver");
				}
				break;

			case BattlePhase.Flee:
				if (input.justPressed[Action.Confirm]) {
					(window as any).engine?.setScene("overworld");
				}
				break;
		}
	},

	render(ctx: CanvasRenderingContext2D) {
		if (!state) return;

		// Background
		ctx.fillStyle = "#1a1a2e";
		ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

		// Battle area divider
		ctx.strokeStyle = "#2dd4bf";
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(0, 100);
		ctx.lineTo(SCREEN_WIDTH, 100);
		ctx.stroke();

		// Draw enemies (top area)
		const enemies = state.entities.filter(e => !e.isPlayer);
		const enemySpacing = SCREEN_WIDTH / (enemies.length + 1);
		enemies.forEach((enemy, i) => {
			const x = enemySpacing * (i + 1);
			const y = 50;
			drawCombatant(ctx, enemy, x, y, !enemy.isPlayer);
		});

		// Draw players (bottom area, left side)
		const players = state.entities.filter(e => e.isPlayer);
		players.forEach((player, i) => {
			const x = 40;
			const y = 130 + i * 30;
			drawCombatant(ctx, player, x, y, false);
		});

		// Draw status panels
		drawStatusPanels(ctx);

		// Draw menu (if in selection phase)
		if (state.phase === BattlePhase.SelectAction && menuSystem) {
			menuSystem.render(ctx, 170, 105, 140, 70);

			// Highlight targeted enemy
			const target = menuSystem.getHighlightedTarget();
			if (target) {
				const enemyIndex = enemies.findIndex(e => e.id === target.id);
				if (enemyIndex >= 0) {
					const x = enemySpacing * (enemyIndex + 1);
					drawTargetIndicator(ctx, x, 50);
				}
			}
		}

		// Draw message box
		if (messageQueue.length > 0) {
			drawMessageBox(ctx, messageQueue[0]);
		}

		// Phase indicator (debug)
		ctx.fillStyle = "#ffffff44";
		ctx.font = "8px monospace";
		ctx.fillText(`Phase: ${state.phase} Turn: ${state.turnNumber}`, 4, 10);
	},

	destroy() {
		state = null;
		menuSystem = null;
		messageQueue = [];
	}
};

/**
 * Draw a combatant sprite/placeholder.
 */
function drawCombatant(
	ctx: CanvasRenderingContext2D,
	entity: CombatEntity,
	x: number,
	y: number,
	isEnemy: boolean
): void {
	const size = isEnemy ? 24 : 20;
	const color = entity.stats.hp > 0
		? (isEnemy ? "#ef4444" : "#2dd4bf")
		: "#444444";

	// Body
	ctx.fillStyle = color;
	ctx.fillRect(x - size / 2, y - size / 2, size, size);

	// HP bar
	const barWidth = size + 4;
	const barHeight = 4;
	const hpPercent = entity.stats.hp / entity.stats.maxHP;

	ctx.fillStyle = "#333333";
	ctx.fillRect(x - barWidth / 2, y + size / 2 + 2, barWidth, barHeight);

	ctx.fillStyle = hpPercent > 0.3 ? "#22c55e" : "#ef4444";
	ctx.fillRect(x - barWidth / 2, y + size / 2 + 2, barWidth * hpPercent, barHeight);

	// Name (for enemies)
	if (isEnemy) {
		ctx.fillStyle = "#ffffff";
		ctx.font = "8px monospace";
		ctx.textAlign = "center";
		ctx.fillText(entity.name, x, y + size / 2 + 14);
		ctx.textAlign = "left";
	}
}

/**
 * Draw player status panels.
 */
function drawStatusPanels(ctx: CanvasRenderingContext2D): void {
	if (!state) return;

	const players = state.entities.filter(e => e.isPlayer);
	const panelX = 4;
	const panelY = 105;
	const panelW = 80;
	const panelH = 70;

	ctx.fillStyle = "#0e1525cc";
	ctx.fillRect(panelX, panelY, panelW, panelH);
	ctx.strokeStyle = "#2dd4bf";
	ctx.lineWidth = 1;
	ctx.strokeRect(panelX, panelY, panelW, panelH);

	ctx.fillStyle = "#ffffff";
	ctx.font = "10px monospace";

	players.forEach((player, i) => {
		const y = panelY + 12 + i * 32;
		ctx.fillText(player.name, panelX + 4, y);
		ctx.fillText(`HP: ${player.stats.hp}/${player.stats.maxHP}`, panelX + 4, y + 10);
		ctx.fillText(`MP: ${player.stats.mp}/${player.stats.maxMP}`, panelX + 4, y + 20);
	});
}

/**
 * Draw target selection indicator.
 */
function drawTargetIndicator(ctx: CanvasRenderingContext2D, x: number, y: number): void {
	ctx.strokeStyle = "#ffff00";
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(x, y - 30);
	ctx.lineTo(x - 6, y - 22);
	ctx.lineTo(x + 6, y - 22);
	ctx.closePath();
	ctx.stroke();
}

/**
 * Draw message box.
 */
function drawMessageBox(ctx: CanvasRenderingContext2D, message: string): void {
	const boxX = 10;
	const boxY = SCREEN_HEIGHT - 40;
	const boxW = SCREEN_WIDTH - 20;
	const boxH = 30;

	ctx.fillStyle = "#0e1525ee";
	ctx.fillRect(boxX, boxY, boxW, boxH);
	ctx.strokeStyle = "#2dd4bf";
	ctx.lineWidth = 2;
	ctx.strokeRect(boxX, boxY, boxW, boxH);

	ctx.fillStyle = "#ffffff";
	ctx.font = "12px monospace";
	ctx.fillText(message, boxX + 8, boxY + 20);
}

// Self-register with engine
if (typeof window !== "undefined" && (window as any).engine) {
	(window as any).engine.register("battle", battle);
}
