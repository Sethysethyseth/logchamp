---
name: dispatch-unit
description: Hand one QUEUED task block to a Sonnet builder agent in its own worktree, then review it with land-unit. Use when running a wave or when Seth says "dispatch <unit>".
---

# Dispatch a unit (Opus hands a block to a Sonnet builder)

Since Dec 21, 2026 (Seth) the builder is a Claude SONNET SUBAGENT, not
Cursor. The Opus session that planned the wave stays open and runs the
whole loop: dispatch -> review (`land-unit`) -> next. Seth's standing
instruction to work this way IS the request to spawn the builder.

## 0. Preconditions

- The block is QUEUED in `docs/tasks/QUEUE.md`, committed and pushed to
  `dev` (a fresh worktree only sees committed files).
- Nothing in flight touches the same files. In doubt = collide = wait.
- `node --version` works here and meets `engines` in `server/package.json`.
  No Node = the lanes cannot run = do not dispatch code blocks; tell Seth.
- A block that touches prod data is refused. A block may WRITE a migration
  file; applying it is AGENTS.md gate item 3, never the builder's.

## 1. Dispatch

- Flip the unit to DISPATCHED in QUEUE.md (note: `builder, sonnet`).
- Agent tool: `subagent_type: "builder"`, `isolation: "worktree"`, and
  this prompt: "Execute docs/tasks/<unit>.md exactly. Expected base:
  <dev SHA>." Confirm the base in the report; a worktree cut from
  anything older is a re-dispatch.
- If `builder` is not listed (the session predates the file), use
  `general-purpose` with `model: "sonnet"` and tell it to follow
  `.claude/agents/builder.md`.
- Tell Seth in one line: "Sonnet is on <unit> (n/N) - <what it does>".
- It runs in the background and reports when done. Do not poll it.

## 2. Parallel work

- REPORT blocks (recon, audit, research, diagnosis: no edits) run freely.
- CODE blocks only with fully disjoint FILES TO TOUCH, tests, CSS and
  barrel files included. One agent per worktree.
- Width 2 by default, 3 at most. They land one at a time.

## 3. When it reports

- Flip to AWAITING-REVIEW and run `land-unit` on its worktree.
- Rework goes to the SAME agent with SendMessage: it still has the context.
- Two bounces on one unit -> stop. Opus fixes it in-seat or re-plans it,
  and tells Seth which.
- Wave complete (n == N) -> STOP and hand over for smoke (`land-unit`
  section 6). Never roll into a review or a merge.
