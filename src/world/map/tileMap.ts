/**
 * TileMap System
 * --------------------------------------
 * Handles loading, storing, and rendering tile-based maps.
 * Maps are defined as 2D arrays of tile indices, with a tileset
 * defining which tiles are solid/walkable and their appearance.
 *
 * Map Data Format:
 * {
 *   width: number,        // Width in tiles
 *   height: number,       // Height in tiles
 *   tileSize: number,     // Pixels per tile (default 16)
 *   layers: number[][],   // Array of tile layers (bottom to top)
 *   collision: number[],  // Flat array of collision flags (1 = solid)
 * }
 */
import type { AABB } from "../../base/baseGameObject.js";

/**
 * Tile type enumeration for common tile behaviors.
 */
export enum TileType {
	Empty = 0,
	Floor = 1,
	Wall = 2,
	Water = 3,
	Grass = 4,
	Path = 5,
}

/**
 * Color palette for placeholder tile rendering.
 * Maps TileType to fill color.
 */
const TILE_COLORS: Record<number, string> = {
	[TileType.Empty]: "#0b0e1a",
	[TileType.Floor]: "#1a1a2e",
	[TileType.Wall]: "#4a4a5e",
	[TileType.Water]: "#1e3a5f",
	[TileType.Grass]: "#1a3d1a",
	[TileType.Path]: "#3d3020",
};

/**
 * Which tiles are solid (block movement).
 */
const SOLID_TILES = new Set<number>([
	TileType.Wall,
	TileType.Water,
]);

/**
 * Map data structure for serialization.
 */
export interface MapData {
	/** Map width in tiles. */
	width: number;
	/** Map height in tiles. */
	height: number;
	/** Tile size in pixels (default 16). */
	tileSize?: number;
	/** Tile layers from bottom to top. Each layer is a flat array. */
	layers: number[][];
	/** Optional collision override (flat array). */
	collision?: number[];
	/** Map name for identification. */
	name?: string;
}

/**
 * TileMap class for managing tile-based levels.
 */
export class TileMap {
	/** Map width in tiles. */
	public readonly width: number;
	/** Map height in tiles. */
	public readonly height: number;
	/** Tile size in pixels. */
	public readonly tileSize: number;
	/** Map name. */
	public readonly name: string;

	/** Tile layers (bottom to top). */
	private layers: number[][];
	/** Collision data (flattened). */
	private collision: number[];

	/**
	 * Create a TileMap from map data.
	 */
	constructor(data: MapData) {
		this.width = data.width;
		this.height = data.height;
		this.tileSize = data.tileSize ?? 16;
		this.name = data.name ?? "Unnamed";
		this.layers = data.layers;

		// Initialize collision from data or derive from tile types
		if (data.collision) {
			this.collision = data.collision;
		} else {
			this.collision = this.deriveCollision();
		}
	}

	/**
	 * Derive collision data from the bottom layer's tile types.
	 */
	private deriveCollision(): number[] {
		const baseLayer = this.layers[0] || [];
		return baseLayer.map(tile => SOLID_TILES.has(tile) ? 1 : 0);
	}

	/**
	 * Get tile index from a layer at the specified position.
	 * @param layerIndex Layer index (0 = bottom).
	 * @param tileX Tile X coordinate.
	 * @param tileY Tile Y coordinate.
	 * @returns Tile type/index, or 0 if out of bounds.
	 */
	getTile(layerIndex: number, tileX: number, tileY: number): number {
		if (tileX < 0 || tileX >= this.width || tileY < 0 || tileY >= this.height) {
			return TileType.Empty;
		}
		const layer = this.layers[layerIndex];
		if (!layer) return TileType.Empty;
		return layer[tileY * this.width + tileX] ?? TileType.Empty;
	}

	/**
	 * Set a tile in a layer.
	 * @param layerIndex Layer index.
	 * @param tileX Tile X coordinate.
	 * @param tileY Tile Y coordinate.
	 * @param tileType New tile type/index.
	 */
	setTile(layerIndex: number, tileX: number, tileY: number, tileType: number): void {
		if (tileX < 0 || tileX >= this.width || tileY < 0 || tileY >= this.height) {
			return;
		}
		const layer = this.layers[layerIndex];
		if (!layer) return;
		layer[tileY * this.width + tileX] = tileType;
	}

	/**
	 * Check if a tile is solid (blocks movement).
	 * @param tileX Tile X coordinate.
	 * @param tileY Tile Y coordinate.
	 * @returns True if the tile is solid.
	 */
	isSolid(tileX: number, tileY: number): boolean {
		// Out of bounds is solid
		if (tileX < 0 || tileX >= this.width || tileY < 0 || tileY >= this.height) {
			return true;
		}
		return this.collision[tileY * this.width + tileX] === 1;
	}

	/**
	 * Get the tile type at a specific position (from base layer).
	 * @param tileX Tile X coordinate.
	 * @param tileY Tile Y coordinate.
	 * @returns TileType at the position.
	 */
	getTileAt(tileX: number, tileY: number): TileType {
		return this.getTile(0, tileX, tileY) as TileType;
	}

	/**
	 * Get world pixel bounds of the map.
	 */
	getBounds(): AABB {
		return {
			x: 0,
			y: 0,
			width: this.width * this.tileSize,
			height: this.height * this.tileSize,
		};
	}

	/**
	 * Convert world pixel position to tile coordinates.
	 */
	worldToTile(worldX: number, worldY: number): { x: number; y: number } {
		return {
			x: Math.floor(worldX / this.tileSize),
			y: Math.floor(worldY / this.tileSize),
		};
	}

	/**
	 * Convert tile coordinates to world pixel position (top-left corner).
	 */
	tileToWorld(tileX: number, tileY: number): { x: number; y: number } {
		return {
			x: tileX * this.tileSize,
			y: tileY * this.tileSize,
		};
	}

	/**
	 * Render visible tiles within the viewport.
	 * @param ctx Canvas 2D context.
	 * @param cameraX Camera X offset in world pixels.
	 * @param cameraY Camera Y offset in world pixels.
	 * @param viewWidth Viewport width in pixels.
	 * @param viewHeight Viewport height in pixels.
	 */
	render(
		ctx: CanvasRenderingContext2D,
		cameraX: number,
		cameraY: number,
		viewWidth: number,
		viewHeight: number
	): void {
		// Calculate visible tile range
		const startTileX = Math.max(0, Math.floor(cameraX / this.tileSize));
		const startTileY = Math.max(0, Math.floor(cameraY / this.tileSize));
		const endTileX = Math.min(this.width, Math.ceil((cameraX + viewWidth) / this.tileSize));
		const endTileY = Math.min(this.height, Math.ceil((cameraY + viewHeight) / this.tileSize));

		// Render each layer
		for (let layerIdx = 0; layerIdx < this.layers.length; layerIdx++) {
			for (let ty = startTileY; ty < endTileY; ty++) {
				for (let tx = startTileX; tx < endTileX; tx++) {
					const tileType = this.getTile(layerIdx, tx, ty);
					if (tileType === TileType.Empty && layerIdx > 0) continue; // Skip empty tiles on upper layers

					const screenX = tx * this.tileSize - cameraX;
					const screenY = ty * this.tileSize - cameraY;

					this.renderTile(ctx, tileType, screenX, screenY);
				}
			}
		}
	}

	/**
	 * Render a single tile (placeholder colored rectangle).
	 */
	private renderTile(ctx: CanvasRenderingContext2D, tileType: number, x: number, y: number): void {
		const color = TILE_COLORS[tileType] ?? TILE_COLORS[TileType.Empty];
		ctx.fillStyle = color;
		ctx.fillRect(Math.floor(x), Math.floor(y), this.tileSize, this.tileSize);

		// Draw subtle grid lines
		ctx.strokeStyle = "#ffffff08";
		ctx.lineWidth = 1;
		ctx.strokeRect(Math.floor(x), Math.floor(y), this.tileSize, this.tileSize);
	}

	/**
	 * Get number of layers.
	 */
	getLayerCount(): number {
		return this.layers.length;
	}

	/**
	 * Export map data for serialization.
	 */
	toJSON(): MapData {
		return {
			name: this.name,
			width: this.width,
			height: this.height,
			tileSize: this.tileSize,
			layers: this.layers,
			collision: this.collision,
		};
	}
}

/**
 * Create a simple test map for development.
 */
export function createTestMap(): TileMap {
	const width = 30;
	const height = 20;

	// Create base layer with grass and some walls
	const baseLayer: number[] = [];
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			// Border walls
			if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
				baseLayer.push(TileType.Wall);
			}
			// Some interior structures
			else if ((x === 10 && y >= 5 && y <= 10) || (y === 10 && x >= 5 && x <= 15)) {
				baseLayer.push(TileType.Wall);
			}
			// Water pond
			else if (x >= 20 && x <= 25 && y >= 5 && y <= 8) {
				baseLayer.push(TileType.Water);
			}
			// Path
			else if (y === 12 || x === 15) {
				baseLayer.push(TileType.Path);
			}
			// Default grass
			else {
				baseLayer.push(TileType.Grass);
			}
		}
	}

	return new TileMap({
		name: "Test Map",
		width,
		height,
		tileSize: 16,
		layers: [baseLayer],
	});
}
