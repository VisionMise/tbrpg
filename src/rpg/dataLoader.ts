/**
 * Game Data Loader
 * --------------------------------------
 * Loads game configuration from JSON files in web/data/.
 * Provides typed access to items, materials, characters, and other game data.
 */

import type { BaseStats } from "./stats.js";

// ============================================================
// JSON Data Types (matching JSON structure)
// ============================================================

/** Consumable item from JSON. */
export interface ConsumableData {
	id: string;
	name: string;
	description: string;
	rarity: string;
	buyPrice: number;
	stackLimit: number;
	effect: {
		type: string;
		value: number;
		duration?: number;
		stat?: string;
	};
	usableInBattle: boolean;
	usableInField: boolean;
}

/** Weapon template from JSON. */
export interface WeaponTemplateData {
	id: string;
	type: string;
	baseName: string;
	description: string;
	baseStats: Partial<Record<keyof BaseStats, number>>;
	basePrice: number;
	allowedClasses?: string[];
	compatibleMaterials: string[];
}

/** Armor template from JSON. */
export interface ArmorTemplateData {
	id: string;
	type: string;
	baseName: string;
	description: string;
	slot: string;
	baseStats: Partial<Record<keyof BaseStats, number>>;
	basePrice: number;
	allowedClasses?: string[];
	compatibleMaterials: string[];
}

/** Accessory item from JSON. */
export interface AccessoryData {
	id: string;
	name: string;
	description: string;
	rarity: string;
	buyPrice: number;
	slot: string;
	stats: Partial<Record<keyof BaseStats, number>>;
}

/** Items JSON file structure. */
export interface ItemsData {
	consumables: ConsumableData[];
	weaponTemplates: WeaponTemplateData[];
	armorTemplates: ArmorTemplateData[];
	accessories: AccessoryData[];
}

/** Material properties from JSON. */
export interface MaterialData {
	name: string;
	statMultiplier: number;
	priceMultiplier: number;
	rarity: string;
	minLevel: number;
	category: "metal" | "fabric" | "magic";
}

/** Equipment tier materials from JSON. */
export interface TierMaterials {
	metal: string;
	fabric: string;
	magic: string;
}

/** Materials JSON file structure. */
export interface MaterialsData {
	materials: Record<string, MaterialData>;
	rarityMultipliers: Record<string, number>;
	equipmentTiers: Record<string, TierMaterials>;
}

/** Class equipment config from JSON. */
export interface ClassEquipmentData {
	weapon: string;
	weaponMaterial: "metal" | "magic";
	offhand: string | null;
	head: string;
	body: string;
	armorMaterial: "metal" | "fabric";
}

/** Character class data from JSON. */
export interface ClassData {
	name: string;
	description: string;
	baseStats: BaseStats;
	growth: BaseStats;
	equipment: ClassEquipmentData;
}

/** Character template from JSON. */
export interface CharacterTemplateData {
	defaultName: string;
	class: string;
	startingLevel: number;
	startingSkills: string[];
	description: string;
}

/** Characters JSON file structure. */
export interface CharactersData {
	classes: Record<string, ClassData>;
	templates: Record<string, CharacterTemplateData>;
	starterParty: string[];
	xpConfig: {
		base: number;
		exponent: number;
	};
}

/** Shop inventory item from JSON. */
export interface ShopInventoryItem {
	itemId: string;
	stock: number;
}

/** Shop dialog messages from JSON. */
export interface ShopDialogData {
	greeting: string;
	buy: string;
	sell: string;
	thanks: string;
	noMoney: string;
	noStock: string;
}

/** Shop definition from JSON. */
export interface ShopData {
	id: string;
	name: string;
	type: "general" | "weapon" | "armor" | "inn" | "magic";
	buyMarkup: number;
	sellMarkdown: number;
	inventory: ShopInventoryItem[];
	dialog: ShopDialogData;
	restCost?: number;
}

/** Shops JSON file structure. */
export interface ShopsData {
	shops: ShopData[];
}

/** Skill definition from JSON. */
export interface SkillData {
	id: string;
	name: string;
	description: string;
	type: string;
	element: string;
	mpCost: number;
	power: number;
	accuracy: number;
	target: string;
	statusEffect?: string;
	statusChance?: number;
	statusDuration?: number;
	learnLevel: number;
	learnableBy: string[];
}

/** Skills JSON file structure. */
export interface SkillsData {
	skills: SkillData[];
}

/** Enemy drop data from JSON. */
export interface EnemyDropData {
	itemId: string;
	chance: number;
}

/** Enemy definition from JSON. */
export interface EnemyData {
	id: string;
	name: string;
	description: string;
	level: number;
	baseStats: BaseStats;
	skills: string[];
	drops: EnemyDropData[];
	xpReward: number;
	goldReward: number;
	element: string;
	weakness?: string;
	biome: string;
	isBoss?: boolean;
}

/** Encounter definition from JSON. */
export interface EncounterData {
	enemies: string[];
	rate: number;
	minEnemies: number;
	maxEnemies: number;
}

/** Enemies JSON file structure. */
export interface EnemiesData {
	version: number;
	enemies: EnemyData[];
	bosses: EnemyData[];
	encounters: Record<string, EncounterData>;
}

// ============================================================
// Data Loader
// ============================================================

/**
 * Cached game data.
 */
let itemsData: ItemsData | null = null;
let materialsData: MaterialsData | null = null;
let charactersData: CharactersData | null = null;
let shopsData: ShopsData | null = null;
let skillsData: SkillsData | null = null;
let enemiesData: EnemiesData | null = null;

/**
 * Base path for data files.
 */
const DATA_PATH = "./data";

/**
 * Load a JSON file from the data directory.
 */
async function loadJson<T>(filename: string): Promise<T> {
	const response = await fetch(`${DATA_PATH}/${filename}`);
	if (!response.ok) {
		throw new Error(`Failed to load ${filename}: ${response.status}`);
	}
	return response.json() as Promise<T>;
}

/**
 * Load all game data files.
 * Call this during game initialization before using any data.
 */
export async function loadGameData(): Promise<void> {
	const [items, materials, characters, shops, skills, enemies] = await Promise.all([
		loadJson<ItemsData>("items.json"),
		loadJson<MaterialsData>("materials.json"),
		loadJson<CharactersData>("characters.json"),
		loadJson<ShopsData>("shops.json"),
		loadJson<SkillsData>("skills.json"),
		loadJson<EnemiesData>("enemies.json"),
	]);

	itemsData = items;
	materialsData = materials;
	charactersData = characters;
	shopsData = shops;
	skillsData = skills;
	enemiesData = enemies;

	console.log("[DataLoader] Game data loaded successfully");
}

/**
 * Check if game data has been loaded.
 */
export function isDataLoaded(): boolean {
	return itemsData !== null && materialsData !== null && charactersData !== null && shopsData !== null && skillsData !== null && enemiesData !== null;
}

/**
 * Get items data (throws if not loaded).
 */
export function getItemsData(): ItemsData {
	if (!itemsData) throw new Error("Items data not loaded. Call loadGameData() first.");
	return itemsData;
}

/**
 * Get materials data (throws if not loaded).
 */
export function getMaterialsData(): MaterialsData {
	if (!materialsData) throw new Error("Materials data not loaded. Call loadGameData() first.");
	return materialsData;
}

/**
 * Get characters data (throws if not loaded).
 */
export function getCharactersData(): CharactersData {
	if (!charactersData) throw new Error("Characters data not loaded. Call loadGameData() first.");
	return charactersData;
}

/**
 * Get shops data (throws if not loaded).
 */
export function getShopsData(): ShopsData {
	if (!shopsData) throw new Error("Shops data not loaded. Call loadGameData() first.");
	return shopsData;
}

// ============================================================
// Convenience Accessors
// ============================================================

/**
 * Get a consumable by ID.
 */
export function getConsumableData(id: string): ConsumableData | undefined {
	return getItemsData().consumables.find(c => c.id === id);
}

/**
 * Get a weapon template by ID.
 */
export function getWeaponTemplateData(id: string): WeaponTemplateData | undefined {
	return getItemsData().weaponTemplates.find(w => w.id === id);
}

/**
 * Get an armor template by ID.
 */
export function getArmorTemplateData(id: string): ArmorTemplateData | undefined {
	return getItemsData().armorTemplates.find(a => a.id === id);
}

/**
 * Get an accessory by ID.
 */
export function getAccessoryData(id: string): AccessoryData | undefined {
	return getItemsData().accessories.find(a => a.id === id);
}

/**
 * Get material data by ID.
 */
export function getMaterialData(id: string): MaterialData | undefined {
	return getMaterialsData().materials[id];
}

/**
 * Get rarity multiplier.
 */
export function getRarityMultiplier(rarity: string): number {
	return getMaterialsData().rarityMultipliers[rarity] ?? 1.0;
}

/**
 * Get equipment tier materials.
 */
export function getTierMaterials(tier: string): TierMaterials | undefined {
	return getMaterialsData().equipmentTiers[tier];
}

/**
 * Get class data by ID.
 */
export function getClassData(classId: string): ClassData | undefined {
	return getCharactersData().classes[classId];
}

/**
 * Get character template by ID.
 */
export function getCharacterTemplateData(templateId: string): CharacterTemplateData | undefined {
	return getCharactersData().templates[templateId];
}

/**
 * Get starter party template IDs.
 */
export function getStarterPartyIds(): string[] {
	return getCharactersData().starterParty;
}

/**
 * Get XP configuration.
 */
export function getXPConfig(): { base: number; exponent: number } {
	return getCharactersData().xpConfig;
}

/**
 * Get shop data by ID.
 */
export function getShopData(shopId: string): ShopData | undefined {
	return getShopsData().shops.find(s => s.id === shopId);
}

/**
 * Get all shop IDs.
 */
export function getAllShopIds(): string[] {
	return getShopsData().shops.map(s => s.id);
}

/**
 * Get skills data (throws if not loaded).
 */
export function getSkillsData(): SkillsData {
	if (!skillsData) throw new Error("Skills data not loaded. Call loadGameData() first.");
	return skillsData;
}

/**
 * Get a skill by ID.
 */
export function getSkillData(id: string): SkillData | undefined {
	return getSkillsData().skills.find(s => s.id === id);
}

/**
 * Get all skills learnable by a specific class.
 */
export function getSkillsForClass(classId: string): SkillData[] {
	return getSkillsData().skills.filter(s => s.learnableBy.includes(classId));
}

/**
 * Get skills that can be learned at a specific level for a class.
 */
export function getSkillsAtLevel(classId: string, level: number): SkillData[] {
	return getSkillsData().skills.filter(
		s => s.learnableBy.includes(classId) && s.learnLevel === level
	);
}

/**
 * Get all skill IDs.
 */
export function getAllSkillIds(): string[] {
	return getSkillsData().skills.map(s => s.id);
}

/**
 * Get enemies data (throws if not loaded).
 */
export function getEnemiesData(): EnemiesData {
	if (!enemiesData) throw new Error("Enemies data not loaded. Call loadGameData() first.");
	return enemiesData;
}

/**
 * Get an enemy by ID.
 */
export function getEnemyData(id: string): EnemyData | undefined {
	const data = getEnemiesData();
	return data.enemies.find(e => e.id === id) || data.bosses.find(e => e.id === id);
}

/**
 * Get a boss by ID.
 */
export function getBossData(id: string): EnemyData | undefined {
	return getEnemiesData().bosses.find(b => b.id === id);
}

/**
 * Get all enemies for a specific biome.
 */
export function getEnemiesForBiome(biome: string): EnemyData[] {
	return getEnemiesData().enemies.filter(e => e.biome === biome);
}

/**
 * Get encounter data for a biome.
 */
export function getEncounterData(biome: string): EncounterData | undefined {
	return getEnemiesData().encounters[biome];
}

/**
 * Get all biome names that have encounters.
 */
export function getAllBiomes(): string[] {
	return Object.keys(getEnemiesData().encounters);
}

/**
 * Get random enemies for a biome encounter.
 * @param biome The biome to get enemies for.
 * @returns Array of enemy IDs for the encounter.
 */
export function generateEncounter(biome: string): string[] {
	const encounter = getEncounterData(biome);
	if (!encounter) return [];

	const count = Math.floor(
		Math.random() * (encounter.maxEnemies - encounter.minEnemies + 1)
	) + encounter.minEnemies;

	const result: string[] = [];
	for (let i = 0; i < count; i++) {
		const enemyId = encounter.enemies[
			Math.floor(Math.random() * encounter.enemies.length)
		];
		result.push(enemyId);
	}

	return result;
}
