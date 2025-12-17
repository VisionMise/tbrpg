## [1.0.0] - 2025-12-16 (MVP Release)
### Added
- **Title Screen Polish**: Enhanced title scene with animations and effects.
  - Animated title text with glowing effect and floating animation.
  - Twinkling starfield background.
  - Decorative panel with corner accents.
  - Credits screen with scrolling text.
- **Game Over Scene**: New scene for party defeat.
  - Dramatic fade-in effect.
  - Animated "Game Over" text.
  - Options to load save or return to title.
- **Victory Scene**: New scene for game/demo completion.
  - Victory fanfare and sparkle effects.
  - Scrolling credits sequence.
  - Options to continue or return to title.
- **Sound Effects System**: Synthesized audio for UI and gameplay.
  - Menu navigation sounds (move, select, back, error).
  - Battle sounds (hit, critical, heal, magic).
  - Game state sounds (victory, game over, save, load).
  - Item and coin pickup sounds.
  - Level up fanfare.
- **UI Utilities**: `ui/uiUtils.ts` with shared rendering helpers.
  - HP/MP/XP bar rendering with gradients.
  - Panel rendering with decorative borders.
  - Text with shadow rendering.
  - Character stat block component.
- **Documentation**: Comprehensive README.md.
  - Feature overview.
  - Control reference (keyboard and gamepad).
  - Build and development instructions.
  - Project structure documentation.

### Changed
- Title menu renamed "Start" to "New Game".
- Battle defeat now transitions to Game Over scene.
- All menus now play navigation sounds.

## [0.11.0] - 2025-12-16 (Milestone 11: Content & Balance)
### Added
- **Enemy Bestiary**: `web/data/enemies.json` with comprehensive enemy data.
  - 15 regular enemies: slime, goblin, wolf, bat, skeleton, fire/ice elementals, giant spider, orc, ghost, harpy, golem, dark knight, wyvern, mimic.
  - 3 boss enemies: Goblin King, Lich, Dragon with unique stats and skills.
  - Enemy attributes: level, base stats, skills, drops, XP/gold rewards, element, weakness.
  - Biome assignments for encounter generation.
- **Encounter System**: Biome-based encounter definitions.
  - Grassland encounters: slime, goblin, wolf.
  - Forest encounters: wolf, giant spider, goblin, harpy.
  - Cave encounters: bat, skeleton, golem, ghost, orc.
  - Spawn rates and enemy count ranges per biome.
- **Enemy Data Loader**: Extended `rpg/dataLoader.ts` with enemy support.
  - `EnemyData`, `EnemyDropData`, `EncounterData`, `EnemiesData` types.
  - `getEnemyData()`, `getBossData()` for direct enemy lookup.
  - `getEnemiesForBiome()` returns all enemies in a biome.
  - `getEncounterData()` for biome encounter settings.
  - `getAllBiomes()` lists available biomes.
  - `generateEncounter()` creates random encounters by biome and level.

### Changed
- Data loader now loads enemies.json on initialization.
- `isDataLoaded()` includes enemies data check.

## [0.10.0] - 2025-12-16 (Milestone 10: Save System Enhancement)
### Added
- **Save Manager**: `rpg/saveManager.ts` with comprehensive save system.
  - `SaveData` schema with version, party, inventory, gold, position, playtime, flags.
  - `SaveManager` class with save/load/delete operations.
  - Data validation on load with structure checks.
  - Version field for future migration support.
  - Backup system before overwriting saves.
- **Multiple Save Slots**: Support for 3 save slots.
  - `SaveSlotPreview` with leader name, level, location, playtime.
  - Preview panel showing slot details.
  - Slot selection UI with Back option.
- **Save/Load Scene Enhancement**: Complete rewrite of `world/saveLoad.ts`.
  - Mode selection (Save or Load) via `setSaveLoadMode()`.
  - Confirmation dialog for overwriting existing saves.
  - Message display for success/error feedback.
  - Empty slot handling with appropriate messages.
- **Helper Functions**: `formatPlaytime()`, `formatSaveDate()`, character conversion utilities.

### Changed
- Save/Load scene now supports both saving and loading modes.
- Slot previews show party leader info, level, location, and playtime.

## [0.9.0] - 2025-12-16 (Milestone 9: Skills & Abilities)
### Added
- **Skill System**: `rpg/skills.ts` with comprehensive skill mechanics.
  - Skill types: Physical, Magic, Healing, Support, Debuff.
  - Skill targets: SingleEnemy, AllEnemies, Self, SingleAlly, AllAllies, SingleAny.
  - Elements: Fire, Ice, Lightning, Earth, Wind, Water, Light, Dark, None.
  - Status effects: Poison, Burn, Freeze, Paralyze, Sleep, Blind, Silence, Slow, Haste, Protect, Shell, Regen, Berserk.
  - Damage calculation formulas for physical, magical, and healing skills.
  - Accuracy checks with LCK/AGI modifiers.
  - Status effect application with chance rolls.
- **Skills JSON Data**: `web/data/skills.json` with 30+ skill definitions.
  - Basic skills: Attack, Defend (all classes).
  - Fighter skills: Power Strike, Whirlwind.
  - Mage skills: Fire, Blizzard, Thunder, Fira, Firaga, Haste, Slow.
  - Thief skills: Steal, Backstab, Smoke Bomb, Mug, Poison Arrow.
  - Cleric skills: Cure, Cura, Curaga, Protect, Shell, Esuna, Holy, Regen.
  - Ranger skills: Aimed Shot, Rain of Arrows, Poison Arrow, Sleep Arrow.
  - Paladin skills: Smite, Divine Shield, Lay on Hands.
- **Skill Learning**: `learnSkill`, `knowsSkill`, `getClassId` in stats.ts.
  - `learnSkillsForLevel()` learns all available skills up to character level.
  - `initializeCharacterSkills()` for new character setup.
- **Data Loader Update**: Skills data loading with typed accessors.

### Changed
- Battle logic now uses new SKILLS registry with fallback to DEFAULT_SKILLS.
- Battle menu shows skills from new skill system with proper MP costs.
- Skill damage uses new calculation formulas with stat mapping.

## [0.8.0] - 2025-12-16 (Milestone 8: Merchants & Economy)
### Added
- **Shop Data**: `web/data/shops.json` with shop definitions (general, weapon, armor, inn).
- **Merchant System**: `rpg/merchant.ts` with Shop class for buy/sell operations.
  - Buy/sell pricing with shop-specific markups and markdowns.
  - Stock tracking for limited items.
  - Inn rest functionality for party healing.
- **Shop Scene**: `world/shop.ts` with buy/sell menus and gold display.
  - Multi-mode menu (Buy, Sell, Exit).
  - Item descriptions in selection panels.
  - Message overlay for transaction results.
- **Merchant NPCs**: Extended NPC class with `shopId` property.
- **Data Loader Update**: Added shops data loading and typed accessors.

### Changed
- Engine now initializes shop types after loading game data.
- Shop types define which item categories can be bought/sold.

## [0.7.1] - 2025-12-16 (JSON Data Files)
### Added
- **JSON Data Files**: Game data externalized to `web/data/` directory.
  - `items.json`: Consumables, weapon templates, armor templates, accessories.
  - `materials.json`: Material properties, rarity multipliers, equipment tiers.
  - `characters.json`: Class definitions, character templates, starter party config.
- **Data Loader**: `rpg/dataLoader.ts` for async loading of JSON game data.
- **JSON Factories**: Data-driven versions of all factories.
  - `ItemFactoryJSON`: Creates items from JSON templates.
  - `EquipmentSetFactoryJSON`: Creates equipment sets from JSON data.
  - `CharacterFactoryJSON`: Creates characters from JSON templates.

### Changed
- Engine now loads game data asynchronously before starting.
- Title scene uses JSON-based `CharacterFactoryJSON`.
- Both legacy (hardcoded) and JSON-based factories available.

## [0.7.0] - 2025-12-16 (Milestone 7: Factories & Equipment Sets)
### Added
- **Item Factory**: `rpg/factories/itemFactory.ts` with template-based item generation.
- **Material System**: Bronze through Adamantite metals, Cloth through Enchanted fabrics, Oak through Crystal magical materials.
- **Weapon Templates**: Sword, Greatsword, Dagger, Axe, Spear, Staff, Rod, Bow, Mace with compatible materials.
- **Armor Templates**: Plate Armor, Chain Mail, Vest, Robe, Helm, Cap, Circlet, Shield, Buckler.
- **Consumable Templates**: Potions, Ethers, status cures, Phoenix items at multiple tiers.
- **Equipment Set Factory**: `rpg/factories/equipmentSetFactory.ts` with class-based equipment presets.
- **Equipment Tiers**: Starter, Basic, Intermediate, Advanced, Elite, Legendary progression.
- **Set Bonuses**: Class-specific stat bonuses when wearing complete equipment sets.
- **Character Factory**: `rpg/factories/characterFactory.ts` with auto-equipment and templates.
- **Character Templates**: Hero, Mira, Thane, Elena, Finn, Roland predefined party members.
- **Starter Party**: `CharacterFactory.createStarterParty()` for quick game initialization.

### Changed
- Title scene now uses CharacterFactory for party initialization.
- `registerItem` function exported for factory usage.
- Equipment stats now scale with material quality and rarity.

## [0.6.0] - 2025-12-16 (Milestone 6: World & NPCs)
### Added
- **Map Data Format**: `world/map/mapData.ts` with JSON-serializable map structures.
- **Map Manager**: `world/mapManager.ts` for map loading, NPCs, exits, and transitions.
- **NPC System**: `entities/npc.ts` with movement patterns (static, random, patrol).
- **Dialog System**: `ui/dialog.ts` with typewriter effect, multi-page support.
- **Built-in Maps**: Starter town and overworld maps with exits and NPC spawns.
- **Direction Enum**: Moved to baseGameObject.ts for sharing across entities.

### Changed
- Direction enum now shared between Player and NPC via baseGameObject.

## [0.5.0] - 2025-12-16 (Milestone 5: RPG Stats & Inventory)
### Added
- **Character Stats System**: `rpg/stats.ts` with BaseStats, DerivedStats, character classes, level scaling.
- **Item System**: `rpg/items.ts` with weapons, armor, consumables, rarity system, item registry.
- **Inventory System**: `rpg/inventory.ts` with capacity, stacking, gold management.
- **Party Manager**: `rpg/party.ts` with party tracking, equipment operations, XP distribution.
- **Game Menu**: `world/gameMenu.ts` with Items, Equipment, Status sub-screens.
- **Leveling System**: XP thresholds, stat growth per level, level-up with stat gains.
- **Default Items**: Potions, weapons, armor, accessories pre-registered.
- **Character Classes**: Fighter, Mage, Thief, Cleric, Ranger, Paladin with unique growth rates.

### Changed
- Title scene now initializes party and starter items on "Start".
- Overworld menu button opens game menu instead of title.
- Engine imports RPG systems for initialization.

## [0.4.0] - 2025-12-16 (Milestone 4: Battle System Core)
### Added
- **Battle Types**: `battle/battleTypes.ts` with CombatStats, CombatEntity, Skill, BattleAction, StatusEffect interfaces.
- **Battle Logic**: `battle/battleLogic.ts` with damage calculation, turn order, action execution, status effects.
- **Battle Menu**: `battle/battleMenu.ts` with multi-level menu system (Attack/Skills/Defend/Flee → Target selection).
- **Battle Scene**: `world/battle.ts` implementing full turn-based combat state machine.
- **Enemy AI**: Basic decision tree - heal when low HP, random attacks, occasional skill use.
- **Random Encounters**: Overworld triggers battles on grass tiles with increasing encounter chance per step.
- **Default Skills**: Fire (damage), Heal (restore HP), Poison (DoT status), Shield (defense buff).

### Changed
- Overworld now tracks player tile changes and triggers encounters.
- Engine imports battle scene for registration.

## [0.0.1] - 2025-12-16
### Added
- Single-module entry bootstrapping inside `tbr-engine.ts`.
- Minimal `overworld` demo scene and pixel-perfect canvas scaling.
- `MenuBase` (list-style UI) and `title` scene using it.
- Agent instructions under `.github/copilot-instructions.md` with constraints, menus, OOP/commenting standards.

## [0.0.2] - 2025-12-16
### Added
- `saveLoad` scene reusing `MenuBase` (localStorage-backed) and wired from Title (Continue).
- JSDoc comments across `tbr-engine.ts` and `types.ts` per commenting standards.

## [0.1.0] - 2025-12-16 (Milestone 1: Core Infrastructure)
### Added
- **Input System**: `keyboardmouse.ts` with keyboard→Action mapping, key state tracking, polling API.
- **Gamepad Support**: `gamepad.ts` with Gamepad API→Action mapping, deadzone handling, edge detection.
- **FrameInput**: New `FrameInput` type combining held and just-pressed states for unified input handling.
- **BaseGameObject**: Abstract base class with position, velocity, collision detection, sprite support.
- **CanvasLayer**: Z-ordered rendering layer system (background, terrain, entities, effects, UI).
- **Overworld Demo**: Interactive player movement with arrow/WASD keys and grid visualization.

### Changed
- `Scene.update()` now receives `FrameInput` parameter for input handling.
- `MenuBase` refactored to use `handleInput(FrameInput)` instead of raw `handleKey(KeyboardEvent)`.
- Removed manual keydown/keyup listeners from scenes; input now flows through engine.
- Engine initializes input managers and polls each frame automatically.

## [0.2.0] - 2025-12-16 (Milestone 2: Player & Movement)
### Added
- **Player Entity**: `entities/player.ts` with grid-based movement, directional facing, collision checking.
- **TileMap System**: `world/map/tileMap.ts` with tile types, collision data, and placeholder rendering.
- **Camera System**: `rendering/camera.ts` with smooth following, world bounds clamping, and viewport transforms.
- **Test Map**: `createTestMap()` function generating a 30×20 tile map with walls, water, paths, and grass.
- **HUD Overlay**: Overworld now shows control hints and player tile position.

### Changed
- Overworld scene completely rewritten to use Player, TileMap, and Camera systems.
- Player movement is now tile-based (16×16 grid) with smooth interpolation between tiles.
- Camera automatically follows player and clamps to map boundaries.

## [0.3.0] - 2025-12-16 (Milestone 3: Audio System)
### Added
- **MusicManager**: `sound/music.ts` with Web Audio API, looping BGM, fade in/out, volume control.
- **SFXManager**: `sound/effects.ts` with one-shot playback, sound pooling, pitch variation, preloading.
- **Audio Integration**: Engine auto-initializes audio on first user interaction (browser autoplay policy).
- **Auto Pause/Resume**: Audio pauses on window blur and resumes on focus.
- **Volume Controls**: Both managers support setVolume(), setMuted(), toggleMute().

