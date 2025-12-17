# Plan: Character & Item Factories (1.0.0) + Editor Foundation (1.2)

**TL;DR**: Before 1.0.0, build both a `CharacterFactory` and `ItemFactory` to replace hardcoded creation logic and support data-driven content. This unblocks templated characters, equipment presets, and starter loadouts. For 1.2, add an in-game Item Editor modal so creators can add items visually without touching code, laying groundwork for future map and content editors.

## Implementation Steps

### Step 1: Create Item Factory
Create `src/rpg/itemFactory.ts` with reusable templates (`WEAPON_BASE`, `ARMOR_BASE`, etc.) and factory functions (`createWeapon()`, `createArmor()`) to DRY up item registration in `src/rpg/items.ts`.

**Goals:**
- Reduce repetitive item definitions by ~50%
- Provide base templates for weapon, armor, accessory, consumable
- Factory functions that auto-fill category, stackLimit, slot, and prices
- Support rarity scaling for stat and pricing

### Step 2: Refactor Items Registry
Refactor `src/rpg/items.ts` to use the new factories, converting inline object definitions to clean factory calls.

**Example pattern:**
```typescript
// Before
registerItem<EquipmentDefinition>({
  id: "bronze_sword",
  name: "Bronze Sword",
  description: "A bronze sword.",
  category: ItemCategory.Weapon,
  // ... 8 more properties
});

// After
registerItem(createWeapon("bronze_sword", "Bronze Sword", 5));
```

### Step 3: Create Equipment Set Factory
Create `src/rpg/equipmentSetFactory.ts` with preset loadouts per class.

**Goals:**
- Define starter equipment sets (e.g., `StarterFighterSet`, `StarterMageSet`)
- Each set maps equipment slot → item ID
- Support applying sets to characters at creation
- Reduce hardcoded starter item logic

**Preset Examples:**
- **StarterFighterSet**: bronze_sword, leather_armor, leather_cap
- **StarterMageSet**: oak_staff, cloth_robe, (no head armor)
- **StarterThiefSet**: iron_dagger, leather_armor, leather_cap
- **StarterClericSet**: oak_staff, cloth_robe, leather_cap

### Step 4: Expand Character Factory
Update `src/rpg/characterFactory.ts` to:
- Accept optional `equipmentSetId` parameter
- Auto-equip characters with preset loadouts on creation
- Support stat randomization ranges (for NPC/future roguelike generation)

**Signature update:**
```typescript
export interface CharacterFactoryOptions {
  name: string;
  class: CharacterClass;
  level?: number;
  equipmentSetId?: string;  // new
  randomizeStats?: boolean;  // new, for NPC variety
}

export function createCharacter(classKey: string, options: CharacterFactoryOptions): Character {
  // ... create character
  if (options.equipmentSetId) {
    applyEquipmentSet(character, options.equipmentSetId);
  }
  return character;
}
```

### Step 5: Update Initialization
Update `src/world/title.ts` and `src/rpg/party.ts` to:
- Use new character factory with equipment sets
- Replace hardcoded `giveStarterItems()` with equipment presets
- Example: `createCharacter("fighter", { name: "Hero", level: 1, equipmentSetId: "starterFighter" })`

### Step 6: Item Editor Scaffold (1.2 Foundation)
Create `src/ui/itemEditor.ts` as a placeholder scene/modal that will implement:
- Form inputs for item properties (id, name, stats, prices, rarity)
- Stat preview calculations
- Export/save functionality
- Integration with ItemFactory API

**No implementation yet; 1.2 scope.** This file establishes the architecture.

### Step 7: Update Version & Changelog
Update `web/game.json` and `CHANGELOG.md`:
- `web/game.json`: version → `0.5.0`
- `CHANGELOG.md`: Add entry for `0.5.0` (factories), outline `1.0.0` completion, sketch `1.2.0` (item editor)

## Architectural Decisions

### 1. Equipment Set Storage
- **Option A (Chosen)**: Hardcoded classes in `equipmentSetFactory.ts` (simpler, no JSON parsing)
- **Option B**: JSON templates in `web/assets/data/equipment-sets.json` (more flexible for 1.2 editor)
- **Rationale**: A is faster for 1.0.0; can migrate to B during 1.2 item editor

### 2. Item Factory Approach
- **Option A (Chosen)**: Reusable template objects + factory functions
- **Option B**: Builder pattern (more verbose)
- **Rationale**: A is cleaner for this small codebase; B is over-engineered

### 3. Editor for 1.2: In-Game Modal vs. Web Tool
- **Option A (Recommended)**: In-game modal scene
  - **Pros**: Unified UX, no new files/tooling, tests items in context
  - **Cons**: Requires more UI infrastructure, modal dialogs are tricky
- **Option B**: Separate web tool (external HTML page)
  - **Pros**: Faster to prototype, no game code changes
  - **Cons**: Fragmented workflow, export/import ceremony
- **Decision**: Defer to user feedback; scaffold both architectures as an option

### 4. Stat Randomization
- **Option A (Chosen)**: No randomization in 1.0.0; fixed templates only
- **Option B**: Randomize ±5–10% on NPC creation (for variety)
- **Rationale**: A is simpler; B can be added in 1.1 if roguelike features are desired

## File Structure Summary

```
src/rpg/
  characterFactory.ts     (existing, to be expanded)
  itemFactory.ts          (new)
  equipmentSetFactory.ts  (new)
  items.ts                (refactored to use itemFactory)
  inventory.ts            (no changes)
  party.ts                (update to use new factories)
  stats.ts                (no changes)

src/ui/
  itemEditor.ts           (new, 1.2 scaffold)
  menuBase.ts             (existing)

src/world/
  title.ts                (update to use new factories)
  
web/
  game.json               (version 0.5.0)

CHANGELOG.md              (document 0.5.0 and roadmap to 1.2)
```

## Testing Strategy

1. **Character Creation**: Verify new character has correct base stats + equipped items
2. **Equipment Slots**: Check all 6 equipment slots are populated correctly
3. **Stat Calculation**: Confirm equipment bonuses apply to derived stats
4. **Party Initialization**: Verify starting party has full equipment loadouts
5. **Inventory**: Ensure starter items are in inventory, not double-equipped

## Success Criteria

- [ ] `itemFactory.ts` created with weapon, armor, accessory, consumable templates
- [ ] `items.ts` refactored to use factories (50% reduction in LOC)
- [ ] `equipmentSetFactory.ts` created with presets for all 6 classes
- [ ] `characterFactory.ts` expanded to accept equipment set IDs
- [ ] Characters spawn with full starting equipment (weapon + armor + accessories)
- [ ] `src/ui/itemEditor.ts` scaffolded with API signatures (no UI yet)
- [ ] Version bumped to 0.5.0 in `game.json` and `CHANGELOG.md`
- [ ] Game boots without errors; Hero character has equipment on startup
- [ ] No breaking changes to existing code

## Open Questions for Refinement

1. Should equipment sets include consumables (potions, ethers) or only equippable gear?
2. Should character factory support multiple characters per class with different stat ranges?
3. Should 1.2 item editor be modal in-game or external web tool, or both?
4. Should we add a "rare/unique" item category (e.g., boss drops with special properties)?
5. Should equipment have level scaling/upgrades (e.g., Bronze Sword → Iron Sword progression path)?
