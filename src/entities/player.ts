/**
 * Player Entity
 * --------------------------------------
 * The player-controlled character in the overworld and other exploration scenes.
 * Extends BaseGameObject with grid-based movement, input handling, and
 * directional facing for sprite animation.
 *
 * Movement Style:
 *  - Grid-based: snaps to 16×16 tile grid
 *  - Smooth interpolation between tiles
 *  - Can't move while already moving to a tile
 */
import { BaseGameObject, Vec2 } from "../base/baseGameObject.js";
import { Action, FrameInput } from "../types.js";

/**
 * Cardinal direction for facing and animation.
 */
export enum Direction {
	Down = 0,
	Left = 1,
	Right = 2,
	Up = 3,
}

/**
 * Callback signature for collision checking.
 * Returns true if the target tile is blocked.
 */
export type CollisionChecker = (tileX: number, tileY: number) => boolean;

/**
 * Player entity with grid-based movement.
 */
export class Player extends BaseGameObject {
	/** Current facing direction. */
	public facing: Direction = Direction.Down;

	/** Tile size in pixels. */
	public readonly tileSize = 16;

	/** Movement speed in pixels per second during interpolation. */
	public moveSpeed = 64;

	/** Whether the player is currently moving between tiles. */
	private isMoving = false;

	/** Target position when moving (world pixels). */
	private targetPos: Vec2 = { x: 0, y: 0 };

	/** Starting position when moving (for interpolation). */
	private startPos: Vec2 = { x: 0, y: 0 };

	/** Movement progress (0 = start, 1 = arrived). */
	private moveProgress = 0;

	/** Optional collision checker function. */
	private collisionChecker: CollisionChecker | null = null;

	/**
	 * Create a new player at the specified tile position.
	 * @param tileX Initial tile X coordinate.
	 * @param tileY Initial tile Y coordinate.
	 */
	constructor(tileX = 0, tileY = 0) {
		super(tileX * 16, tileY * 16, 16, 16);
		this.color = "#ef4444"; // Red placeholder
		this.targetPos = { ...this.position };
		this.startPos = { ...this.position };
	}

	/**
	 * Set the collision checker function.
	 * The checker receives tile coordinates and returns true if blocked.
	 */
	setCollisionChecker(checker: CollisionChecker | null): void {
		this.collisionChecker = checker;
	}

	/**
	 * Get current tile X coordinate.
	 */
	getTileX(): number {
		return Math.floor(this.position.x / this.tileSize);
	}

	/**
	 * Get current tile Y coordinate.
	 */
	getTileY(): number {
		return Math.floor(this.position.y / this.tileSize);
	}

	/**
	 * Set position directly by tile coordinates.
	 */
	setTilePosition(tileX: number, tileY: number): void {
		this.position.x = tileX * this.tileSize;
		this.position.y = tileY * this.tileSize;
		this.targetPos = { ...this.position };
		this.startPos = { ...this.position };
		this.isMoving = false;
		this.moveProgress = 0;
	}

	/**
	 * Handle input and update movement.
	 * @param dt Delta time in seconds.
	 * @param input Current frame input.
	 */
	handleInput(dt: number, input: FrameInput): void {
		const { held } = input;

		// If not moving, check for new movement input
		if (!this.isMoving) {
			let dx = 0;
			let dy = 0;

			if (held[Action.Up]) {
				dy = -1;
				this.facing = Direction.Up;
			} else if (held[Action.Down]) {
				dy = 1;
				this.facing = Direction.Down;
			} else if (held[Action.Left]) {
				dx = -1;
				this.facing = Direction.Left;
			} else if (held[Action.Right]) {
				dx = 1;
				this.facing = Direction.Right;
			}

			if (dx !== 0 || dy !== 0) {
				this.tryMove(dx, dy);
			}
		}

		// Continue movement if in progress
		if (this.isMoving) {
			this.updateMovement(dt);
		}
	}

	/**
	 * Attempt to move by the specified tile delta.
	 * Checks collision before starting movement.
	 */
	private tryMove(dx: number, dy: number): void {
		const currentTileX = this.getTileX();
		const currentTileY = this.getTileY();
		const targetTileX = currentTileX + dx;
		const targetTileY = currentTileY + dy;

		// Check collision if checker is set
		if (this.collisionChecker && this.collisionChecker(targetTileX, targetTileY)) {
			return; // Blocked, don't move
		}

		// Start movement
		this.startPos = { ...this.position };
		this.targetPos = {
			x: targetTileX * this.tileSize,
			y: targetTileY * this.tileSize,
		};
		this.isMoving = true;
		this.moveProgress = 0;
	}

	/**
	 * Update movement interpolation.
	 */
	private updateMovement(dt: number): void {
		// Calculate progress based on speed
		const distance = this.tileSize;
		const progressPerSecond = this.moveSpeed / distance;
		this.moveProgress += progressPerSecond * dt;

		if (this.moveProgress >= 1) {
			// Arrived at target
			this.position.x = this.targetPos.x;
			this.position.y = this.targetPos.y;
			this.isMoving = false;
			this.moveProgress = 0;
		} else {
			// Interpolate position
			this.position.x = this.lerp(this.startPos.x, this.targetPos.x, this.moveProgress);
			this.position.y = this.lerp(this.startPos.y, this.targetPos.y, this.moveProgress);
		}
	}

	/**
	 * Linear interpolation helper.
	 */
	private lerp(a: number, b: number, t: number): number {
		return a + (b - a) * t;
	}

	/**
	 * Override update to handle movement.
	 * Note: Call handleInput() separately with input data.
	 */
	update(dt: number): void {
		if (!this.active) return;

		// If moving, continue interpolation even without new input
		if (this.isMoving) {
			this.updateMovement(dt);
		}
	}

	/**
	 * Draw the player with directional indicator.
	 */
	draw(ctx: CanvasRenderingContext2D): void {
		if (!this.visible) return;

		const x = Math.floor(this.position.x);
		const y = Math.floor(this.position.y);

		// Main body (placeholder square)
		ctx.fillStyle = this.color;
		ctx.fillRect(x, y, this.width, this.height);

		// Direction indicator (small triangle showing facing)
		ctx.fillStyle = "#ffffff";
		const cx = x + this.width / 2;
		const cy = y + this.height / 2;
		const size = 4;

		ctx.beginPath();
		switch (this.facing) {
			case Direction.Up:
				ctx.moveTo(cx, y + 2);
				ctx.lineTo(cx - size, y + 2 + size);
				ctx.lineTo(cx + size, y + 2 + size);
				break;
			case Direction.Down:
				ctx.moveTo(cx, y + this.height - 2);
				ctx.lineTo(cx - size, y + this.height - 2 - size);
				ctx.lineTo(cx + size, y + this.height - 2 - size);
				break;
			case Direction.Left:
				ctx.moveTo(x + 2, cy);
				ctx.lineTo(x + 2 + size, cy - size);
				ctx.lineTo(x + 2 + size, cy + size);
				break;
			case Direction.Right:
				ctx.moveTo(x + this.width - 2, cy);
				ctx.lineTo(x + this.width - 2 - size, cy - size);
				ctx.lineTo(x + this.width - 2 - size, cy + size);
				break;
		}
		ctx.closePath();
		ctx.fill();
	}

	/**
	 * Check if the player is currently moving between tiles.
	 */
	isCurrentlyMoving(): boolean {
		return this.isMoving;
	}

	/**
	 * Get the current facing direction.
	 */
	getFacing(): Direction {
		return this.facing;
	}
}
