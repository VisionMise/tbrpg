/**
 * NPC System
 * --------------------------------------
 * Non-player characters that can be interacted with.
 * NPCs have positions, facing directions, movement patterns, and dialogs.
 */
import { BaseGameObject, Direction } from "../base/baseGameObject.js";
import type { FrameInput } from "../types.js";

/**
 * Movement pattern types.
 */
export enum NPCMovement {
	Static = "static",     // Never moves
	Random = "random",     // Randomly walks around
	Patrol = "patrol",     // Follows waypoints
}

/**
 * NPC definition data (for registry).
 */
export interface NPCDefinition {
	/** Unique NPC ID. */
	id: string;
	/** Display name. */
	name: string;
	/** Dialog lines to show when interacted. */
	dialog: string[];
	/** Sprite/color for rendering. */
	color?: string;
	/** Whether NPC can be walked through. */
	solid?: boolean;
	/** If this NPC is a merchant, the shop ID to open. */
	shopId?: string;
}

/**
 * NPC instance in the world.
 */
export class NPC extends BaseGameObject {
	/** NPC definition ID. */
	public readonly npcId: string;
	/** Display name. */
	public readonly name: string;
	/** Dialog lines. */
	public dialog: string[];
	/** Movement pattern. */
	public movement: NPCMovement = NPCMovement.Static;
	/** Facing direction. */
	public facing: Direction = Direction.Down;
	/** Whether NPC blocks movement. */
	public solid: boolean = true;
	/** If this NPC is a merchant, the shop ID to open. */
	public shopId: string | null = null;

	// Movement state
	private moveTimer = 0;
	private moveInterval = 2.0; // Seconds between random moves
	private isMoving = false;
	private moveProgress = 0;
	private moveSpeed = 32; // Pixels per second
	private targetTileX = 0;
	private targetTileY = 0;

	// Patrol
	private waypoints: Array<{ x: number; y: number }> = [];
	private waypointIndex = 0;

	// Collision checker callback
	private collisionChecker: ((tx: number, ty: number) => boolean) | null = null;

	/** Hitbox for collision. */
	private hitboxOffset = { x: -6, y: -6, width: 12, height: 12 };

	/**
	 * Create an NPC from a definition.
	 */
	constructor(def: NPCDefinition, tileX: number, tileY: number, tileSize = 16) {
		super();
		this.npcId = def.id;
		this.name = def.name;
		this.dialog = [...def.dialog];
		this.color = def.color ?? "#ff00ff";
		this.solid = def.solid ?? true;
		this.shopId = def.shopId ?? null;

		// Position in world coordinates
		this.position.x = tileX * tileSize + tileSize / 2;
		this.position.y = tileY * tileSize + tileSize / 2;
		this.targetTileX = tileX;
		this.targetTileY = tileY;
	}

	/**
	 * Check if this NPC is a merchant.
	 */
	isMerchant(): boolean {
		return this.shopId !== null;
	}

	/**
	 * Get tile position.
	 */
	getTileX(): number {
		return this.targetTileX;
	}

	getTileY(): number {
		return this.targetTileY;
	}

	/**
	 * Set collision checker callback.
	 */
	setCollisionChecker(checker: (tx: number, ty: number) => boolean): void {
		this.collisionChecker = checker;
	}

	/**
	 * Set movement pattern.
	 */
	setMovement(pattern: NPCMovement, waypoints?: Array<{ x: number; y: number }>): void {
		this.movement = pattern;
		if (waypoints) {
			this.waypoints = [...waypoints];
			this.waypointIndex = 0;
		}
	}

	/**
	 * Set facing direction.
	 */
	setFacing(direction: Direction): void {
		this.facing = direction;
	}

	/**
	 * Face towards a position.
	 */
	faceTowards(x: number, y: number): void {
		const dx = x - this.position.x;
		const dy = y - this.position.y;

		if (Math.abs(dx) > Math.abs(dy)) {
			this.facing = dx > 0 ? Direction.Right : Direction.Left;
		} else {
			this.facing = dy > 0 ? Direction.Down : Direction.Up;
		}
	}

	/**
	 * Update NPC state.
	 */
	update(dt: number, input?: FrameInput): void {
		if (this.isMoving) {
			// Continue movement
			this.moveProgress += this.moveSpeed * dt;
			if (this.moveProgress >= 16) {
				// Snap to target
				this.position.x = this.targetTileX * 16 + 8;
				this.position.y = this.targetTileY * 16 + 8;
				this.isMoving = false;
				this.moveProgress = 0;
			} else {
				// Interpolate position
				const startX = this.position.x;
				const startY = this.position.y;
				const targetX = this.targetTileX * 16 + 8;
				const targetY = this.targetTileY * 16 + 8;
				const t = this.moveProgress / 16;

				// We need to know where we started from
				// Store it separately or calculate from target and facing
				switch (this.facing) {
					case Direction.Up:
						this.position.y = targetY + 16 * (1 - t);
						break;
					case Direction.Down:
						this.position.y = targetY - 16 * (1 - t);
						break;
					case Direction.Left:
						this.position.x = targetX + 16 * (1 - t);
						break;
					case Direction.Right:
						this.position.x = targetX - 16 * (1 - t);
						break;
				}
			}
		} else if (this.movement !== NPCMovement.Static) {
			// Check for new movement
			this.moveTimer += dt;
			if (this.moveTimer >= this.moveInterval) {
				this.moveTimer = 0;
				this.tryMove();
			}
		}
	}

	/**
	 * Try to move in the current pattern.
	 */
	private tryMove(): void {
		if (this.movement === NPCMovement.Random) {
			this.tryRandomMove();
		} else if (this.movement === NPCMovement.Patrol && this.waypoints.length > 0) {
			this.tryPatrolMove();
		}
	}

	/**
	 * Try a random movement.
	 */
	private tryRandomMove(): void {
		const directions = [Direction.Up, Direction.Down, Direction.Left, Direction.Right];
		const dir = directions[Math.floor(Math.random() * directions.length)];

		let newX = this.targetTileX;
		let newY = this.targetTileY;

		switch (dir) {
			case Direction.Up: newY--; break;
			case Direction.Down: newY++; break;
			case Direction.Left: newX--; break;
			case Direction.Right: newX++; break;
		}

		if (this.canMoveTo(newX, newY)) {
			this.facing = dir;
			this.targetTileX = newX;
			this.targetTileY = newY;
			this.isMoving = true;
			this.moveProgress = 0;
		}
	}

	/**
	 * Try to move towards next waypoint.
	 */
	private tryPatrolMove(): void {
		const target = this.waypoints[this.waypointIndex];
		if (!target) return;

		const dx = target.x - this.targetTileX;
		const dy = target.y - this.targetTileY;

		if (dx === 0 && dy === 0) {
			// Reached waypoint, move to next
			this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
			return;
		}

		// Prefer horizontal then vertical
		let newX = this.targetTileX;
		let newY = this.targetTileY;
		let dir = this.facing;

		if (dx !== 0) {
			newX += dx > 0 ? 1 : -1;
			dir = dx > 0 ? Direction.Right : Direction.Left;
		} else if (dy !== 0) {
			newY += dy > 0 ? 1 : -1;
			dir = dy > 0 ? Direction.Down : Direction.Up;
		}

		if (this.canMoveTo(newX, newY)) {
			this.facing = dir;
			this.targetTileX = newX;
			this.targetTileY = newY;
			this.isMoving = true;
			this.moveProgress = 0;
		}
	}

	/**
	 * Check if NPC can move to a tile.
	 */
	private canMoveTo(tx: number, ty: number): boolean {
		if (this.collisionChecker) {
			return !this.collisionChecker(tx, ty);
		}
		return true;
	}

	/**
	 * Draw the NPC.
	 */
	draw(ctx: CanvasRenderingContext2D): void {
		const x = Math.round(this.position.x);
		const y = Math.round(this.position.y);

		// Body
		ctx.fillStyle = this.color;
		ctx.fillRect(x - 6, y - 8, 12, 14);

		// Direction indicator (simple "face")
		ctx.fillStyle = "#ffffff";
		let eyeX = x;
		let eyeY = y - 4;

		switch (this.facing) {
			case Direction.Up:
				eyeY -= 2;
				break;
			case Direction.Down:
				eyeY += 2;
				break;
			case Direction.Left:
				eyeX -= 2;
				break;
			case Direction.Right:
				eyeX += 2;
				break;
		}

		ctx.fillRect(eyeX - 2, eyeY - 1, 2, 2);
		ctx.fillRect(eyeX + 1, eyeY - 1, 2, 2);
	}
}

// ============================================================
// NPC Registry
// ============================================================

/**
 * NPC definition registry.
 */
export const NPC_REGISTRY: Record<string, NPCDefinition> = {
	villager_1: {
		id: "villager_1",
		name: "Villager",
		dialog: [
			"Welcome to our village!",
			"It's peaceful here... usually.",
			"Watch out for monsters in the fields!",
		],
		color: "#4488ff",
	},
	shopkeeper: {
		id: "shopkeeper",
		name: "Shopkeeper",
		dialog: [
			"Welcome to my shop!",
			"I have potions, weapons, and more!",
			"...Buying and selling coming soon!",
		],
		color: "#44ff44",
	},
	innkeeper: {
		id: "innkeeper",
		name: "Innkeeper",
		dialog: [
			"Welcome to the inn!",
			"Rest here to restore your health.",
			"...Stay function coming soon!",
		],
		color: "#ff8844",
	},
};

/**
 * Create an NPC from the registry.
 */
export function createNPC(npcId: string, x: number, y: number): NPC | null {
	const def = NPC_REGISTRY[npcId];
	if (!def) {
		console.warn(`[NPC] Unknown NPC: ${npcId}`);
		return null;
	}
	return new NPC(def, x, y);
}
