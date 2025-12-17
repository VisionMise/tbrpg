# TBRPG

A 16-bit retro RPG inspired by classic games like Final Fantasy, built entirely with vanilla TypeScript and Canvas 2D.

![Version](https://img.shields.io/badge/version-0.12.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## Features

### Core Gameplay
- **Turn-based Combat**: Classic RPG battle system with Attack, Skills, Items, Defend, and Flee options
- **Party System**: Manage a party of up to 4 characters with distinct classes
- **Character Classes**: Warrior, Mage, Thief, Cleric, Ranger, and Paladin
- **Leveling System**: Gain XP from battles, level up, and learn new skills

### RPG Systems
- **Skills & Abilities**: 30+ skills including physical attacks, magic spells, healing, and status effects
- **Equipment System**: Weapons, armor, and accessories with stat bonuses
- **Item System**: Consumables, key items, and crafting materials
- **Shop System**: Buy and sell items at various merchant types

### World
- **Tile-based Overworld**: Explore the world on a 16×16 pixel grid
- **Random Encounters**: Battle enemies while exploring
- **NPCs**: Interact with characters, trigger dialogs, and access shops

### Technical
- **Pixel-Perfect Rendering**: 320×180 virtual resolution with integer scaling
- **Save System**: 3 save slots with slot previews and validation
- **Gamepad Support**: Full support for controllers via Gamepad API
- **Synthesized Audio**: Procedural sound effects for menus and gameplay

## Controls

### Keyboard

| Action | Keys |
|--------|------|
| Move | Arrow Keys / WASD |
| Confirm | Enter / Space / Z |
| Cancel | Escape / X |
| Menu | M / Enter |

### Gamepad

| Action | Button |
|--------|--------|
| Move | D-Pad / Left Stick |
| Confirm | A / Cross |
| Cancel | B / Circle |
| Menu | Start |

## Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Edge, Safari)
- TypeScript compiler (`npm install -g typescript`)
- A local web server (e.g., `npx serve`, Python's `http.server`, or VS Code Live Server)

### Building

1. Clone the repository:
```bash
git clone https://github.com/yourusername/tbrpg.git
cd tbrpg
```

2. Compile TypeScript:
```bash
tsc -p src/tsconfig.json
```

3. Serve the `web/` directory:
```bash
# Using npx serve
npx serve web

# Or using Python
python -m http.server -d web

# Or using VS Code Live Server extension
```

4. Open `http://localhost:3000` (or your server's port) in a browser.

### Development

The project uses vanilla TypeScript without any build tools or bundlers:

- **Source**: `src/` contains all TypeScript files
- **Output**: `web/app/` contains compiled JavaScript
- **Assets**: `web/assets/` for sprites and audio (not yet populated)
- **Data**: `web/data/` for JSON game data files

To watch for changes and recompile:
```bash
tsc -p src/tsconfig.json --watch
```

## Project Structure

```
tbrpg/
├── src/                    # TypeScript source
│   ├── tbr-engine.ts       # Engine singleton, game loop
│   ├── types.ts            # Shared type definitions
│   ├── base/               # Base classes
│   ├── controls/           # Input handling
│   ├── rendering/          # Canvas utilities
│   ├── rpg/                # RPG systems
│   │   ├── stats.ts        # Character stats & leveling
│   │   ├── inventory.ts    # Item management
│   │   ├── party.ts        # Party management
│   │   ├── skills.ts       # Skill system
│   │   ├── battleLogic.ts  # Combat mechanics
│   │   └── factories/      # Item/character generation
│   ├── sound/              # Audio systems
│   ├── ui/                 # UI components
│   └── world/              # Scene implementations
├── web/                    # Browser assets
│   ├── index.html          # Entry point
│   ├── style.css           # Styling
│   ├── game.json           # Version & config
│   ├── app/                # Compiled JS
│   └── data/               # JSON game data
└── .workspace/             # Development files
```

## Game Data

Game content is defined in JSON files under `web/data/`:

- `items.json` - Weapons, armor, consumables
- `materials.json` - Crafting material tiers
- `characters.json` - Character templates
- `shops.json` - Merchant inventories
- `skills.json` - Skill definitions
- `enemies.json` - Enemy bestiary and encounters

## Roadmap

See [.workspace/ROADMAP.md](.workspace/ROADMAP.md) for the full development roadmap.

### Completed
- ✅ Core engine with game loop and scene management
- ✅ Input system (keyboard, mouse, gamepad)
- ✅ Battle system with turn-based combat
- ✅ RPG stats, leveling, and party system
- ✅ Items, equipment, and inventory
- ✅ Skills and abilities
- ✅ Shop and merchant system
- ✅ Save/load with multiple slots
- ✅ Enemy bestiary and encounters
- ✅ UI polish (animated title, game over, victory)

### In Progress
- 🔲 Final polish for v1.0.0 MVP release

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`feat/my-feature`)
3. Make your changes with clear commit messages
4. Submit a pull request

## License

This project is licensed under the MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

- Inspired by classic 16-bit RPGs
- Built with vanilla TypeScript and Canvas 2D
- No frameworks, no dependencies, just pure web tech
