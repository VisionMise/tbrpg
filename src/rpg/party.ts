/**
 * Party Manager
 * --------------------------------------
 * Manages the player's party of characters.
 * Provides access to party members, equipment operations, and stat calculations.
 */
import {
	Character,
	CharacterClass,
	EquipSlot,
	BaseStats,
	DerivedStats,
	createCharacter,
	calculateBaseStats,
	calculateDerivedStats,
	addXP,
	fullHeal,
} from "./stats.js";
import {
	Item,
	EquipmentDefinition,
	isEquipment,
	getItem,
	getEquipmentStats,
} from "./items.js";
import { playerInventory } from "./inventory.js";

/**
 * Maximum party size.
 */
const MAX_PARTY_SIZE = 4;

/**
 * Player party state.
 */
let party: Character[] = [];

/**
 * Get the current party.
 */
export function getParty(): ReadonlyArray<Character> {
	return party;
}

/**
 * Get party size.
 */
export function getPartySize(): number {
	return party.length;
}

/**
 * Get a party member by index.
 */
export function getPartyMember(index: number): Character | null {
	return party[index] ?? null;
}

/**
 * Get a party member by ID.
 */
export function getPartyMemberById(id: string): Character | null {
	return party.find(c => c.id === id) ?? null;
}

/**
 * Add a character to the party.
 * @returns True if added successfully.
 */
export function addToParty(character: Character): boolean {
	if (party.length >= MAX_PARTY_SIZE) return false;
	if (party.some(c => c.id === character.id)) return false;
	party.push(character);
	return true;
}

/**
 * Remove a character from the party by ID.
 * @returns True if removed.
 */
export function removeFromParty(characterId: string): boolean {
	const index = party.findIndex(c => c.id === characterId);
	if (index < 0) return false;
	party.splice(index, 1);
	return true;
}

/**
 * Clear the party.
 */
export function clearParty(): void {
	party = [];
}

/**
 * Swap party member positions.
 */
export function swapPartyPositions(index1: number, index2: number): void {
	if (index1 < 0 || index1 >= party.length) return;
	if (index2 < 0 || index2 >= party.length) return;
	[party[index1], party[index2]] = [party[index2], party[index1]];
}

/**
 * Get equipment bonuses for a character.
 */
export function getEquipmentBonuses(character: Character): Partial<BaseStats> {
	const bonuses: Partial<BaseStats> = {};

	for (const slot of Object.values(EquipSlot)) {
		const itemId = character.equipment[slot];
		if (!itemId) continue;

		const item = getItem(itemId);
		if (!item || !isEquipment(item)) continue;

		const stats = getEquipmentStats(item);
		for (const [key, value] of Object.entries(stats)) {
			const k = key as keyof BaseStats;
			bonuses[k] = (bonuses[k] ?? 0) + (value ?? 0);
		}
	}

	return bonuses;
}

/**
 * Get full derived stats for a character (base + equipment).
 */
export function getCharacterStats(character: Character): DerivedStats {
	const base = calculateBaseStats(character.class, character.level);
	const bonuses = getEquipmentBonuses(character);
	return calculateDerivedStats(base, bonuses);
}

/**
 * Equip an item to a character.
 * @returns The previously equipped item ID, or null.
 */
export function equipItem(character: Character, itemId: string): string | null {
	const item = getItem(itemId);
	if (!item || !isEquipment(item)) return null;

	// Check if character can equip this
	if (item.allowedClasses && !item.allowedClasses.includes(character.class)) {
		return null;
	}
	if (item.minLevel && character.level < item.minLevel) {
		return null;
	}

	// Check if we have the item
	if (!playerInventory.hasItem(itemId)) return null;

	// Unequip current item in slot
	const previousId = character.equipment[item.slot];
	if (previousId) {
		playerInventory.addItem(previousId, 1);
	}

	// Equip new item
	playerInventory.removeItem(itemId, 1);
	character.equipment[item.slot] = itemId;

	return previousId;
}

/**
 * Unequip an item from a character.
 * @returns True if item was unequipped.
 */
export function unequipItem(character: Character, slot: EquipSlot): boolean {
	const itemId = character.equipment[slot];
	if (!itemId) return false;

	if (!playerInventory.hasSpace()) return false;

	playerInventory.addItem(itemId, 1);
	character.equipment[slot] = null;
	return true;
}

/**
 * Give XP to the entire party.
 * @returns Map of character IDs to level-ups.
 */
export function givePartyXP(amount: number): Map<string, number> {
	const levelUps = new Map<string, number>();
	for (const member of party) {
		const ups = addXP(member, amount);
		if (ups > 0) {
			levelUps.set(member.id, ups);
		}
	}
	return levelUps;
}

/**
 * Fully heal all party members.
 */
export function healParty(): void {
	for (const member of party) {
		fullHeal(member);
	}
}

/**
 * Check if party is wiped (all members at 0 HP).
 */
export function isPartyWiped(): boolean {
	return party.every(m => m.currentHP <= 0);
}

/**
 * Get alive party members.
 */
export function getAliveMembers(): Character[] {
	return party.filter(m => m.currentHP > 0);
}

/**
 * Initialize a new game party.
 */
export function initializeDefaultParty(): void {
	clearParty();

	// Create the hero
	const hero = createCharacter("hero", "Hero", CharacterClass.Fighter, 1);
	hero.skills = ["attack", "defend"];
	addToParty(hero);
}

/**
 * Serialize party for save data.
 */
export function serializeParty(): Character[] {
	return JSON.parse(JSON.stringify(party));
}

/**
 * Deserialize party from save data.
 */
export function deserializeParty(data: Character[]): void {
	party = data;
}
