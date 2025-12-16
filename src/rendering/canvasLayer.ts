/**
 * Canvas Layer System
 * --------------------------------------
 * Provides z-ordered rendering layers for organizing draw calls.
 * Standard layers: Background → Entities → Effects → UI
 *
 * Usage:
 *  1. Create a LayerManager for your scene.
 *  2. Add drawables to layers using `add(layerName, drawable)`.
 *  3. Call `renderAll(ctx)` once per frame in your scene's render method.
 *
 * Each layer maintains insertion order, and layers render in z-order
 * (lowest z first). Drawables can be GameObjects, functions, or any
 * object with a `draw(ctx)` method.
 */

/**
 * Anything that can be drawn to a canvas.
 */
export interface Drawable {
	draw(ctx: CanvasRenderingContext2D): void;
}

/**
 * Draw function signature for inline rendering.
 */
export type DrawFunction = (ctx: CanvasRenderingContext2D) => void;

/**
 * Union type for items that can be added to a layer.
 */
export type LayerItem = Drawable | DrawFunction;

/**
 * Configuration for a rendering layer.
 */
export interface LayerConfig {
	/** Unique name for the layer. */
	name: string;
	/** Z-index for render order (lower = drawn first / behind). */
	zIndex: number;
}

/**
 * Standard layer names and z-indices for typical game rendering.
 */
export const STANDARD_LAYERS: LayerConfig[] = [
	{ name: "background", zIndex: 0 },
	{ name: "terrain", zIndex: 10 },
	{ name: "entities", zIndex: 20 },
	{ name: "effects", zIndex: 30 },
	{ name: "ui", zIndex: 100 },
];

/**
 * A single rendering layer containing drawable items.
 */
class RenderLayer {
	public readonly name: string;
	public readonly zIndex: number;
	private items: LayerItem[] = [];

	constructor(config: LayerConfig) {
		this.name = config.name;
		this.zIndex = config.zIndex;
	}

	/**
	 * Add a drawable item to this layer.
	 * @param item Object with draw() method or a draw function.
	 */
	add(item: LayerItem): void {
		this.items.push(item);
	}

	/**
	 * Remove a specific item from this layer.
	 * @param item The item to remove.
	 * @returns True if item was found and removed.
	 */
	remove(item: LayerItem): boolean {
		const idx = this.items.indexOf(item);
		if (idx !== -1) {
			this.items.splice(idx, 1);
			return true;
		}
		return false;
	}

	/**
	 * Clear all items from this layer.
	 */
	clear(): void {
		this.items = [];
	}

	/**
	 * Get the number of items in this layer.
	 */
	get count(): number {
		return this.items.length;
	}

	/**
	 * Render all items in this layer.
	 * @param ctx Canvas 2D rendering context.
	 */
	render(ctx: CanvasRenderingContext2D): void {
		for (const item of this.items) {
			if (typeof item === "function") {
				item(ctx);
			} else {
				item.draw(ctx);
			}
		}
	}
}

/**
 * Manages multiple rendering layers with z-ordering.
 * Scenes create one LayerManager and use it to organize rendering.
 */
export class LayerManager {
	private layers = new Map<string, RenderLayer>();
	private sortedLayers: RenderLayer[] = [];
	private dirty = false;

	/**
	 * Create a LayerManager with the specified layer configs.
	 * @param configs Array of layer configurations. Defaults to STANDARD_LAYERS.
	 */
	constructor(configs: LayerConfig[] = STANDARD_LAYERS) {
		for (const config of configs) {
			this.addLayer(config);
		}
	}

	/**
	 * Add a new layer to the manager.
	 * @param config Layer configuration.
	 */
	addLayer(config: LayerConfig): void {
		if (this.layers.has(config.name)) {
			console.warn(`Layer "${config.name}" already exists, skipping.`);
			return;
		}
		const layer = new RenderLayer(config);
		this.layers.set(config.name, layer);
		this.dirty = true;
	}

	/**
	 * Get a layer by name.
	 * @param name The layer name.
	 * @returns The RenderLayer or undefined if not found.
	 */
	getLayer(name: string): RenderLayer | undefined {
		return this.layers.get(name);
	}

	/**
	 * Add a drawable item to a named layer.
	 * @param layerName The target layer name.
	 * @param item The drawable item or function.
	 * @returns True if added successfully.
	 */
	add(layerName: string, item: LayerItem): boolean {
		const layer = this.layers.get(layerName);
		if (!layer) {
			console.warn(`Layer "${layerName}" not found.`);
			return false;
		}
		layer.add(item);
		return true;
	}

	/**
	 * Remove a drawable item from a named layer.
	 * @param layerName The target layer name.
	 * @param item The item to remove.
	 * @returns True if removed successfully.
	 */
	remove(layerName: string, item: LayerItem): boolean {
		const layer = this.layers.get(layerName);
		if (!layer) return false;
		return layer.remove(item);
	}

	/**
	 * Clear all items from a specific layer.
	 * @param layerName The layer to clear.
	 */
	clearLayer(layerName: string): void {
		const layer = this.layers.get(layerName);
		if (layer) layer.clear();
	}

	/**
	 * Clear all items from all layers.
	 */
	clearAll(): void {
		for (const layer of this.layers.values()) {
			layer.clear();
		}
	}

	/**
	 * Render all layers in z-order (lowest zIndex first).
	 * @param ctx Canvas 2D rendering context.
	 */
	renderAll(ctx: CanvasRenderingContext2D): void {
		// Re-sort if layers were added
		if (this.dirty) {
			this.sortedLayers = Array.from(this.layers.values())
				.sort((a, b) => a.zIndex - b.zIndex);
			this.dirty = false;
		}

		for (const layer of this.sortedLayers) {
			layer.render(ctx);
		}
	}

	/**
	 * Get all layer names.
	 */
	getLayerNames(): string[] {
		return Array.from(this.layers.keys());
	}

	/**
	 * Destroy the layer manager and clear all references.
	 */
	destroy(): void {
		this.clearAll();
		this.layers.clear();
		this.sortedLayers = [];
	}
}

/**
 * Factory function to create a standard LayerManager.
 * Convenience method for scenes that use the default layer setup.
 */
export function createStandardLayers(): LayerManager {
	return new LayerManager(STANDARD_LAYERS);
}
