/**
 * Base Game Object
 * --------------------------------------
 * Abstract base class for all entities that participate in the game world.
 * Provides common properties (position, velocity, dimensions) and the
 * standard update/draw lifecycle methods.
 *
 * Usage:
 *  - Extend this class for players, enemies, NPCs, projectiles, etc.
 *  - Override `update(dt)` for custom movement/behavior logic.
 *  - Override `draw(ctx)` for custom rendering (sprites, animations).
 *
 * The base implementation provides simple physics (velocity-based movement)
 * and a placeholder rectangle draw for rapid prototyping.
 */
import type { GameObject } from "../types.js";

/**
 * 2D vector for position and velocity.
 */
export interface Vec2 {
	x: number;
	y: number;
}

/**
 * Axis-Aligned Bounding Box for collision detection.
 */
export interface AABB {
	x: number;
	y: number;
	width: number;
	height: number;
}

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
 * Abstract base class for game entities.
 * Implements `GameObject` interface with sensible defaults.
 */
export abstract class BaseGameObject implements GameObject {
	/** World position (top-left corner) in virtual pixels. */
	public position: Vec2 = { x: 0, y: 0 };

	/** Velocity in pixels per second. */
	public velocity: Vec2 = { x: 0, y: 0 };

	/** Width in virtual pixels (for collision and default draw). */
	public width = 16;

	/** Height in virtual pixels (for collision and default draw). */
	public height = 16;

	/** Fill color for the default placeholder draw. */
	public color = "#ffffff";

	/** Whether this object is active and should update/draw. */
	public active = true;

	/** Whether this object is visible (still updates if active). */
	public visible = true;

	/** Optional sprite image reference (null = use placeholder rect). */
	protected sprite: HTMLImageElement | null = null;

	/** Sprite source rectangle (for sprite sheets). */
	protected spriteRect: AABB | null = null;

	/**
	 * Create a new game object at the specified position.
	 * @param x Initial X position in virtual pixels.
	 * @param y Initial Y position in virtual pixels.
	 * @param width Width in virtual pixels.
	 * @param height Height in virtual pixels.
	 */
	constructor(x = 0, y = 0, width = 16, height = 16) {
		this.position.x = x;
		this.position.y = y;
		this.width = width;
		this.height = height;
	}

	/**
	 * Update object logic each frame.
	 * Default implementation applies velocity to position.
	 * @param dt Delta time in seconds.
	 */
	update(dt: number): void {
		if (!this.active) return;

		// Simple Euler integration
		this.position.x += this.velocity.x * dt;
		this.position.y += this.velocity.y * dt;
	}

	/**
	 * Draw the object to the canvas.
	 * Default implementation draws a colored rectangle or sprite if set.
	 * @param ctx Canvas 2D rendering context.
	 */
	draw(ctx: CanvasRenderingContext2D): void {
		if (!this.visible) return;

		if (this.sprite) {
			// Draw sprite (or portion from sprite sheet)
			if (this.spriteRect) {
				ctx.drawImage(
					this.sprite,
					this.spriteRect.x,
					this.spriteRect.y,
					this.spriteRect.width,
					this.spriteRect.height,
					Math.floor(this.position.x),
					Math.floor(this.position.y),
					this.width,
					this.height
				);
			} else {
				ctx.drawImage(
					this.sprite,
					Math.floor(this.position.x),
					Math.floor(this.position.y),
					this.width,
					this.height
				);
			}
		} else {
			// Placeholder: colored rectangle
			ctx.fillStyle = this.color;
			ctx.fillRect(
				Math.floor(this.position.x),
				Math.floor(this.position.y),
				this.width,
				this.height
			);
		}
	}

	/**
	 * Get the axis-aligned bounding box for collision detection.
	 */
	getBounds(): AABB {
		return {
			x: this.position.x,
			y: this.position.y,
			width: this.width,
			height: this.height,
		};
	}

	/**
	 * Check if this object's bounds intersect with another AABB.
	 * @param other The other bounding box to check against.
	 */
	intersects(other: AABB): boolean {
		const a = this.getBounds();
		return (
			a.x < other.x + other.width &&
			a.x + a.width > other.x &&
			a.y < other.y + other.height &&
			a.y + a.height > other.y
		);
	}

	/**
	 * Check if this object intersects with another BaseGameObject.
	 * @param other The other game object to check against.
	 */
	intersectsObject(other: BaseGameObject): boolean {
		return this.intersects(other.getBounds());
	}

	/**
	 * Set the sprite image for this object.
	 * Pass null to revert to placeholder rectangle.
	 * @param img The HTMLImageElement to use as sprite.
	 * @param srcRect Optional source rectangle for sprite sheets.
	 */
	setSprite(img: HTMLImageElement | null, srcRect?: AABB): void {
		this.sprite = img;
		this.spriteRect = srcRect || null;
	}

	/**
	 * Set position directly.
	 * @param x New X position.
	 * @param y New Y position.
	 */
	setPosition(x: number, y: number): void {
		this.position.x = x;
		this.position.y = y;
	}

	/**
	 * Set velocity directly.
	 * @param vx New X velocity (pixels/second).
	 * @param vy New Y velocity (pixels/second).
	 */
	setVelocity(vx: number, vy: number): void {
		this.velocity.x = vx;
		this.velocity.y = vy;
	}

	/**
	 * Get the center point of this object.
	 */
	getCenter(): Vec2 {
		return {
			x: this.position.x + this.width / 2,
			y: this.position.y + this.height / 2,
		};
	}

	/**
	 * Calculate distance to another point.
	 * @param x Target X coordinate.
	 * @param y Target Y coordinate.
	 */
	distanceTo(x: number, y: number): number {
		const center = this.getCenter();
		const dx = x - center.x;
		const dy = y - center.y;
		return Math.sqrt(dx * dx + dy * dy);
	}

	/**
	 * Calculate distance to another game object (center to center).
	 * @param other The other game object.
	 */
	distanceToObject(other: BaseGameObject): number {
		const otherCenter = other.getCenter();
		return this.distanceTo(otherCenter.x, otherCenter.y);
	}
}
