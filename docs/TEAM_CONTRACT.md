# Team Contract — Harmonic Relay & Echo Circuit

This contract defines the shared interface between **Role A (`INTEGRATION_LEAD` / `feature/team1-relay-mechanic`)** and **Role B (`LEVELS_AND_POLISH` / `feature/team2-levels-polish`)** so level designs and HUD/polish integrate cleanly with the core gameplay systems without merge conflicts.

---

## 1. Signature Mechanic: Harmonic Relay — The Echo Circuit

**Concept:** Ancient relay pylons emit a timed harmonic pulse when activated by the player, temporarily solidifying linked **Phase Bridges** across gaps on the matching circuit channel.

### System & Entity Responsibilities
- **`src/systems/InputManager.ts`**: Captures `KeyE` (plus touch `'interact'` action) and exposes `input.consumeInteract()`.
- **`src/entities/HarmonicRelay.ts` (`type: "relay.harmonic"`)**: Interactive pylon placed on solid ground. Detects player proximity (`58 px`), shows `[E] PULSE`, displays channel badge (`CH-A`, `CH-B`, `CH-C`) and local countdown bar, and emits expanding pulse rings when triggered.
- **`src/entities/PhaseBridge.ts` (`type: "bridge.phase"`)**: Temporary bridge controlled by a `HarmonicRelay` sharing the same `channel`. Starts dormant (translucent wireframe, `body.enable = false`). When active, uses **one-way top-only collision** (`checkCollision.down/left/right = false`) so the player can never get wedged inside a bridge.
- **`src/systems/EchoCircuit.ts`**: Owned by `GameScene`. Manages per-channel countdown timers, draws dashed conduit tethers from relays to matching bridges, flashes bridges amber during the final `1600 ms`, triggers a `260 ms` grace flicker at expiration before disabling collision, and cleans up on scene `shutdown`.

---

## 2. Level JSON Object Schema (Authoritative)

All custom entities follow `SpawnSpec` (`src/types.ts`) and are registered in `src/content/index.ts`. Coordinates `x` and `y` are **tile coordinates** (same as `coin`, `goal`, `enemy.walker`).

### Harmonic Relay (`relay.harmonic`)
Place `y` on the empty tile **directly above** a solid floor tile (the 32×48 pylon shifts `-8 px` vertically so its pedestal sits flush on the floor).

```json
{
  "type": "relay.harmonic",
  "x": 8,
  "y": 15,
  "channel": "a",
  "durationMs": 7000
}
```

| Field | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `type` | `"relay.harmonic"` | required | Registered entity key |
| `x`, `y` | `number` | required | Tile coordinates above solid ground |
| `channel` | `string` | `"a"` | Case-insensitive (`"a"`, `"b"`, `"c"`) linking to `bridge.phase` |
| `durationMs` | `number` | `6000` | Active duration in ms (minimum clamped to `2000`) |

### Phase Bridge (`bridge.phase`)
```json
{
  "type": "bridge.phase",
  "x": 26,
  "y": 14,
  "channel": "a",
  "widthTiles": 3
}
```

| Field | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `type` | `"bridge.phase"` | required | Registered entity key |
| `x`, `y` | `number` | required | Center tile coordinates of the bridge |
| `channel` | `string` | `"a"` | Must match the controlling `relay.harmonic` `channel` |
| `widthTiles` | `number` | `3` | Width in 32 px tiles (minimum `1`) |

### Checkpoint (`checkpoint`)
Place `y` on the empty tile **directly above** a solid floor tile.

```json
{ "type": "checkpoint", "x": 39, "y": 13 }
```

### Additional Cast & Collectibles
- **Echo Sentinel (`enemy.sentinel`)**: `{ "type": "enemy.sentinel", "x": 29, "y": 10, "range": 2, "speed": 65 }` (`range` in tiles from spawn; `150` pts when stomped).
- **Echo Relic (`relic`)**: `{ "type": "relic", "x": 58, "y": 6 }` (`50` pts total: `10` coin + `40` bonus; increments `gameState.relicsCollected`).

---

## 3. Reset, Checkpoint, and EventBus Contract

### Death & Restart Behavior
- **Death respawn:** `GameScene.killPlayer()` calls `this.scene.restart({ levelId, fromCheckpoint: true })`. `GameState.startLevel(id, true)` preserves `gameState.checkpoint` for the current level and `EchoCircuit` destroys and recreates all relays/bridges in their clean dormant state.
- **Full level restart (`R` or Pause → Restart):** Restarts with `fromCheckpoint: false`, clearing `gameState.checkpoint` and resetting relays/bridges.

### EventBus Events (`src/types.ts` → `GameEvents`)
Role B's `HudScene` subscribes to these events without coupling directly to `GameScene`:
- `'relay:prompt'`: `{ visible: boolean; channel?: string }`
- `'relay:activated'`: `{ channel: string; durationMs: number; remainingMs: number }`
- `'relay:expired'`: `{ channel: string }`
- `'checkpoint:activated'`: `{ levelId: string; x: number; y: number }`
- `'audio:muted'`: `{ muted: boolean }`

---

## 4. Level Design Guidelines for Role B
1. Always pair each `bridge.phase` with a reachable `relay.harmonic` sharing the same `channel` before the gap.
2. Keep required flat jumps `<= 4` tiles (`128 px`) and upward jumps `<= 3` tiles (`96 px`) unless assisted by a spring (`S`).
3. Design early relay puzzles over a safe recessed floor so players learn `[E] PULSE` without unfair deaths.
4. Run `npm run validate` after every level JSON edit and keep `npm run check` green.
