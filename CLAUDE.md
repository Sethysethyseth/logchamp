# CLAUDE.md  (LogChamp - Claude Code specifics)

> All shared agent context - project, stack, conventions, UI architecture,
> the command-running gate, verify-before-trust, durable gotchas - lives in
> AGENTS.md (single source, imported below). This file holds ONLY what is
> specific to Claude Code. Current work-state: `docs/HANDOFF.md`. Full
> stable context: `WORKOUTDB_MASTER_PROMPT_17.md` (planning work only).

@AGENTS.md

---

## Start of every session (desktop or cloud)

1. **Desktop: `node scripts/sync.mjs` first** - pulls `dev`, refreshes
   installs, and names anything stuck on this computer. Then
   `node scripts/open-work.mjs` - lists branches with work not on `main`
   and their HANDOFF top notes. `main`'s HANDOFF only knows what merged;
   if a branch is listed that HANDOFF's "Open branches" table does not
   name, that branch's HANDOFF is the newer truth.
2. Read `docs/HANDOFF.md` on your branch.
3. Know where you run: **cloud** = Linux, bash, `/home/user/logchamp`, a
   fresh `claude/*` branch, cannot open vercel.app pages (the Render API
   and the staging API do work). **Desktop** = Windows, PowerShell, a
   clone at `~\logchamp` on either of Seth's two computers (below). AGENTS.md marks rules that only
   apply to one of them.

## Two computers, one GitHub (Seth, Dec 25, 2026)

- Seth works from two Windows computers. Both use a plain clone at
  `~\logchamp`, on `dev`, OUTSIDE OneDrive. GitHub is the only thing that
  carries work between them. Which has what: HANDOFF "Lanes + verification".
- **End of every desktop session:** commit and push, then
  `node scripts/sync.mjs --check` must show nothing stuck here. Unfinished
  work goes to a pushed `wip/<topic>` branch with a row in HANDOFF "Open
  branches". Never leave it uncommitted or in a stash.
- Env files and `C:\dev\secrets` never travel by git (the repo is PUBLIC).
  Seth moves them himself.
- `OneDrive\Desktop\Cursor\workout-db`, the retired checkout, was deleted
  Dec 26, 2026 (Seth). If a copy turns up, never work or commit there.

## How we work (Seth, Dec 21, 2026: Cursor is retired)

- **Opus plans and reviews; a Sonnet agent builds.** The Opus session
  settles the design, writes the task block (`author-task-block`), hands
  it to a Sonnet `builder` subagent in its own worktree (`dispatch-unit`),
  reviews and lands the result on `dev` (`land-unit`), then dispatches the
  next. At wave end it stops for Seth's smoke. Then optionally the gate
  (`pre-main-review`), then `push-to-main`.
- **Small work stays in-seat.** A fix, a doc edit or a design prototype
  that costs less to do than to brief is done directly by the session
  Seth is talking to. A HANDOFF top note records it.
- Seth asked for this split, so launching the builder needs no further
  ask. Other subagents only when he asks, or for the two jobs the skills
  name: report blocks and the wave-end light smoke (`land-unit` 6).
- History of the Cursor relay (v3-v5.3):
  `docs/specs/autonomous-cursor-dispatch.md`. Not current doctrine.

## Desktop and cloud must not trip over each other

- Branch model (Dec 5): `dev` is home - cut from it, land on it (staging
  deploys it); `main` only ever fast-forwards to `dev` via `push-to-main`.
  Desktop works on `dev` directly; a cloud seat (can push only its own
  branch) works on a branch cut from `dev`.
- **Cloud seat, end of work:** push your branch, then OPEN A PULL REQUEST
  into `dev` (base `dev`) with a short summary + the smoke list, and MERGE
  IT YOURSELF once CI is green (Seth, Dec 22, 2026), so his one staging
  link always shows the newest work. Leave it open, and say why, only when
  it needs a migration first, CI is red, or he asked to see it before it
  lands. Only your own PRs, only into `dev`. If you cannot open a PR, say so and give him the compare URL
  `https://github.com/Sethysethyseth/logchamp/compare/dev...<branch>`.
  Your branch is not "landed" until it is in `dev`.
- **Cloud seat: NEVER push your branch (or anything but `dev`) to
  `main`.** Main must never get a commit `dev` lacks, or `dev` stops
  fast-forwarding into it. `push-to-main` from the cloud runs only once
  your PR is merged, and ships `origin/dev`.
- **Cloud seat: migrations go to the desktop.** The cloud has no
  `server/.env` (staging DB) and no prod secrets file, so it cannot run
  "migrate staging" or "migrate prod". If the work needs one, say so in
  the PR and HANDOFF, and tell Seth to run it from a desktop session
  BEFORE the dependent code deploys (ordering invariant, gate item 3).
  Same for branch deletion / pruning (desktop only).
  Never commit on another session's branch unless Seth says so.
- Leaving work off `dev` = add or update its row in HANDOFF "Open
  branches", so the next `open-work` run explains it.
- Staging Render stays on `dev`. Point it elsewhere only on Seth's say,
  and point it back after (check HANDOFF deploy state or the Render API).

## Claude-Code-specific environment

- NEVER set `ANTHROPIC_API_KEY` - subscription login auth; an env key bills
  per-token silently. (About THIS environment's auth only - the app's own
  server-side key is a separate, deliberate choice; analytics spec
  section 8.)
- `.claude/settings.local.json` is per-machine (gitignored). Destructive ops
  are deliberately NOT allowlisted - they must always prompt (gate item 4).
- Project skills (`.claude/skills/`): `land-unit`, `author-task-block`,
  `dispatch-unit`, `pre-main-review` (optional since Dec 5), `push-to-main`
  (one trigger, then straight through; halts only on dirty / unpushed,
  non-fast-forward, migrations prod lacks, red lanes, rejected push). The Sonnet builder is
  defined in `.claude/agents/builder.md`. Schema deploy is deliberately
  NOT a skill - the RUNBOOK ritual's friction is a feature.
- `scripts/check-hex.mjs` is the tokens-only tripwire for UI changes.
