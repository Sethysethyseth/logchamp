# Task queue

Opus writes unit-scale task blocks as files here and hands each one to a
Sonnet builder agent (Seth, Dec 21, 2026; Cursor did this before).
`QUEUE.md` is the index, `_TEMPLATE.md` is the block format. Older blocks
say "Cursor" and "DELIVERY.md": read "the builder" and "its report".

Part of the poor-mans-agentic-workflow experiment - design rationale and
public-repo tracking live in `docs/specs/poor-mans-agentic-workflow.md`.

---

## The loop

1. **Author (Opus):** writes `docs/tasks/<unit>.md` from `_TEMPLATE.md`,
   adds it to `QUEUE.md` as `QUEUED`, commits and pushes. Skill:
   `author-task-block`.
2. **Dispatch (Opus):** launches the `builder` agent in its own worktree,
   flips the unit `DISPATCHED`. Skill: `dispatch-unit`.
3. **Build (Sonnet):** implements, runs the lanes, reports, stops. No git,
   no HANDOFF, no scope creep.
4. **Review + land (Opus):** audits the report against the worktree,
   re-runs the lanes fresh, fixes or bounces, commits, flips the status,
   updates `docs/HANDOFF.md`. Skill: `land-unit`.

Bugs enter the queue as DIAGNOSIS blocks first (root cause + evidence +
proposed fix, no code changes); the fix block dispatches
after the reviewer verifies the reasoning. Two blocks with fully disjoint
FILES TO TOUCH may be dispatched back-to-back and reviewed in one session
(one commit per unit).

Seth's whole job: authoring go-aheads, bug reports, staging smoke
sign-off, and the gate items (main merges, prod, migrations).

## Statuses (tracked in QUEUE.md, single writer = Claude Code)

- `DRAFT` - block exists but not final; do not dispatch.
- `QUEUED` - authored, committed, ready to dispatch.
- `DISPATCHED` - a builder is working on it.
- `AWAITING-REVIEW` - the builder reported.
- `LANDED <sha>` - reviewed and committed.
- `BOUNCED` - review failed; block updated with what to fix, back to QUEUED.

The builder NEVER edits `QUEUE.md`, task files, or anything in `docs/` - same
single-writer rule as HANDOFF.

## Authoring rules

- Use `_TEMPLATE.md` (standing footer baked in).
- Filename: `<unit-id>-<slug>.md`, lowercase (e.g. `a5-exercise-picker.md`).
- The block must be fully self-contained: the builder gets NO chat context beyond
  the dispatch line. If the block needs a decision that isn't made yet, it's
  DRAFT, not QUEUED.
- `MODEL: sonnet` for the builder; `MODEL: opus (in-seat)` when Opus
  builds it itself. Older headers (`auto`, `fable`, ...) are history.
- Prefer bigger coherent units: each builder pays a fixed cost to load
  context.
