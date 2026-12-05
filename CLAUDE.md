# CLAUDE.md  (LogChamp - Claude Code specifics)

> All shared agent context - project, stack, conventions, UI architecture,
> the command-running gate, verify-before-trust, durable gotchas - lives in
> AGENTS.md (single source, imported below). This file holds ONLY what is
> specific to Claude Code. Current work-state: `docs/HANDOFF.md`. Full
> stable context: `WORKOUTDB_MASTER_PROMPT_17.md` (planning work only).

@AGENTS.md

---

## Start of every session (desktop or cloud)

1. `node scripts/open-work.mjs` - lists branches with work not on `main`
   and their HANDOFF top notes. `main`'s HANDOFF only knows what merged;
   if a branch is listed that HANDOFF's "Open branches" table does not
   name, that branch's HANDOFF is the newer truth.
2. Read `docs/HANDOFF.md` on your branch.
3. Know where you run: **cloud** = Linux, bash, `/home/user/logchamp`, a
   fresh `claude/*` branch, cannot open onrender.com / vercel.app pages
   (the Render API works). **Desktop** = Windows, PowerShell, OneDrive
   checkout, `C:\dev\worktrees\` lanes. AGENTS.md marks rules that only
   apply to one of them.

## Two ways to work (Seth picks; both are normal)

- **Direct, in-seat** (the usual cloud mode since Nov): Seth asks, this
  session builds, verifies (lanes + the cloud smoke rig for UI), commits
  on its branch, gets it onto `dev` (a cloud seat: PR into `dev`, below),
  and `push-to-main` ships `dev` when Seth says so. No task
  blocks, no Cursor. A HANDOFF top note records it.
- **The relay** (waves): Opus authors unit blocks (`author-task-block`),
  Claude Code dispatches them to Cursor (`dispatch-unit`), audits and
  lands each delivery (`land-unit`), and at wave end stops for Seth's
  smoke. Then optionally the gate (`pre-main-review`), then
  `push-to-main`. Cursor never commits or edits HANDOFF. Full doctrine,
  seat roles and the v3-v5.3 history: `docs/specs/autonomous-cursor-dispatch.md`
  (appendix at the end).

Seats: Opus = frontier (block authoring, design, escalations, the gate);
Sonnet = resident relay driver (audit + land, bounces ambiguity up).
Fable left the frontier seat July 18; it may still be offered
as a Cursor model - never plan around it. Grunt search for the
frontier rituals fans out to CURSOR report lanes, not Claude subagents -
one exception: the wave-end light smoke runs in a Sonnet subagent
(`land-unit` section 6).

## Desktop and cloud must not trip over each other

- Branch model (Dec 5): `dev` is home - cut from it, land on it (staging
  deploys it); `main` only ever fast-forwards to `dev` via `push-to-main`.
  Desktop works on `dev` directly; a cloud seat (can push only its own
  branch) works on a branch cut from `dev`.
- **Cloud seat, end of work:** push your branch, then OPEN A PULL REQUEST
  into `dev` (base `dev`) with a short summary + the smoke list, and give
  Seth the link - he merges it on GitHub (or a desktop session does). If
  you cannot open a PR, say so and give him the compare URL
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
  non-fast-forward, red lanes, rejected push). Cursor never loads skills -
  anything Cursor needs stays in AGENTS.md. Schema deploy is deliberately
  NOT a skill - the RUNBOOK ritual's friction is a feature.
- `scripts/check-hex.mjs` is the tokens-only tripwire for UI changes.
