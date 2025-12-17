# Plan: Scene Backgrounds & Biome System

## Overview
Implement a biome-based background system for scenes. Each biome has a cohesive visual style, and scenes reference backgrounds that match their biome context. Backgrounds are pixel-art, fullscreen or tiled, with optional parallax layers for depth.

## Goals
1. Establish core biome identities and visual palette rules
2. Create BackgroundManager for asset loading and caching
3. Integrate backgrounds into existing scenes (title, overworld, town, battle, etc.)
4. Support AI-generated pixel art with consistent prompts per biome
5. Allow future biome mechanics (encounter rates, NPC types, etc.) to tie to backgrounds

## Core Biomes

| Biome | Primary Scenes | Palette | Notes |
|-------|---|---|---|
| **Grassland** | Overworld plains, starting area | Greens, sky blue, browns | Rolling hills, grass, simple trees |
| **Forest** | Shallow & deep woods | Dark greens, shadows, browns | Dense trees, undergrowth |
| **Mountain** | Mountain pass, foothills | Grays, whites, dark rocks | Steep terrain, peaks, rocky outcrops |
| **Cave/Dungeon** | Caves, dungeons, mines | Dark grays, stone, reds | Stone walls, stalactites, eerie lighting |
| **Town/Village** | Village, merchant area | Warm browns, reds, yellows | Buildings, roofs, paths |
| **Water/Beach** | Coastal areas, lakeside | Blues, sandy yellows, whites | Water, sand, cliffs |
| **Boss/Castle** | Boss lairs, castle | Purple/dark blues, gold accents | Ornate, threatening, grand scale |

## Technical Implementation

### 1. BackgroundManager (new class)

**File:** `src/rendering/backgroundManager.ts`

```typescript
interface BackgroundAsset {
  biome: string;
  name: string;
  imagePath: string; // e.g., "grassland/plains"
  tileWidth?: number; // if tiled
  tileHeight?: number;
  parallaxLayers?: ParallaxLayer[];
}

interface ParallaxLayer {
  imagePath: string;
  offsetY: number;
  scrollSpeed: number; // 0.0 - 1.0, where 1.0 = camera speed
}

class BackgroundManager {
  private cache: Map<string, HTMLImageElement> = new Map();
  private assetRegistry: Map<string, BackgroundAsset> = new Map();

  /**
   * Register a background asset
   */
  registerBackground(key: string, asset: BackgroundAsset): void;

  /**
   * Load and cache a background image
   */
  async loadBackground(key: string): Promise<HTMLImageElement>;

  /**
   * Render background to canvas
   */
  renderBackground(
    ctx: CanvasRenderingContext2D,
    key: string,
    cameraX: number,
    cameraY: number
  ): void;

  /**
   * Get background metadata (biome, size, etc.)
   */
  getBackgroundInfo(key: string): BackgroundAsset | undefined;

  /**
   * Clear cache
   */
  clearCache(): void;
}
```

### 2. Scene Integration

**Update:** `src/types.ts` — add to `Scene` interface:
```typescript
interface Scene {
  // ... existing properties
  backgroundKey?: string; // e.g., "grassland/plains"
  parallaxEnabled?: boolean; // default false
}
```

### 3. Asset Structure

**Directory layout:**
```
web/assets/backgrounds/
  ├── grassland/
  │   ├── plains.png (320×180 or larger)
  │   ├── village.png
  │   └── parallax/
  │       ├── clouds-far.png
  │       └── grass-near.png
  ├── forest/
  │   ├── shallow.png
  │   ├── deep.png
  │   └── parallax/
  │       ├── canopy.png
  │       └── underbrush.png
  ├── cave/
  ├── water/
  ├── town/
  └── castle/
```

### 4. Scene Registration

**Update:** `src/tbr-engine.ts` — register backgrounds in engine init:
```typescript
// Register all background assets
backgroundManager.registerBackground("grassland/plains", {
  biome: "grassland",
  name: "Plains",
  imagePath: "assets/backgrounds/grassland/plains.png",
  parallaxLayers: [
    { imagePath: "assets/backgrounds/grassland/parallax/clouds-far.png", offsetY: 0, scrollSpeed: 0.3 },
    { imagePath: "assets/backgrounds/grassland/parallax/grass-near.png", offsetY: 160, scrollSpeed: 0.7 }
  ]
});
```

### 5. Rendering Integration

**Update:** `src/world/overworld.ts` and other scenes to:
1. Set `backgroundKey` on scene init
2. Render background first in render loop (before entities)

```typescript
update(dt: number): void {
  // ... existing logic
}

render(ctx: CanvasRenderingContext2D): void {
  // Render background first
  if (this.backgroundKey) {
    engine.backgroundManager.renderBackground(ctx, this.backgroundKey, this.camera.x, this.camera.y);
  }
  
  // Render entities, NPCs, UI on top
  // ... existing render logic
}
```

## Implementation Phases

### Phase 1: BackgroundManager & Infrastructure
- [ ] Create `src/rendering/backgroundManager.ts`
- [ ] Add `backgroundKey` to Scene interface
- [ ] Add BackgroundManager instance to TBREngine
- [ ] Implement basic image loading and caching

### Phase 2: Asset Directory Setup
- [ ] Create biome directories under `web/assets/backgrounds/`
- [ ] Placeholder PNGs for each biome (can be 1px colored squares initially)
- [ ] Define parallax layer structure

### Phase 3: Scene Integration
- [ ] Update title scene with background
- [ ] Update overworld scene with grassland background
- [ ] Update town/village scene with town background
- [ ] Update battle scene with appropriate background

### Phase 4: Polish & Parallax
- [ ] Implement parallax scrolling in BackgroundManager
- [ ] Add parallax layers to key scenes
- [ ] Camera integration (track camera offset)

### Phase 5: AI Art Generation
- [ ] Create ComfyUI prompts for each biome
- [ ] Generate pixel-art backgrounds via http://10.5.5.85:8188
- [ ] Import and replace placeholder assets
- [ ] Validate consistency per biome

## AI Prompt Templates

**Example for Grassland:**
```
16-bit retro RPG pixel art, grassland biome. 320x180 pixels. Lush green meadow, blue sky, distant hills, 2-3 simple trees. Warm palette: greens, sky blues, earthy browns. No anti-aliasing, hard edges only. Game Boy Advance aesthetic.
```

**Example for Forest:**
```
16-bit retro RPG pixel art, forest biome. 320x180 pixels. Dense dark green trees, shadowed undergrowth, narrow path. Cool palette: dark greens, shadows, browns. No anti-aliasing, hard edges. Final Fantasy IV style.
```

## Dependencies
- TBREngine must expose `backgroundManager` public property
- Canvas layer system already handles drawing to context
- Camera system should track parallax offsets

## Milestones
- **Milestone 7a:** BackgroundManager + infrastructure
- **Milestone 7b:** Scene integration
- **Milestone 7c:** AI-generated assets + polish

## Open Questions
- Should backgrounds tile horizontally for larger maps, or stay fixed fullscreen?
- Should parallax layers sync to camera or player position?
- Should biome encounter rates be tied to background (future feature)?
