# Team Workflow & GitHub Collaboration Guide

This repository uses a two-developer workflow built around a single canonical `main` integration branch.

- **Repository URL:** `https://github.com/sauda-azam/Decodify.git`
- **Canonical / Integration Branch:** `main` (current baseline `f025412` includes merged `feature/team1-relay-mechanic` and `feature/team2-levels-polish`)
- **Core Rules:**
  - Never commit unfinished work directly to `main`.
  - Never force-push (`--force` / `-f`), never run `git reset --hard` or `git clean -fd`, and never automatically merge PRs without review.
  - Never overwrite teammate work; preserve both contributions during integration.

---

## 1. Branch Names & Ownership

| Role | Active Branch | Notes |
| :--- | :--- | :--- |
| **Team Lead (Dev 1)** | `feature/team1-core` | Branched from `origin/main` (`f025412`) for core gameplay polish, mechanic refinement, technical reliability, and final integration (supersedes merged `feature/team1-relay-mechanic`). |
| **Developer 2 (Dev 2)** | `feature/team2-levels-polish` | Level design, themes, HUD/menu polish, and E2E/world verification. |

For shared files (`src/types.ts`, `src/levels/worlds.ts`, `package.json`, `README.md`, `tests/e2e/smoke.spec.ts`), coordinate before editing so interface changes land cleanly.

---

## 2. Commit Rules

- Operate progressively: `INSPECT -> PLAN -> IMPLEMENT -> TEST -> COMMIT -> PUSH -> REPORT -> STOP`.
- Keep every phase/milestone in its own focused commit; never bundle unrelated features into one commit.
- Use clear conventional prefixes:
  - `feat:` new mechanic, entity, level, or UI feature
  - `fix:` bug fix or collision/lifecycle/validation fix
  - `test:` unit or E2E test coverage
  - `docs:` `README.md`, `docs/TEAM_CONTRACT.md`, `docs/TEAM_WORKFLOW.md`
  - `chore:` repository setup or non-runtime cleanup

---

## 3. Synchronization Instructions

Always check status and fetch `origin` before creating or updating a branch:

```bash
git status --short --branch
git fetch --all --prune
git switch main
git pull --ff-only origin main
```

Create or switch to your assigned branch:

```bash
# Team Lead
git switch -c feature/team1-core origin/main
# or if it already exists:
git switch feature/team1-core

# Developer 2
git switch feature/team2-levels-polish
```

When `main` receives merged work from your teammate, merge `origin/main` into your active feature branch (never rebase a pushed shared branch):

```bash
git fetch --all --prune
git merge origin/main
```

---

## 4. Pull-Request & Verification Workflow

Before committing and pushing:
1. Inspect `git status` and `git diff --cached` to confirm `.env.local`, `node_modules/`, `dist/`, and secrets are **not** staged.
2. Run the verification suite (use `npm.cmd` in Windows PowerShell if execution policy blocks `npm`):
   ```bash
   npm run validate
   npm run typecheck
   npm test
   npm run build
   npm run check
   ```
3. Push to your assigned remote branch:
   ```bash
   git push -u origin <your-feature-branch>
   ```
4. Open a Pull Request on GitHub:
   - **Base:** `main`
   - **Compare:** `feature/team1-core` (or `feature/team2-levels-polish`)
   - Document summary, modified files, and verification results. Do not auto-merge.
5. During integration, inspect all conflicted hunks manually so both developers' features remain intact, then re-run `npm run check` (`exit 0`) and `npm run test:e2e`.
