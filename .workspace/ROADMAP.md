# TBRPG Development Roadmap

## Overview
This roadmap outlines the development plan to bring TBRPG from its current scaffold state to a production-ready 16-bit retro RPG. The plan is organized into milestones, each building upon the previous to create a cohesive game experience.

---

## Completed Milestones

### ✅ Milestone 1 — Core Infrastructure (v0.1.0)
**Status: COMPLETE**
- [x] Engine singleton with game loop (60 FPS target)
- [x] Scene management (register, switch, stack)
- [x] Canvas layer system with pixel-perfect scaling (320×180 virtual)
- [x] Input normalization (keyboard/mouse + gamepad → Action)
- [x] Base GameObject class with transform, update, draw

### ✅ Milestone 2 — Player & Movement (v0.2.0)
**Status: COMPLETE**
- [x] Player entity extending BaseGameObject
- [x] Grid-based movement (16×16 tiles)
- [x] Collision detection framework
- [x] Basic tile map system
- [x] Overworld scene with player spawning

### ✅ Milestone 3 — Audio System (v0.3.0)
**Status: COMPLETE**
- [x] Web Audio API integration
- [x] BGM manager with looping, fade, volume
- [x] SFX system with pooling
- [x] Audio asset loading framework

### ✅ Milestone 4 — Battle System Core (v0.4.0)
**Status: COMPLETE**
- [x] Battle data structures (BattleUnit, Skill, StatusEffect)
- [x] Turn order calculation (speed-based)
- [x] Damage formula (ATK vs DEF with variance)
- [x] Basic enemy AI (random skill selection)
- [x] Battle menu with Attack/Skills/Items/Defend/Flee
- [x] Battle scene with state machine (INTRO → PLAYER_TURN → ENEMY_TURN → VICTORY/DEFEAT)
- [x] Random encounter system in overworld
- [x] XP/Gold rewards and level-up flow

### ✅ Milestone 5 — RPG Stats & Inventory (v0.5.0)
**Status: COMPLETE**
- [x] Character stats system (HP, MP, ATK, DEF, MAG, SPD, LCK)
- [x] Six character classes (Warrior, Mage, Rogue, Cleric, Ranger, Knight)
- [x] Leveling system with XP curves and stat growth
- [x] Item system (weapons, armor, consumables, key items)
- [x] Equipment with stat bonuses and slot types
- [x] Inventory management with gold and stacking
- [x] Party system with 4-member limit
- [x] In-game menu (Items, Equipment, Status)

### ✅ Milestone 6 — World & NPCs (v0.6.0)
**Status: COMPLETE**
- [x] JSON map format with layers and metadata
- [x] Map manager with loading and transitions
- [x] Map exit system (doors, stairs, edges)
- [x] NPC system with collision and interaction
- [x] NPC movement patterns (static, wander, pace, follow)
- [x] Dialog system with typewriter effect
- [x] Dialog choices and callbacks

### ✅ Milestone 7 — Factories & Equipment Sets (v0.7.0)
**Status: COMPLETE**
- [x] ItemFactory with template-based generation (weapons, armor, consumables)
- [x] Material system (Bronze→Adamantite, Cloth→Enchanted, Oak→Crystal)
- [x] EquipmentSetFactory with class-based presets and tier progression
- [x] Set bonuses when wearing complete equipment
- [x] CharacterFactory with auto-equipment and character templates
- [x] JSON data files for items, materials, characters

### ✅ Milestone 8 — Merchants & Economy (v0.8.0)
**Status: COMPLETE**
- [x] Shop data in `web/data/shops.json`
- [x] Merchant system with buy/sell pricing and markups
- [x] Shop scene with buy/sell menus and gold display
- [x] Multiple shop types (general, weapon, armor, inn)
- [x] Data loader integration for shop data

### ✅ Milestone 9 — Skills & Abilities (v0.9.0)
**Status: COMPLETE**
- [x] Skill system with types (Physical, Magic, Healing, Support, Debuff)
- [x] Skill targeting (SingleEnemy, AllEnemies, SingleAlly, AllAllies, Self)
- [x] Elements (Fire, Ice, Lightning, Earth, Wind, Water, Light, Dark)
- [x] Status effects (Poison, Burn, Freeze, Paralyze, Sleep, etc.)
- [x] Damage formulas for physical/magic/healing
- [x] Skills JSON data with 30+ class-specific skills
- [x] Skill learning functions and battle integration

---

## Upcoming Milestones

### 🔲 Milestone 10 — Save System Enhancement (v0.10.0)
**Status: NOT STARTED**
**Goal:** Robust save/load with multiple slots and data validation.

#### Tasks
- [ ] **10.1 Save Data Structure**
  - Define comprehensive save schema
  - Include: party, inventory, gold, map state, flags, playtime
  - Version field for migration support

- [ ] **10.2 Multiple Save Slots**
  - Support 3 save slots
  - Slot preview (party leader, level, playtime, location)
  - Slot selection UI

- [ ] **10.3 Save Points**
  - Save point objects in maps (crystals, inns)
  - Optional auto-save on map transitions
  - Save confirmation dialog

- [ ] **10.4 Data Integrity**
  - JSON validation on load
  - Corruption recovery (backup slot)
  - Version migration for future updates

**Deliverables:**
- 3-slot save system with previews
- Save points in world
- Data validation and migration support

---

### 🔲 Milestone 11 — Scene Backgrounds & Visual Polish (v0.11.0)
**Status: NOT STARTED**
**Goal:** Implement biome-based backgrounds and visual enhancements.

#### Tasks
- [ ] **10.1 BackgroundManager**
  - Create `src/rendering/backgroundManager.ts`
  - Asset loading and caching
  - Background switching with transitions
  - Memory management for large images

- [ ] **10.2 Biome System**
  - Define biome types: grassland, forest, cave, town, water, castle
  - Biome-to-background mapping
  - Map metadata for biome assignment

- [ ] **10.3 Parallax Support**
  - Multi-layer backgrounds (sky, far, near)
  - Scroll rates based on player movement
  - Optional weather overlays

- [ ] **10.4 Battle Backgrounds**
  - Biome-specific battle backgrounds
  - Transition effects (fade, swipe)
  - Boss battle special backgrounds

- [ ] **10.5 Asset Pipeline**
  - Background asset specifications (320×180 base)
  - AI generation prompts for pixel art (ComfyUI/Stable Diffusion)
  - Asset organization in `web/assets/backgrounds/`

**Deliverables:**
- Dynamic background system
- 6+ biome backgrounds
- Parallax scrolling
- Battle background integration

---

### 🔲 Milestone 11 — Content & Balance (v0.11.0)
**Status: NOT STARTED**
**Goal:** Flesh out game content and balance systems.

#### Tasks
- [ ] **11.1 Enemy Variety**
  - 15+ enemy types across biomes
  - Enemy skills and special attacks
  - Boss enemies with unique mechanics

- [ ] **11.2 Map Content**
  - Starting village with NPCs
  - First dungeon with puzzles
  - World map with 3-4 areas

- [ ] **11.3 Balance Pass**
  - XP curve adjustments
  - Damage formula tuning
  - Gold economy balancing
  - Equipment stat progression

**Deliverables:**
- Rich enemy bestiary
- Playable content loop (village → dungeon → boss)

---

### 🔲 Milestone 12 — MVP Release (v1.0.0)
**Status: NOT STARTED**
**Goal:** Polish and release minimum viable product.

#### Tasks
- [ ] **12.1 Title Screen Polish**
  - Animated title logo
  - Menu sound effects
  - Credits option

- [ ] **12.2 Game Over & Victory**
  - Game over screen with retry/load options
  - Victory sequence for demo endpoint
  - Ending credits

- [ ] **12.3 UI Polish**
  - Consistent pixel font
  - Menu transition animations
  - HP/MP bars with gradients

- [ ] **12.4 Sound Pass**
  - Complete BGM set (title, overworld, battle, victory, game over)
  - UI sound effects
  - Battle sound effects

- [ ] **12.5 Testing & QA**
  - Full playthrough testing
  - Edge case handling
  - Performance optimization

- [ ] **12.6 Documentation**
  - Player controls guide
  - README with screenshots
  - Build/deployment instructions

**Deliverables:**
- Polished, playable demo
- Complete audio
- Documentation for players and developers

---

## Post-1.0 Roadmap

### v1.1.0 — Extended Content
- Additional dungeons and areas
- Side quests and optional bosses
- New character classes
- Achievement system

### v1.2.0 — Editor Tools
- Map editor (visual tile placement)
- Enemy editor (stats, skills, AI patterns)
- Item editor (equipment, consumables)
- Export/import JSON formats

### v1.3.0 — Advanced Features
- Party member recruitment
- Crafting system
- Relationship/affinity system
- New game+ mode

---

## Version History

| Version | Milestone | Status |
|---------|-----------|--------|
| 0.1.0 | Core Infrastructure | ✅ Complete |
| 0.2.0 | Player & Movement | ✅ Complete |
| 0.3.0 | Audio System | ✅ Complete |
| 0.4.0 | Battle System Core | ✅ Complete |
| 0.5.0 | RPG Stats & Inventory | ✅ Complete |
| 0.6.0 | World & NPCs | ✅ Complete |
| 0.7.0 | Factories & Equipment Sets | ✅ Complete |
| 0.8.0 | Merchants & Economy | ✅ Complete |
| 0.9.0 | Skills & Abilities | ✅ Complete |
| 0.10.0 | Save System Enhancement | 🔲 Planned |
| 0.11.0 | Content & Balance | 🔲 Planned |
| 1.0.0 | MVP Release | 🔲 Planned |

---

## Notes

- Each milestone should be completed in order, as later milestones depend on earlier ones
- Version numbers follow semantic versioning (MAJOR.MINOR.PATCH)
- Feature branches: `feat/milestone-N-description`
- All TypeScript changes require successful `tsc` compilation before commit
- Update `web/game.json` and `CHANGELOG.md` with each version bump
