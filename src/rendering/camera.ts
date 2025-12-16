/**
 * Camera System
 * --------------------------------------
 * Handles viewport scrolling and following targets in the game world.
 * Supports smooth following with optional deadzone, and boundary clamping
 * to keep the camera within map bounds.
 *
 * Usage:
 *  1. Create a camera with viewport dimensions.
 *  2. Call `follow(target)` to track a position.
 *  3. Call `update(dt)` each frame for smooth movement.
 *  4. Use `x` and `y` when rendering to offset world coordinates.
 */
import type { AABB, Vec2 } from "../base/baseGameObject.js";

/**
 * Camera configuration options.
 */
export interface CameraConfig {
	/** Viewport width in pixels. */
	viewWidth: number;
	/** Viewport height in pixels. */
	viewHeight: number;
	/** Smoothing factor for following (0 = instant, 1 = never catches up). */
	smoothing?: number;
	/** Deadzone rectangle around target where camera doesn't move. */
	deadzone?: { width: number; height: number };
}

/**
 * Target that the camera can follow.
 */
export interface CameraTarget {
	position: Vec2;
	width?: number;
	height?: number;
}

/**
 * Camera class for viewport management.
 */
export class Camera {
	/** Current camera X position (top-left of viewport in world coords). */
	public x = 0;
	/** Current camera Y position (top-left of viewport in world coords). */
	public y = 0;

	/** Viewport width in pixels. */
	public readonly viewWidth: number;
	/** Viewport height in pixels. */
	public readonly viewHeight: number;

	/** Smoothing factor (lower = faster following). */
	private smoothing: number;

	/** Optional deadzone dimensions. */
	private deadzone: { width: number; height: number } | null;

	/** Current follow target (null = manual positioning). */
	private target: CameraTarget | null = null;

	/** World bounds for clamping. */
	private bounds: AABB | null = null;

	/**
	 * Create a new camera.
	 * @param config Camera configuration.
	 */
	constructor(config: CameraConfig) {
		this.viewWidth = config.viewWidth;
		this.viewHeight = config.viewHeight;
		this.smoothing = config.smoothing ?? 0.1;
		this.deadzone = config.deadzone ?? null;
	}

	/**
	 * Set the target to follow.
	 * @param target Object with position (and optional size for centering).
	 */
	follow(target: CameraTarget | null): void {
		this.target = target;
		if (target) {
			// Snap immediately on first follow
			this.centerOn(target);
		}
	}

	/**
	 * Set world bounds for camera clamping.
	 * @param bounds AABB representing the world/map boundaries.
	 */
	setBounds(bounds: AABB | null): void {
		this.bounds = bounds;
	}

	/**
	 * Set smoothing factor.
	 * @param smoothing Value between 0 (instant) and 1 (infinite).
	 */
	setSmoothing(smoothing: number): void {
		this.smoothing = Math.max(0, Math.min(0.99, smoothing));
	}

	/**
	 * Center the camera immediately on a target or position.
	 */
	centerOn(target: CameraTarget | Vec2): void {
		let targetX: number;
		let targetY: number;

		if ("position" in target) {
			// It's a CameraTarget
			const halfTargetW = (target.width ?? 0) / 2;
			const halfTargetH = (target.height ?? 0) / 2;
			targetX = target.position.x + halfTargetW - this.viewWidth / 2;
			targetY = target.position.y + halfTargetH - this.viewHeight / 2;
		} else {
			// It's a Vec2
			targetX = target.x - this.viewWidth / 2;
			targetY = target.y - this.viewHeight / 2;
		}

		this.x = targetX;
		this.y = targetY;
		this.clampToBounds();
	}

	/**
	 * Update camera position (call each frame).
	 * @param dt Delta time in seconds.
	 */
	update(dt: number): void {
		if (!this.target) return;

		// Calculate target center
		const halfTargetW = (this.target.width ?? 0) / 2;
		const halfTargetH = (this.target.height ?? 0) / 2;
		const targetCenterX = this.target.position.x + halfTargetW;
		const targetCenterY = this.target.position.y + halfTargetH;

		// Desired camera position (centered on target)
		let desiredX = targetCenterX - this.viewWidth / 2;
		let desiredY = targetCenterY - this.viewHeight / 2;

		// Apply deadzone if configured
		if (this.deadzone) {
			const halfDzW = this.deadzone.width / 2;
			const halfDzH = this.deadzone.height / 2;
			const cameraCenterX = this.x + this.viewWidth / 2;
			const cameraCenterY = this.y + this.viewHeight / 2;

			// Only move if target is outside deadzone
			if (Math.abs(targetCenterX - cameraCenterX) <= halfDzW) {
				desiredX = this.x; // Keep current X
			}
			if (Math.abs(targetCenterY - cameraCenterY) <= halfDzH) {
				desiredY = this.y; // Keep current Y
			}
		}

		// Smooth interpolation
		const lerpFactor = 1 - Math.pow(this.smoothing, dt * 60);
		this.x = this.lerp(this.x, desiredX, lerpFactor);
		this.y = this.lerp(this.y, desiredY, lerpFactor);

		// Clamp to bounds
		this.clampToBounds();
	}

	/**
	 * Clamp camera position to world bounds.
	 */
	private clampToBounds(): void {
		if (!this.bounds) return;

		// Calculate max camera position
		const maxX = Math.max(0, this.bounds.width - this.viewWidth);
		const maxY = Math.max(0, this.bounds.height - this.viewHeight);

		this.x = Math.max(this.bounds.x, Math.min(maxX, this.x));
		this.y = Math.max(this.bounds.y, Math.min(maxY, this.y));
	}

	/**
	 * Linear interpolation helper.
	 */
	private lerp(a: number, b: number, t: number): number {
		return a + (b - a) * t;
	}

	/**
	 * Convert world coordinates to screen coordinates.
	 * @param worldX World X position.
	 * @param worldY World Y position.
	 */
	worldToScreen(worldX: number, worldY: number): Vec2 {
		return {
			x: worldX - this.x,
			y: worldY - this.y,
		};
	}

	/**
	 * Convert screen coordinates to world coordinates.
	 * @param screenX Screen X position.
	 * @param screenY Screen Y position.
	 */
	screenToWorld(screenX: number, screenY: number): Vec2 {
		return {
			x: screenX + this.x,
			y: screenY + this.y,
		};
	}

	/**
	 * Check if a world-space AABB is visible in the viewport.
	 * @param aabb World-space bounding box.
	 */
	isVisible(aabb: AABB): boolean {
		return (
			aabb.x + aabb.width > this.x &&
			aabb.x < this.x + this.viewWidth &&
			aabb.y + aabb.height > this.y &&
			aabb.y < this.y + this.viewHeight
		);
	}

	/**
	 * Get the viewport as an AABB in world coordinates.
	 */
	getViewport(): AABB {
		return {
			x: this.x,
			y: this.y,
			width: this.viewWidth,
			height: this.viewHeight,
		};
	}

	/**
	 * Shake the camera (for effects).
	 * Note: This is a simple implementation; enhance for production.
	 * @param intensity Maximum pixel offset.
	 * @param duration Duration in seconds.
	 */
	private shakeOffset = { x: 0, y: 0 };
	private shakeTimer = 0;
	private shakeIntensity = 0;

	shake(intensity: number, duration: number): void {
		this.shakeIntensity = intensity;
		this.shakeTimer = duration;
	}

	/**
	 * Update shake effect (call from update).
	 */
	private updateShake(dt: number): void {
		if (this.shakeTimer > 0) {
			this.shakeTimer -= dt;
			this.shakeOffset.x = (Math.random() - 0.5) * 2 * this.shakeIntensity;
			this.shakeOffset.y = (Math.random() - 0.5) * 2 * this.shakeIntensity;
		} else {
			this.shakeOffset.x = 0;
			this.shakeOffset.y = 0;
		}
	}

	/**
	 * Get final render offset (includes shake).
	 */
	getRenderOffset(): Vec2 {
		return {
			x: Math.floor(this.x + this.shakeOffset.x),
			y: Math.floor(this.y + this.shakeOffset.y),
		};
	}
}
