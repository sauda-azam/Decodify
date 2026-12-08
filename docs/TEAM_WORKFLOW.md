# Team Workflow & GitHub Collaboration Guide

This repository uses a two-developer workflow built around a single shared `main` integration branch.

- **Repository URL:** `https://github.com/sauda-azam/Decodify.git`
- **Default / Integration Branch:** `main`
- **Core Rule:** Never commit unfinished work directly to `main`, never force-push (`--force` / `-f`), and never run `git reset --hard` or `git clean -fd`.

---

## 1. Roles & Branch Ownership

| Role | Branch | Primary Ownership |
| :--- | :--- | :--- |
| **Role A — `INTEGRATION_LEAD`** | `feature/team1-relay-mechanic` | `src/entities/`, `src/systems/` (except `LevelManager` theme visuals), `src/scenes/GameScene.ts`, `src/content/`, `src/ai/`, `src/core/textures.ts`, `src/core/audio.ts`, mechanic & AI unit tests, `docs/TEAM_CONTRACT.md` |
| **Role B — `LEVELS_AND_POLISH`** | `feature/team2-levels-polish` | `src/levels/`, `src/config/theme.ts`, `src/core/background.ts`, `src/systems/LevelManager.ts` tile themes, `src/scenes/HudScene.ts`, `src/scenes/LevelSelectScene.ts`, `src/scenes/BootScene.ts`, `src/scenes/PauseScene.ts`, `src/scenes/ResultScene.ts`, `src/ui/TouchControls.ts`, `README.md`, `docs/TEAM_WORKFLOW.md` |

For shared files (`src/types.ts`, `package.json`, `README.md`, `src/levels/worlds.ts`), coordinate before editing so only one branch modifies a shared interface at a time.

---

## 2. Commit Conventions

Use small, focused commits with clear prefixes:
- `feat:` new mechanic, entity, level, or UI feature
- `fix:` bug fix or collision/validation correction
- `test:` unit or E2E test coverage
- `docs:` `README.md`, `docs/TEAM_CONTRACT.md`, `docs/TEAM_WORKFLOW.md`
- `chore:` repository setup or non-runtime cleanup

---

## 3. Starting Work & Syncing with `main`

Always verify status and sync `main` before creating or updating a feature branch:

```bash
git status --short --branch
git fetch origin
git switch main
git pull --ff-only origin main
```

Create or switch to your role branch:

```bash
# Role A
git switch -c feature/team1-relay-mechanic
# or if it already exists:
git switch feature/team1-relay-mechanic

# Role B
git switch -c feature/team2-levels-polish
# or if it already exists:
git switch feature/team2-levels-polish
```

When `main` receives merged work from your teammate, merge `origin/main` into your active feature branch (do not rebase shared branches):

```bash
git fetch origin
git merge origin/main
```

---

## 4. Pushing & Pull Request Procedure

Before pushing any commit:
1. Check `git status` and `git diff --cached` to confirm `.env.local`, `node_modules/`, `dist/`, and API keys are **not** staged.
2. Run validation and tests:
   ```bash
   npm run validate
   npm run typecheck
   npm test
   npm run build
   ```
   (On Windows PowerShell, use `npm.cmd`.)
3. Push to your role branch:
   ```bash
   git push -u origin <your-feature-branch>
   ```
4. Open a Pull Request on GitHub targeting:
   - **Base:** `main`
   - **Compare:** `feature/team1-relay-mechanic` (or `feature/team2-levels-polish`)
   - Include summary, changed files, testing/validation results, and any integration notes.
5. Role A (`INTEGRATION_LEAD`) reviews and merges only after `npm run check` passes with exit code `0` and all conflicts are resolved cleanly.

---

## 5. Merge Conflict Policy

- Never blindly accept `ours` or `theirs` on code or level JSON conflicts.
- Inspect every conflicted hunk carefully to preserve both teammates' features (for example, keeping both entity factories in `src/content/index.ts` or both world entries in `src/levels/worlds.ts`).
- After resolving any conflict, re-run `npm run check` and verify exit code `0` before committing the merge.

---

## 6. Required Verification Commands

```bash
npm run validate    # Verify all level JSON files under src/levels/
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm test            # Vitest unit tests
npm run build       # Production Vite bundle into dist/
npm run check       # Full pre-submission gate (must exit 0)
```
