# Decodify — Echoes of the Forgotten World

**Decodify** is an expanded Phaser 3 + TypeScript 2D platformer built for the **Decode December: Online Preliminary Hackathon**. Expanding on the two-level starter, this submission introduces the **Harmonic Relay — Echo Circuit** mechanic, two new hand-crafted stages across a second world, checkpoints, custom enemies and relics, procedural Web Audio SFX/music, HUD & menu polish, and an optional AI Guardian with deterministic offline fallback.

> **Play Online (GitHub Pages):** https://sauda-azam.github.io/Decodify/ *(auto-deployed from `main` via [deploy-pages.yml](.github/workflows/deploy-pages.yml))*

---

## Quickstart

Requires **Node.js 22.12+ LTS** (`node -v`).

```bash
npm install
npm run dev
```

> On Windows PowerShell, use `npm.cmd` if script execution policies block `npm` (e.g., `npm.cmd install`, `npm.cmd run dev`, `npm.cmd run check`).

Open the printed local Vite URL, click the canvas if needed, and press **Enter** to move from the Title screen to Level Select. On Level Select, press **`U`** at any time to unlock all four stages immediately for judging.

---

## Worlds & Levels

| World | ID | Level Name | Theme | Description |
| :--- | :---: | :--- | :--- | :--- |
| World 1: Meadow Awakening | `1-1` | First Steps | `meadow` | Original starter stage introducing movement, coins, stompable Walkers, spikes, and springs. |
| World 1: Meadow Awakening | `1-2` | The Toolkit | `dusk` | Original starter stage introducing NPCs, vertical one-way platforms, and moving platforms. |
| World 2: Echoes of the Forgotten World | `2-1` | The Resonance Foundry | `foundry` | Underground energy facility that safely teaches the **Harmonic Relay** puzzle loop, introduces **Channel A/B** timed **Phase Bridges**, hovering **Echo Sentinels**, a mid-stage **Checkpoint**, and a secret upper **Echo Relic** alcove. |
| World 2: Echoes of the Forgotten World | `2-2` | The Drowned Observatory | `observatory` | Starlit ruined observatory suspended above an abyss. Combines moving platforms, a multi-tier vertical tower climb with a twin-relic secret dome route, a mid-tower **Checkpoint**, and chained **Channel B -> Channel C** Phase Bridge sequences. |

---

## Original Mechanics & Custom Entities

- **Harmonic Relay — The Echo Circuit (`src/entities/HarmonicRelay.ts`, `src/entities/PhaseBridge.ts`, `src/systems/EchoCircuit.ts`):**
  - Approach any glowing relay pylon (`CH-A`, `CH-B`, `CH-C`) to reveal the `[E] PULSE` prompt, then press **`E`** to emit a harmonic pulse.
  - Dashed energy conduits connect each relay to matching **Phase Bridges**, solidifying them for a timed window (`7.0s–8.0s`) tracked live both above the pylon and in the HUD **Echo Circuit** timer bar.
  - Bridges use **one-way top-only collision** so the player can never get wedged inside a bridge when it activates.
  - **Fair expiration:** In the final `1.6s`, bridges pulse amber with warning ticks, followed by a `260ms` grace flicker before collision disables. All relay states reset cleanly on death or restart.
- **Checkpoints (`src/entities/Checkpoint.ts`):**
  - Touching an ancient obelisk anchors your respawn point for the current level (marked in the HUD as `CP ACTIVE`). Dying respawns you at the checkpoint while preserving lives/score; pressing `R` performs a full level restart.
- **Echo Sentinel (`src/entities/enemies/EchoSentinel.ts`):**
  - Ancient hovering drone patrolling fixed corridors with a smooth sine-wave bob. Stomp from above for `150` points.
- **Echo Relic (`src/entities/Relic.ts`):**
  - Rare crystalline collectibles hidden on upper/skilled routes, worth `50` points (`10` base + `40` bonus).

---

## Controls

| Action | Keys |
| :--- | :--- |
| Move Left / Right | `A` / `D` or `ArrowLeft` / `ArrowRight` |
| Jump (variable height) | `Space`, `W`, `Z`, or `ArrowUp` |
| Duck / Drop-through / Fast-fall | `S` or `ArrowDown` (ducks on solid ground, drops through one-way platforms & Phase Bridges, fast-falls in air) |
| **Pulse Harmonic Relay** | **`E`** (or on-screen `E` button on touch devices) |
| **Toggle Audio Mute** | **`M`** (also clickable in HUD and Pause menu) |
| Confirm / Start / Next | `Enter` |
| Pause / Resume | `Esc` or `P` (`Q` in Pause quits to Level Select) |
| Full Level Restart | `R` (press `R` twice on Title screen to erase save data) |
| Live Physics Tuning | `` ~ `` (backtick) |
| Unlock All Levels (Judge Shortcut) | `U` (on Level Select) |

---

## Polish, Visuals & Audio

- **Procedural Canvas Art (`src/core/textures.ts`, `src/core/background.ts`):** Custom-drawn 2D pixel sprites for Harmonic Relays (dormant/active), Phase Bridges (wireframe/solidified), Checkpoints, Echo Sentinels, Echo Relics, ancient ruined tilesets, starfields, and monolith parallax silhouettes.
- **Procedural Web Audio Synth (`src/core/audio.ts`):** Zero-dependency Web Audio synthesizer generating retro SFX (jump, land, coin, relic chime, stomp, hurt, spring, harmonic relay chord, warning ticks, checkpoint chime, victory fanfare) and an ambient retro loop persisted via `decodify.muted.v1`.
- **Juice & UI (`src/entities/Player.ts`, `src/scenes/`):** Jump/landing dust particles, squash-and-stretch feedback, camera shake on stomps/pulses/hits, unified two-world Level Select grid, HUD Echo Circuit countdown bar, and `CP ACTIVE` indicator.

---

## Optional AI Feature & Offline Fallback

- **Feature (`src/ai/guardian.ts`):** *Contextual Guardian NPC Guidance*. On entering a stage, the game fires a non-blocking background request via `src/ai/client.ts` (`askLines`) passing the level name, theme, whether Harmonic Relays exist, and the player's current death count to tailor the Guardian NPC's 3-line dialogue.
- **Configuration:** Copy `.env.example` to `.env.local` (never committed) and point `FREELLMAPI_URL` / `VITE_AI_BASE_URL` at FreeLLMAPI or any OpenAI-compatible `/v1` endpoint. No API keys are hardcoded in `src/`.
- **Mandatory Offline Fallback:** If `.env.local` is absent or the AI gateway is offline/slow/errors, gameplay and movement are never blocked. `buildOfflineFallbackLines` immediately provides deterministic, context- and death-aware fallback dialogue (including tailored relay timing tips after 2+ deaths).

---

## Asset & Audio Credits

- **Sprites, Tiles & Backgrounds:** 100% original procedural Canvas 2D pixel art generated at boot in `src/core/textures.ts` and `src/core/background.ts` (no external copyrighted assets).
- **Audio & Music:** 100% original procedural Web Audio synthesis in `src/core/audio.ts` (no external audio packs required).
- **Starter Engine & Demo Assets:** Based on the official [Decodify Starter](https://github.com/Forkship/Decodify_Starter) (`public/assets/demo-*.png` remain unused fallback examples from the starter kit).

---

## Verification & Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run check` | Runs Decodify identity check, secret scan, `validate`, `typecheck`, `test`, and `build` |
| `npm run validate` | Validates all level JSON schemas, row widths, spawns, and goals |
| `npm run typecheck` | Runs strict `tsc --noEmit` |
| `npm test` | Runs Vitest unit tests (`math`, `registry`, `saveManager`, `validateLevel`, `worldsAndLevels`, `gameStateAndAi`) |
| `npm run build` | Builds production bundle into `dist/` |
| `npm run test:e2e` | Runs Playwright end-to-end smoke tests |

---

## Demo Video Recording Outline (2–5 Minutes)

1. **0:00 – 2:00 | Live Gameplay & Polish**
   - Boot from Title screen (`DECODIFY`), press `Enter` -> Level Select, press `U` to unlock all stages.
   - Launch **2-1: The Resonance Foundry**, talk to Archivist Lyra, press `E` to pulse Relay A, cross Phase Bridges with audio/particles/HUD timer, activate Checkpoint, collect the upper Echo Relic, and clear the level.
   - Launch **2-2: The Drowned Observatory**, ride the moving platform + Channel A bridge, climb the Astrolabe Tower for the hidden Relic dome, trigger the Checkpoint, and complete the Channel B -> C climax.
2. **2:00 – 3:30 | Technical Architecture**
   - Walk through `src/systems/EchoCircuit.ts`, `src/entities/HarmonicRelay.ts`, `src/entities/PhaseBridge.ts` (one-way collision + fair grace period), `src/entities/Checkpoint.ts`, and `src/levels/world2/2-1.json` / `2-2.json`.
   - Show `npm run validate` and `npm run check` exiting with code `0`.
3. **3:30 – 4:30 | Optional AI & Offline Fallback Proof**
   - Show `src/ai/guardian.ts` + `src/ai/client.ts`.
   - Demonstrate live AI NPC lines if an endpoint is running, then stop the gateway / run without `.env.local` to prove smooth offline fallback and zero console errors.
4. **4:30 – 5:00 | Closing Summary**
   - Recap the cohesive *Echoes of the Forgotten World* identity, Echo Circuit mechanic, procedural audio/art, and verification results.
