/**
 * Map Data Format
 * --------------------------------------
 * JSON-serializable map data structures for tile-based levels.
 * Maps can be saved to files or embedded in code.
 */
import { TileType } from "./tileMap.js";

/**
 * Map layer types for different rendering orders.
 */
export enum MapLayerType {
	Ground = "ground",     // Base terrain layer
	Overlay = "overlay",   // Above ground, below entities (paths, bridges)
	Collision = "collision", // Non-rendered collision layer
	Events = "events",     // Event triggers, spawn points
}

/**
 * Map layer data.
 */
export interface MapLayer {
	/** Layer name for identification. */
	name: string;
	/** Layer type. */
	type: MapLayerType;
	/** Flat array of tile indices (width × height). */
	data: number[];
	/** Visibility (false = don't render). */
	visible?: boolean;
}

/**
 * Map event/trigger definition.
 */
export interface MapEvent {
	/** Unique event ID. */
	id: string;
	/** Event type. */
	type: "door" | "npc" | "chest" | "save_point" | "script";
	/** Tile X position. */
	x: number;
	/** Tile Y position. */
	y: number;
	/** Event-specific properties. */
	properties: Record<string, any>;
}

/**
 * NPC spawn definition for a map.
 */
export interface NPCSpawn {
	/** NPC ID for lookup. */
	npcId: string;
	/** Tile X position. */
	x: number;
	/** Tile Y position. */
	y: number;
	/** Initial facing direction. */
	facing?: "up" | "down" | "left" | "right";
	/** Movement pattern. */
	movement?: "static" | "random" | "patrol";
	/** Patrol waypoints (for patrol movement). */
	waypoints?: Array<{ x: number; y: number }>;
}

/**
 * Map exit/door definition.
 */
export interface MapExit {
	/** Source tile X. */
	x: number;
	/** Source tile Y. */
	y: number;
	/** Target map ID. */
	targetMap: string;
	/** Target spawn X (tile). */
	targetX: number;
	/** Target spawn Y (tile). */
	targetY: number;
	/** Target facing direction. */
	targetFacing?: "up" | "down" | "left" | "right";
}

/**
 * Complete map data structure.
 */
export interface MapDataFile {
	/** Map identifier. */
	id: string;
	/** Display name. */
	name: string;
	/** Map width in tiles. */
	width: number;
	/** Map height in tiles. */
	height: number;
	/** Tile size in pixels. */
	tileSize: number;
	/** Tileset ID for rendering. */
	tileset: string;
	/** Map layers (bottom to top). */
	layers: MapLayer[];
	/** Map events. */
	events?: MapEvent[];
	/** NPC spawns. */
	npcs?: NPCSpawn[];
	/** Map exits/doors. */
	exits?: MapExit[];
	/** Background music track ID. */
	bgm?: string;
	/** Encounter rate (0 = no encounters). */
	encounterRate?: number;
	/** Enemy group IDs for random encounters. */
	encounterGroups?: string[];
	/** Map properties/flags. */
	properties?: Record<string, any>;
}

/**
 * Create an empty map data structure.
 */
export function createEmptyMap(
	id: string,
	name: string,
	width: number,
	height: number,
	tileSize = 16
): MapDataFile {
	const size = width * height;
	return {
		id,
		name,
		width,
		height,
		tileSize,
		tileset: "default",
		layers: [
			{
				name: "ground",
				type: MapLayerType.Ground,
				data: new Array(size).fill(TileType.Grass),
			},
		],
		events: [],
		npcs: [],
		exits: [],
	};
}

/**
 * Fill a rectangular region in a layer with a tile type.
 */
export function fillRegion(
	layer: MapLayer,
	mapWidth: number,
	x: number,
	y: number,
	w: number,
	h: number,
	tileType: number
): void {
	for (let ty = y; ty < y + h; ty++) {
		for (let tx = x; tx < x + w; tx++) {
			const index = ty * mapWidth + tx;
			if (index >= 0 && index < layer.data.length) {
				layer.data[index] = tileType;
			}
		}
	}
}

/**
 * Set a single tile in a layer.
 */
export function setTile(
	layer: MapLayer,
	mapWidth: number,
	x: number,
	y: number,
	tileType: number
): void {
	const index = y * mapWidth + x;
	if (index >= 0 && index < layer.data.length) {
		layer.data[index] = tileType;
	}
}

// ============================================================
// Built-in Maps
// ============================================================

/**
 * Create the starter town map.
 */
export function createStarterTown(): MapDataFile {
	const map = createEmptyMap("starter_town", "Starter Village", 30, 20, 16);

	const ground = map.layers[0];

	// Fill with grass
	fillRegion(ground, map.width, 0, 0, 30, 20, TileType.Grass);

	// Add path through town
	fillRegion(ground, map.width, 0, 9, 30, 2, TileType.Path);
	fillRegion(ground, map.width, 14, 4, 2, 16, TileType.Path);

	// Add walls around the edges
	fillRegion(ground, map.width, 0, 0, 30, 1, TileType.Wall);
	fillRegion(ground, map.width, 0, 19, 30, 1, TileType.Wall);
	fillRegion(ground, map.width, 0, 0, 1, 20, TileType.Wall);
	fillRegion(ground, map.width, 29, 0, 1, 20, TileType.Wall);

	// Add some buildings (wall tiles as placeholders)
	// Item shop
	fillRegion(ground, map.width, 3, 3, 5, 4, TileType.Wall);
	// Weapon shop
	fillRegion(ground, map.width, 22, 3, 5, 4, TileType.Wall);
	// Inn
	fillRegion(ground, map.width, 3, 13, 5, 4, TileType.Wall);

	// Add water (fountain)
	fillRegion(ground, map.width, 13, 13, 4, 3, TileType.Water);

	// Map exits
	map.exits = [
		{
			x: 0,
			y: 9,
			targetMap: "overworld",
			targetX: 28,
			targetY: 10,
			targetFacing: "left",
		},
		{
			x: 0,
			y: 10,
			targetMap: "overworld",
			targetX: 28,
			targetY: 11,
			targetFacing: "left",
		},
	];

	// NPCs
	map.npcs = [
		{
			npcId: "villager_1",
			x: 10,
			y: 5,
			facing: "down",
			movement: "random",
		},
		{
			npcId: "shopkeeper",
			x: 5,
			y: 4,
			facing: "down",
			movement: "static",
		},
		{
			npcId: "innkeeper",
			x: 5,
			y: 14,
			facing: "down",
			movement: "static",
		},
	];

	// Music
	map.bgm = "town";
	map.encounterRate = 0; // No encounters in town

	return map;
}

/**
 * Create the main overworld map.
 */
export function createOverworld(): MapDataFile {
	const map = createEmptyMap("overworld", "World Map", 40, 30, 16);

	const ground = map.layers[0];

	// Fill with grass
	fillRegion(ground, map.width, 0, 0, 40, 30, TileType.Grass);

	// Add some paths
	fillRegion(ground, map.width, 0, 10, 40, 2, TileType.Path);
	fillRegion(ground, map.width, 20, 0, 2, 30, TileType.Path);

	// Add water (rivers/lakes)
	fillRegion(ground, map.width, 0, 20, 15, 3, TileType.Water);
	fillRegion(ground, map.width, 30, 5, 5, 8, TileType.Water);

	// Add walls (mountains)
	fillRegion(ground, map.width, 0, 0, 40, 1, TileType.Wall);
	fillRegion(ground, map.width, 0, 29, 40, 1, TileType.Wall);
	fillRegion(ground, map.width, 0, 0, 1, 30, TileType.Wall);
	fillRegion(ground, map.width, 39, 0, 1, 30, TileType.Wall);

	// Mountain range
	fillRegion(ground, map.width, 5, 1, 8, 6, TileType.Wall);

	// Map exits
	map.exits = [
		{
			x: 29,
			y: 10,
			targetMap: "starter_town",
			targetX: 1,
			targetY: 9,
			targetFacing: "right",
		},
		{
			x: 29,
			y: 11,
			targetMap: "starter_town",
			targetX: 1,
			targetY: 10,
			targetFacing: "right",
		},
	];

	// Music
	map.bgm = "field";
	map.encounterRate = 0.05;
	map.encounterGroups = ["field_easy"];

	return map;
}

/**
 * Map registry - all available maps.
 */
export const MAP_REGISTRY: Record<string, () => MapDataFile> = {
	starter_town: createStarterTown,
	overworld: createOverworld,
};

/**
 * Get a map by ID.
 */
export function getMapData(mapId: string): MapDataFile | null {
	const factory = MAP_REGISTRY[mapId];
	if (!factory) return null;
	return factory();
}
