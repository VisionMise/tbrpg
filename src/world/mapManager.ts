/**
 * Map Manager
 * --------------------------------------
 * Manages the current map, map loading, transitions, and NPCs.
 * Acts as the central controller for world state.
 */
import { TileMap, MapData, TileType } from "./map/tileMap.js";
import { MapDataFile, MapExit, getMapData, MapLayerType } from "./map/mapData.js";
import { NPC, createNPC, NPCMovement } from "../entities/npc.js";
import { Direction } from "../base/baseGameObject.js";

/**
 * Map manager state.
 */
interface MapState {
	/** Current map data. */
	mapData: MapDataFile;
	/** TileMap instance for rendering. */
	tileMap: TileMap;
	/** Active NPCs on the map. */
	npcs: NPC[];
	/** Map exits keyed by "x,y". */
	exits: Map<string, MapExit>;
}

/**
 * Current map state.
 */
let currentMap: MapState | null = null;

/**
 * Pending transition (for async loading).
 */
let pendingTransition: {
	mapId: string;
	spawnX: number;
	spawnY: number;
	facing: Direction;
} | null = null;

/**
 * Player position callback for checking exits.
 */
let onExitCallback: ((exit: MapExit) => void) | null = null;

/**
 * Get the current TileMap.
 */
export function getCurrentTileMap(): TileMap | null {
	return currentMap?.tileMap ?? null;
}

/**
 * Get the current map data.
 */
export function getCurrentMapData(): MapDataFile | null {
	return currentMap?.mapData ?? null;
}

/**
 * Get NPCs on the current map.
 */
export function getCurrentNPCs(): NPC[] {
	return currentMap?.npcs ?? [];
}

/**
 * Set callback for when player hits an exit.
 */
export function setExitCallback(callback: (exit: MapExit) => void): void {
	onExitCallback = callback;
}

/**
 * Load a map by ID.
 */
export function loadMap(mapId: string, spawnX?: number, spawnY?: number): boolean {
	const mapData = getMapData(mapId);
	if (!mapData) {
		console.error(`[MapManager] Map not found: ${mapId}`);
		return false;
	}

	// Convert MapDataFile to TileMap-compatible MapData
	const groundLayer = mapData.layers.find(l => l.type === MapLayerType.Ground);
	if (!groundLayer) {
		console.error(`[MapManager] Map has no ground layer: ${mapId}`);
		return false;
	}

	const tileMapData: MapData = {
		width: mapData.width,
		height: mapData.height,
		tileSize: mapData.tileSize,
		layers: mapData.layers.map(l => l.data),
		name: mapData.name,
	};

	const tileMap = new TileMap(tileMapData);

	// Build exit lookup
	const exits = new Map<string, MapExit>();
	for (const exit of (mapData.exits ?? [])) {
		exits.set(`${exit.x},${exit.y}`, exit);
	}

	// Create NPCs
	const npcs: NPC[] = [];
	for (const spawn of (mapData.npcs ?? [])) {
		const npc = createNPC(spawn.npcId, spawn.x, spawn.y);
		if (npc) {
			// Set facing
			if (spawn.facing) {
				const dirMap: Record<string, Direction> = {
					up: Direction.Up,
					down: Direction.Down,
					left: Direction.Left,
					right: Direction.Right,
				};
				npc.setFacing(dirMap[spawn.facing] ?? Direction.Down);
			}

			// Set movement pattern
			if (spawn.movement) {
				const movementMap: Record<string, NPCMovement> = {
					static: NPCMovement.Static,
					random: NPCMovement.Random,
					patrol: NPCMovement.Patrol,
				};
				npc.setMovement(
					movementMap[spawn.movement] ?? NPCMovement.Static,
					spawn.waypoints
				);
			}

			// Set collision checker
			npc.setCollisionChecker((tx, ty) => {
				if (tileMap.isSolid(tx, ty)) return true;
				// Also check other NPCs
				for (const other of npcs) {
					if (other !== npc && other.getTileX() === tx && other.getTileY() === ty) {
						return true;
					}
				}
				return false;
			});

			npcs.push(npc);
		}
	}

	// Set current map
	currentMap = {
		mapData,
		tileMap,
		npcs,
		exits,
	};

	console.log(`[MapManager] Loaded map: ${mapId} (${mapData.width}x${mapData.height})`);
	return true;
}

/**
 * Unload current map.
 */
export function unloadMap(): void {
	currentMap = null;
}

/**
 * Update all map entities.
 */
export function updateMap(dt: number): void {
	if (!currentMap) return;

	for (const npc of currentMap.npcs) {
		npc.update(dt);
	}
}

/**
 * Render map (tile layer only - NPCs rendered separately).
 */
export function renderMap(
	ctx: CanvasRenderingContext2D,
	cameraX: number,
	cameraY: number,
	viewWidth: number,
	viewHeight: number
): void {
	if (!currentMap) return;
	currentMap.tileMap.render(ctx, cameraX, cameraY, viewWidth, viewHeight);
}

/**
 * Render NPCs.
 */
export function renderNPCs(ctx: CanvasRenderingContext2D, cameraX: number, cameraY: number): void {
	if (!currentMap) return;

	ctx.save();
	ctx.translate(-cameraX, -cameraY);
	for (const npc of currentMap.npcs) {
		npc.draw(ctx);
	}
	ctx.restore();
}

/**
 * Check if a tile is solid.
 */
export function isSolid(tx: number, ty: number): boolean {
	if (!currentMap) return true;
	if (currentMap.tileMap.isSolid(tx, ty)) return true;

	// Check NPCs
	for (const npc of currentMap.npcs) {
		if (npc.solid && npc.getTileX() === tx && npc.getTileY() === ty) {
			return true;
		}
	}

	return false;
}

/**
 * Check if player is on an exit tile.
 */
export function checkExit(playerTileX: number, playerTileY: number): MapExit | null {
	if (!currentMap) return null;
	return currentMap.exits.get(`${playerTileX},${playerTileY}`) ?? null;
}

/**
 * Get NPC at a tile position.
 */
export function getNPCAt(tx: number, ty: number): NPC | null {
	if (!currentMap) return null;
	for (const npc of currentMap.npcs) {
		if (npc.getTileX() === tx && npc.getTileY() === ty) {
			return npc;
		}
	}
	return null;
}

/**
 * Get NPC in front of a position (based on facing direction).
 */
export function getNPCInFront(tx: number, ty: number, facing: Direction): NPC | null {
	let targetX = tx;
	let targetY = ty;

	switch (facing) {
		case Direction.Up: targetY--; break;
		case Direction.Down: targetY++; break;
		case Direction.Left: targetX--; break;
		case Direction.Right: targetX++; break;
	}

	return getNPCAt(targetX, targetY);
}

/**
 * Get encounter rate for current map.
 */
export function getEncounterRate(): number {
	return currentMap?.mapData.encounterRate ?? 0;
}

/**
 * Get BGM track for current map.
 */
export function getMapBGM(): string | null {
	return currentMap?.mapData.bgm ?? null;
}

/**
 * Trigger a map transition.
 */
export function triggerTransition(exit: MapExit): {
	mapId: string;
	spawnX: number;
	spawnY: number;
	facing: Direction;
} {
	const facingMap: Record<string, Direction> = {
		up: Direction.Up,
		down: Direction.Down,
		left: Direction.Left,
		right: Direction.Right,
	};

	return {
		mapId: exit.targetMap,
		spawnX: exit.targetX,
		spawnY: exit.targetY,
		facing: facingMap[exit.targetFacing ?? "down"] ?? Direction.Down,
	};
}
