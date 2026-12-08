# Team Contract — Architecture, Mechanics & Integration

This contract defines the shared architecture, interfaces, file ownership, and integration requirements between **Team Lead (`feature/team1-core`, formerly `feature/team1-relay-mechanic`)** and **Developer 2 (`feature/team2-levels-polish`)** on top of the canonical `main` baseline (`f025412`).

---

## 1. Architecture & Scene Lifecycle

- **Entry & Registry (`src/main.ts`, `src/content/index.ts`, `src/core/Registry.ts`):** Importing `@/content` registers all entity factories by `type` string (`SpawnSpec`). `LevelManager` constructs maps and spawns registered objects without hardcoding level-specific logic.
- **Scene Flow (`src/config/game.ts` → `SCENES`):**
  - `BootScene` -> `PreloadScene` -> `TitleScene` (`src/scenes/BootScene.ts`)
  - `LevelSelectScene` (`src/scenes/LevelSelectScene.ts`): renders `WORLDS` (`src/levels/worlds.ts`), reads `SaveManager`, keeps the `U` judge unlock-all shortcut working.
  - `GameScene` (`src/scenes/GameScene.ts`): builds `LevelManager`, `Player`, `EchoCircuit`, `TuningPanel`, optional non-blocking AI guidance (`src/ai/guardian.ts`), and launches parallel `HudScene`.
  - `HudScene` (`src/scenes/HudScene.ts`): decoupled from `GameScene` via `EventBus` (`src/core/EventBus.ts`).
  - `PauseScene` (`src/scenes/PauseScene.ts`) & `ResultScene` (`src/scenes/ResultScene.ts`): handle resume/restart/quit and end-of-level progression (`nextLevel`, `save.recordBest`, `save.unlock`).
- **Persistent Run State (`src/systems/GameState.ts`, `src/systems/SaveManager.ts`):**
  - `gameState` singleton survives `GameScene` death restarts (`fromCheckpoint: true`) while preserving lives, score, coins, and per-level checkpoint coordinates.
  - `save` (`decodify.save.v1`) tracks unlocked levels and per-level `{ coins, score }` bests.

---

## 2. Entity & Mechanic Interfaces

### Core Registry & Group Ownership
Every entity created via `src/content/index.ts` receives `(scene: GameScene, spec: SpawnSpec)` in **pixel coordinates** (`tileCenter(spec.x, tileSize)`) and adds itself to the appropriate `scene.groups` group (`coins`, `enemies`, `npcs`, `springs`, `hazards`, `platforms`, `relays`, `phaseBridges`, `checkpoints`).

### Signature Mechanic: Harmonic Relay — The Echo Circuit
- **`src/systems/InputManager.ts`:** Captures `KeyE` (and touch `'interact'`) and exposes `input.consumeInteract()`.
- **`src/entities/HarmonicRelay.ts` (`type: "relay.harmonic"`):** Interactive pylon placed on solid ground (`y` on empty tile directly above solid ground; 32x48 sprite shifts `-8 px` vertically). Detects player proximity (`58 px`), shows `[E] PULSE`, displays channel badge (`CH-A`, `CH-B`, `CH-C`) and local countdown bar, and emits pulse rings.
- **`src/entities/PhaseBridge.ts` (`type: "bridge.phase"`):** Controlled by any `HarmonicRelay` sharing the same `channel` (case-insensitive). Dormant by default (`body.enable = false`). Active state uses **one-way top-only collision** (`checkCollision.down/left/right = false`) so the player can never get wedged inside a materializing bridge.
- **`src/systems/EchoCircuit.ts`:** Owned by `GameScene`. Manages per-channel countdown timers, draws dashed conduit tethers, flashes bridges amber during the final `1600 ms`, triggers a `260 ms` grace flicker (`beginGraceDeactivate`) before disabling collision, and cleans up on scene `shutdown`.

### Additional Entities & Cast
- **`checkpoint` (`src/entities/Checkpoint.ts`):** Placed on empty tile above solid ground. Saves respawn position in `gameState.checkpoint` and emits `'checkpoint:activated'`.
- **`enemy.sentinel` (`src/entities/enemies/EchoSentinel.ts`):** Hovering drone (`range`, `speed`), extends `Enemy` (`150` pts when stomped).
- **`relic` (`src/entities/Relic.ts`):** Extends `Coin` with `bonusScore = 40`, `isRelic = true` (`50` pts total; increments `gameState.relicsCollected`).
- **Built-ins (`src/content/index.ts`):** `coin`, `goal`, `enemy.walker`, `platform.moving` (`dx`, `dy`, `speed`), `npc.keeper` (`name`, `lines`, optional `texture`).

---

## 3. Level Format & JSON Schema (`src/types.ts`, `docs/LEVEL_FORMAT.md`)

All levels in `src/levels/world1/` and `src/levels/world2/` must pass `npm run validate` (`src/utils/validateLevel.ts`) and be registered in `src/levels/worlds.ts` (`WORLDS`):
- **Required fields:** `id` (unique string), `world` (number), `name`, `playerStart` (`{ x, y }` not inside solid tile), `legend` (`#` solid, `=` oneway, `^` spike, `S` spring), rectangular `map` (equal-length rows, max `400x400`), `objects` (must include at least one `goal`).
- **Themes (`src/config/theme.ts`):** `"meadow" | "cave" | "dusk" | "foundry" | "observatory"`.

### Custom Object Schemas
```json
{ "type": "relay.harmonic", "x": 8, "y": 15, "channel": "a", "durationMs": 7000 }
{ "type": "bridge.phase", "x": 26, "y": 14, "channel": "a", "widthTiles": 3 }
{ "type": "checkpoint", "x": 39, "y": 13 }
{ "type": "enemy.sentinel", "x": 29, "y": 10, "range": 2, "speed": 65 }
{ "type": "relic", "x": 58, "y": 6 }
```
- `relay.harmonic.durationMs` defaults to `6000` (clamped `>= 2000`).
- `bridge.phase.widthTiles` defaults to `3` (clamped `>= 1`).

---

## 4. EventBus & Input Ownership

### EventBus Events (`src/types.ts` -> `GameEvents`)
`HudScene` subscribes to these without coupling to `GameScene`:
- `'coins:changed'`, `'lives:changed'`, `'score:changed'`, `'level:started'`, `'level:complete'`, `'game:over'`, `'toast'`, `'tuning:changed'`
- `'relay:prompt'`: `{ visible: boolean; channel?: string }`
- `'relay:activated'`: `{ channel: string; durationMs: number; remainingMs: number }`
- `'relay:expired'`: `{ channel: string }`
- `'checkpoint:activated'`: `{ levelId: string; x: number; y: number }`
- `'audio:muted'`: `{ muted: boolean }`

### Input Ownership (Do Not Conflictingly Rebind)
- **Movement (`InputManager.ts`):** `ArrowLeft` / `KeyA`, `ArrowRight` / `KeyD`, `ArrowDown` / `KeyS`, `Space` / `KeyZ` / `KeyW` / `ArrowUp` (Jump).
- **Mechanic Interact (`InputManager.ts`):** `KeyE` (Harmonic Relay pulse; touch `interact` button).
- **Scene Controls (`GameScene`, `PauseScene`, `LevelSelectScene`, `BootScene`):**
  - `Esc` / `P`: Pause / Resume (`Q` in Pause quits to Level Select).
  - `R`: Restart current level (`fromCheckpoint: false`; double-`R` on Title resets save).
  - `M`: Toggle audio mute.
  - `~` (`BACKTICK`): Toggle live `TuningPanel` (`[`, `]`, `-`, `=`, `0`).
  - `U` (Level Select): **Mandatory judge shortcut** (`save.unlockAll(...)`) — must remain functional.
  - `Enter` / `1-9`: Confirm / quick-play selection.

---

## 5. File Ownership & Integration Requirements

| Developer | Branch | Primary File Ownership |
| :--- | :--- | :--- |
| **Team Lead (Dev 1)** | `feature/team1-core` | `src/entities/`, `src/systems/` (core gameplay, `EchoCircuit`, `GameState`, `InputManager`, `SaveManager`), `src/scenes/GameScene.ts`, `src/content/`, `src/ai/`, `src/core/textures.ts`, `src/core/audio.ts`, `tests/unit/`, `docs/TEAM_CONTRACT.md` |
| **Developer 2 (Dev 2)** | `feature/team2-levels-polish` | `src/levels/`, `src/config/theme.ts`, `src/core/background.ts`, `src/systems/LevelManager.ts` theme visuals, `src/scenes/HudScene.ts`, `src/scenes/LevelSelectScene.ts`, `src/scenes/BootScene.ts`, `src/scenes/PauseScene.ts`, `src/scenes/ResultScene.ts`, `src/ui/`, `README.md`, `docs/TEAM_WORKFLOW.md` |
| **Shared (Coordinate First)** | Both | `src/types.ts`, `src/levels/worlds.ts`, `package.json`, `tests/e2e/smoke.spec.ts` |

### Integration & Hackathon Gates
1. Keep **Decodify** name unchanged on Title screen, `index.html`, `package.json`, and `README.md`.
2. Keep `U` unlock-all shortcut working in `src/scenes/LevelSelectScene.ts`.
3. Never hardcode API keys in `src/` or commit `.env.local` / `node_modules/`.
4. Any AI feature must remain non-blocking and work cleanly offline with zero console errors.
5. `npm run check` (`validate`, `typecheck`, `test`, `build`) must exit `0` before merging.
