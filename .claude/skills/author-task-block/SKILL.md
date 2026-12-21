---
name: author-task-block
description: Author a unit-scale task block for the Sonnet builder contract-first from docs/tasks/_TEMPLATE.md, register it in QUEUE.md, commit AND push. Use in Opus planning sessions when emitting the next block or wave of blocks.
---

# Author a task block (the frontier-seat planning ritual)

Blocks are contracts, not implementations. The builder gets NO chat
context beyond the one-line dispatch prompt - the file must stand alone.

## Inputs first

- `docs/HANDOFF.md` (current state) and the relevant spec in `docs/specs/`.
- Wave planning: grep `docs/HANDOFF-ARCHIVE.md` for prior accepted
  deviations, sequencing flags, and reviewer fixes - they are contract fuel.
- Template: `docs/tasks/_TEMPLATE.md` (standing footer baked in). Format
  rationale when in doubt: `cursor-task-block-template.md` (retired, history).

## Contract-first rules (v4, carried unchanged into v5)

- **Design-of-record units (Nov 13, after the ARENA smoke):** when a
  wave has an artifact / prototype as its design of record, the block
  may only ask for what the artifact SHOWS - quote it by line. If the
  unit needs a state or a look the artifact does not draw, the design
  seat (Opus) draws it there first; the block author never fills the
  gap with invented visual rules. Every UI block carries a STATE MATRIX
  in its acceptance criteria (idle / live workout / resting / finished;
  keyboard open where there is a text box; each layout mode the surface
  has) with "every control on screen and usable - type into every text
  box" in each state, and a side-by-side contact sheet against the
  artifact. Template: ROADMAP "ARENA wave", prevention rules.
- Name the files, the patterns to follow BY NAME, and the observable
  contract. Do NOT write line-level implementation, exact CSS values, or
  JSX placement - the builder makes those choices; acceptance criteria and the
  review lane protect precision. EXCEPTION: judgment-heavy visual units
  where the design detail IS the spec - fully specify those.
- ACCEPTANCE CRITERIA must be machine-checkable: unit lane green, client
  build clean, concrete input -> output examples the reviewer can verify.
  Not vibes.
- Fully self-contained: if the block needs a decision that isn't made
  yet, STATUS stays DRAFT, not QUEUED.
- MODEL is `sonnet` (the builder). A unit too judgment-heavy for Sonnet is
  either specified more tightly or built by Opus in-seat; mark it
  `MODEL: opus (in-seat)`.
- Lanes: assume the DB-free lanes only (`test:unit` + client build) -
  the integration lane needs `server/.env`, which a worktree lacks. A
  block that genuinely needs it says so, and Opus runs that lane.
- Keep the STOP CONDITION standing footer VERBATIM - it carries the
  no-git / no-HANDOFF / no-scope-creep / delivery-report rules.
- Optimize block size (bigger coherent units amortize the builder's
  fixed context-loading cost).

## Variants

- **Diagnosis block (bugs enter here first):** CHANGE says reproduce or
  trace, make NO code changes, and report: root cause
  (file:line, mechanism, why it explains the EXACT symptom), blast
  radius, smallest-correct proposed fix. Fix block dispatches only after
  the reviewer verifies the reasoning.
- **Report block (recon / research / audit):** CHANGE says produce a
  REPORT ONLY - no code changes, no git operations (Opus saves it as a
  `-FINDINGS.md` doc at landing if it should outlive the session). Report blocks are
  report LANES (spec, "Fan-out"): embarrassingly parallel, no landing
  commit. Diagnosis blocks are a special case of this variant.
- **Batching / parallelism (v5.2):** two CONTENT blocks may run
  concurrently (or back-to-back) only if FILES TO TOUCH are fully
  disjoint - including test, CSS, and barrel/index files. If in doubt
  whether they collide, they do: serialize. REPORT blocks parallelize
  freely with anything. One agent per worktree, always; width cap 3.
## Recon before a wave

Opus reads what it needs directly. For a wave bigger than one block, wide
searches can go to report-only Sonnet builders (`dispatch-unit` section 2):
now-state per unit with file:line evidence, competitor research, spec
constraints, and which files each unit would touch. Spot-check any claim
that carries weight. Scope calls, contracts and trade-offs stay with Opus.

## Finish

- Filename: `<unit-id>-<slug>.md`, lowercase, in `docs/tasks/`.
- Register in `docs/tasks/QUEUE.md` as QUEUED with a one-line scope.
- **Every wave ends with a What's New unit** (Oct 8): copy
  `docs/tasks/_WHATS_NEW.md` to `<wave>-wn-whats-new-release.md`, fill its
  RELEASES-TO-WRITE list, and queue it LAST (after any critic round,
  before Seth's smoke). It counts toward N. Pipeline:
  `docs/specs/quality-of-life-wave.md` section 4.
- Commit AND PUSH - `dispatch-unit` preconditions on committed AND
  pushed (the builder's worktree only has committed files).
- Dispatch with `dispatch-unit`, or leave the unit QUEUED for the loop.
