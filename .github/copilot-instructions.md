# Copilot Coding Agent Instructions for tbrpg

A 16-bit retro RPG (Final Fantasy style) built in vanilla TypeScript → JavaScript, rendered on Canvas 2D with pixel-perfect output.

## Critical Constraints
1. No Node.js or npm—vanilla browser environment only.
2. Vanilla HTML/JS/CSS—no frameworks.
3. All JavaScript is generated from TypeScript (commit .ts only).
4. Use `tsc` with `src/tsconfig.json` (no bundlers). Output goes to `web/app/`.
5. Version is stored in `web/game.json` and mirrored in `CHANGELOG.md`.
6. One branch per feature/chore/bug; one focused PR per change.
7. 16-bit aesthetic: no anti-aliasing; pixel-perfect sprites.
8. Pixel art via AI generation (no filters on render).
9. Input: keyboard/mouse + Gamepad API; HD and UHD supported via integer scaling.
10. No web frameworks. Build from scratch.
11. Canvas 2D app only (no WebGL).
12. Use `.workspace/` or temp files for agent plans; do not commit.

## Architecture
- `src/` TypeScript source → compiled to `web/app/`.
  - `tbr-engine.ts`: Engine singleton. Game loop, scene registry, scaling.
  - `types.ts`: `Action`, `InputState`, `GameObject`, `Scene`.
  - `imports.ts`: Optional init wiring / registry.
  - `base/`: `baseGameObject.ts` for entity base class.
  - `controls/`: `keyboardmouse.ts`, `gamepad.ts` normalize inputs to `Action`.
  - `rendering/`: `canvasLayer.ts` for pixel-perfect layers.
  - `sound/`: `effects.ts`, `music.ts` via Web Audio API.
  - `world/`: Scenes like `overworld.ts`, `battle.ts`, plus menus.
- `web/`: Browser host.
  - `index.html`: Creates canvas and loads a single module entry `./app/tbr-engine.js`.
  - `style.css`: Fullscreen canvas and basic theme.
  - `game.json`: Version + config (e.g., start scene, difficulty).

## Menus (Required)
- Types of menus: Title, Save/Load, Merchant, Dialog, Items, Stats, Equipment.
- Menu Pattern:
  - Implement as scenes (`Scene`) or as UI overlays owned by scenes.
  - Expose `init/update/render/destroy` and accept inputs via normalized `Action`.
  - Use a simple model: `items: MenuItem[]`, `selectedIndex`, `onConfirm(item)`.
  - Rendering: fixed-width pixel font with `fillText()`, highlight selected row with a solid rect.
  - Recommended OOP: extend a reusable `MenuBase` rather than duplicating list logic.
- Title Scene:
  - Options: Start, Continue (if save exists), Options, Quit (if applicable).
  - On Confirm(Start): transition to `overworld`.
- Save/Load:
  - Use `localStorage` for now; JSON serialize save state.
- Merchant/Inventory/Equipment/Stats:
  - Reuse the same list-based menu component; pass different data models.

## Patterns & Conventions
- Engine singleton `engine`—import or use `window.engine` in HTML.
- Scenes implement: `init()`, `update(dt)`, `render(ctx)`, `destroy()`.
- Input normalized to `Action`: Up, Down, Left, Right, Confirm, Cancel, Menu.
- Pixel perfect: `ctx.imageSmoothingEnabled = false`; virtual size 320×180; integer scale to fit HD/UHD.
- Draw order: background → entities → UI.

## Code Style & Comments
- Comment aggressively in TypeScript: file headers (purpose), class JSDoc, method JSDoc (params/returns), and inline rationale where logic is non-obvious.
- Favor readability: consistent spacing, small methods, descriptive names; keep modules focused and short.
- JS output may strip comments using `tsconfig` (set `removeComments: true`); TS sources must remain richly commented.
- Keep comments accurate during refactors; remove outdated notes immediately.

## OOP & Base Classes
- Prefer clear base classes; avoid ad-hoc class proliferation.
- Base classes:
  - `base/baseGameObject.ts`: shared transform/state with `update(dt)` and `draw(ctx)`; extend for player, enemies, NPCs.
  - Menu base (recommended): abstract list-menu with `items`, `selectedIndex`, `handleAction(action)`, `render(ctx)`, `onConfirm(item)`.
- Scenes can be classes implementing `Scene` or plain objects; keep a consistent approach per feature.
- Share cross-cutting logic via small helpers under `rendering/`, `controls/`, and `sound/`.

## Build & Run
- Compile:
  ```bash
  tsc -p src/tsconfig.json
  ```
- Open `web/index.html` via a static server or file URL. Scripts load from `web/app/`.
- Debug: enable source maps in tsconfig if needed (optional), then use DevTools.

## Implementation Guidance
- New scenes under `src/world/`; register via `engine.register(name, scene)`.
- New entities extend `baseGameObject.ts` and live under `player/` or `enemies/`.
- New input mappings in `controls/`, emit `Action` flags.
- Assets: `web/assets/{sprites,audio}/` (PNG with hard edges, OGG/MP3 loops for music).
- Versioning: update `web/game.json#version` and add an entry in `CHANGELOG.md`.
- Branching: `feat/*`, `fix/*`, `chore/*` etc; one PR per logical change.

## Entry Point Model
- Single module entry: only include `./app/tbr-engine.js` in `index.html`.
- Import and register all scenes inside `tbr-engine.ts` (e.g., `import "./world/overworld.js"`).
- Perform bootstrapping (canvas lookup, `engine.init`, `engine.start`) inside `tbr-engine.ts` on `DOMContentLoaded`.

If any part is unclear, open an issue or PR with questions and we’ll refine this doc.
