# TBRPG Production Roadmap

**Version:** 0.0.2 → 1.0.0 (MVP)  
**Target:** 16-bit Final Fantasy-style RPG with complete core gameplay loop

---

## Current State Assessment

### ✅ Complete
- Engine singleton with game loop and pixel-perfect scaling (320×180)
- Scene registry and transitions
- MenuBase abstract class for list menus
- Title Scene with Start/Continue/Options/Quit
- SaveLoad Scene (localStorage, single slot)
- Overworld Scene (placeholder)
- Types: Action enum, InputState, GameObject, Scene, SaveState

### ❌ Empty / Stub Files
- `baseGameObject.ts` - needs implementation
- `battle.ts` - needs implementation
- `keyboardmouse.ts` - needs implementation
- `gamepad.ts` - needs implementation
- `canvasLayer.ts` - needs implementation
- `effects.ts` - needs implementation
- `music.ts` - needs implementation

---

## Milestone 1: Core Infrastructure (v0.1.0) ✅ COMPLETE
**Goal:** Solid input handling, game object base, and rendering layers

### Tasks
- [x] 1.1 Implement InputManager in `keyboardmouse.ts` (keyboard → Action mapping)
- [x] 1.2 Implement GamepadManager in `gamepad.ts` (gamepad → Action mapping)
- [x] 1.3 Create unified InputState polling in engine
- [x] 1.4 Implement BaseGameObject with position, velocity, sprite, update/draw
- [x] 1.5 Implement CanvasLayer for z-ordered rendering (background/entities/UI)
- [x] 1.6 Refactor MenuBase to use Action instead of raw KeyboardEvent

---

## Milestone 2: Player & Movement (v0.2.0) ✅ COMPLETE
**Goal:** Controllable player character on the overworld

### Tasks
- [x] 2.1 Create Player class extending BaseGameObject
- [x] 2.2 Implement 4-directional grid-based movement (16×16 tiles)
- [x] 2.3 Add placeholder sprite rendering (colored rect → later pixel art)
- [x] 2.4 Implement collision detection (tile-based)
- [x] 2.5 Create TileMap class for overworld terrain
- [x] 2.6 Implement camera following player with bounds

---

## Milestone 3: Audio System (v0.3.0) ✅ COMPLETE
**Goal:** Background music and sound effects via Web Audio API

### Tasks
- [x] 3.1 Implement MusicManager (looping BGM, fade in/out)
- [x] 3.2 Implement SFXManager (one-shot effects, pooling)
- [x] 3.3 Add volume controls and mute toggle
- [x] 3.4 Wire audio to engine lifecycle (pause/resume on blur)

---

## Milestone 4: Battle System Core (v0.4.0) ✅ COMPLETE
**Goal:** Turn-based combat with basic mechanics

### Tasks
- [x] 4.1 Design combat data types (CombatEntity, BattleState, Skill, etc.)
- [x] 4.2 Implement BattleScene with state machine (start → select → execute → end)
- [x] 4.3 Create BattleMenu (Attack, Skills, Items, Defend, Flee)
- [x] 4.4 Implement basic damage formula (ATK vs DEF)
- [x] 4.5 Add enemy AI (random action selection)
- [x] 4.6 Victory/defeat conditions and transitions
- [x] 4.7 Random encounters in overworld

---

## Milestone 5: RPG Stats & Inventory (v0.5.0) ✅ COMPLETE
**Goal:** Character progression and item management

### Tasks
- [x] 5.1 Define CharacterStats (HP, MP, STR, DEF, AGI, etc.)
- [x] 5.2 Create Item/Equipment data structures
- [x] 5.3 Implement Inventory system with capacity
- [x] 5.4 Create InventoryMenu scene/overlay
- [x] 5.5 Create EquipmentMenu scene/overlay
- [x] 5.6 Create StatsMenu scene/overlay
- [x] 5.7 Implement leveling and XP gain

---

## Milestone 6: World & NPCs (v0.6.0) ✅ COMPLETE
**Goal:** Explorable world with interactive characters

### Tasks
- [x] 6.1 Create MapData JSON format for tile-based maps
- [x] 6.2 Implement map loading and rendering
- [x] 6.3 Create NPC class with dialog triggers
- [x] 6.4 Implement DialogMenu for conversations
- [x] 6.5 Add map transitions (doors, area exits)
- [x] 6.6 Create MapManager for map state
- [ ] 6.4 Implement DialogMenu for conversations
- [ ] 6.5 Add map transitions (doors, area exits)
- [ ] 6.6 Implement random encounter system

---

## Milestone 7: Merchants & Economy (v0.7.0)
**Goal:** Buy/sell items from shops

### Tasks
- [ ] 7.1 Create MerchantMenu with buy/sell modes
- [ ] 7.2 Implement gold/currency system
- [ ] 7.3 Add shop inventory per merchant
- [ ] 7.4 Wire merchant NPCs to shop scenes

---

## Milestone 8: Save System Enhancement (v0.8.0)
**Goal:** Complete save/load with multiple slots

### Tasks
- [ ] 8.1 Expand SaveState to include full game state (party, inventory, map)
- [ ] 8.2 Implement multi-slot saves (3 slots)
- [ ] 8.3 Add save point objects in the world
- [ ] 8.4 Implement auto-save on map transitions

---

## Milestone 9: Polish & Content (v0.9.0)
**Goal:** Visual polish and starter content

### Tasks
- [ ] 9.1 Add pixel font rendering (bitmap font)
- [ ] 9.2 Create sprite animation system
- [ ] 9.3 Add screen transitions (fade, wipe)
- [ ] 9.4 Design starter area (town + dungeon)
- [ ] 9.5 Create 3-5 enemy types with unique stats
- [ ] 9.6 Add 5-10 items/equipment

---

## Milestone 10: MVP Release (v1.0.0)
**Goal:** Playable vertical slice

### Tasks
- [ ] 10.1 Balance combat and progression
- [ ] 10.2 Add options menu (volume, controls)
- [ ] 10.3 Implement game over / continue flow
- [ ] 10.4 Performance optimization pass
- [ ] 10.5 Browser compatibility testing
- [ ] 10.6 Documentation and README update

---

## Implementation Priority (Phase 1 - Immediate)

Starting with **Milestone 1** as the foundation. Order:

1. **InputManager (keyboard)** - Enables proper input handling
2. **BaseGameObject** - Foundation for all entities
3. **CanvasLayer** - Proper render ordering
4. **Refactor menus to use Action** - Unified input model
5. **GamepadManager** - Extended input support

Let's begin!
