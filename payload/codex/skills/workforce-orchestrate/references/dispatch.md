# Routing and the work packet (Codex)

`{{CODEX_HOME}}/codex-workforce/profiles.json` is the routing record; this file
holds its defaults. A model release updates the record, not the workflow.
Read the record only to route outside the defaults below.

## Presets

Hybrid takes its workers from Claude and everything else from the Economy
column; [Hybrid routing](hybrid.md) has its models, runner, and ladder.

| Role | Economy (default) | Standard | Complex |
| --- | --- | --- | --- |
| Cooperator (user-facing session) | `gpt-6.3-astra`, medium; high by choice | same | same |
| Probe (`workforce_probe`) | `gpt-6-luna`, medium; `gpt-6.2-sol` when judgment is needed | same | same |
| Worker (`workforce_worker`) | `gpt-6-luna`, xhigh | `gpt-6-luna`, xhigh for independently accepted blocks | `gpt-6.2-sol`, low/medium/high by block |
| Connected deliverable, one worker writes it whole | `gpt-6.2-sol`, high | same | same |
| Worker ladder | Luna → Sol | Luna → Sol | Sol only; re-plan at its limits |
| Audit lens (`workforce_auditor`, on demand) | `gpt-6-luna`, xhigh | same | same |
| Progress critic (`workforce_progress_critic`, build/pipeline from 45 minutes) | `gpt-6.2-sol`, xhigh | same | same |
| Block reviewer (`workforce_reviewer`, MODE=block) | `gpt-6.2-sol`, high or xhigh | same | same, when reviewBlock is on or separately required |
| Stage reviewer (`workforce_reviewer`, MODE=stage) | `gpt-6.2-sol`, high or xhigh, only for an integration part no block review covered | same | same |
| Open design | you decide architecture, block boundaries, and how blocks interact before briefing; the worker keeps bounded search, reproduction, the local way to implement, and testing its hypotheses | same | same |

Presets are starting recommendations; explicit task or launch choices, active
task choice, applicable standing preference, and explicit model, effort, or
budget limits take precedence. Economy is the default for described work.
Standard uses Luna for independently acceptable delegated blocks. Complex uses
Sol at low, medium, or high per difficult block, with no automatic xhigh; load
[Complex routing](complex.md) for its selection and effort contract. A user
invocation through `codex-workforce-owner` is an explicit connected-owner
route. The native `codex -p workforce-standard` sets the cooperator's model and
effort for that launch, but the cooperator still chooses authorship by the
deliverable's acceptance boundary, not by the layer name. See SKILL.md for the
small-direct, connected, and independent-block rules. {{#reviewBlock}}The
installed `reviewBlock` switch applies to delegated worker blocks, including
Complex Sol workers; it does not disable the connected-owner review.{{/reviewBlock}}{{^reviewBlock}}The
installed `reviewBlock` switch disables ordinary delegated block review; the
connected-owner review still runs unless the user explicitly prohibits it.{{/reviewBlock}}{{^reviewStage}}, and
stage review is off in this install{{/reviewStage}}. Audit lenses run only on demand
(delegation, step 6). A prompt never changes the running model, so report a
mismatch instead of claiming one. Astra is the cooperator only: never spawn it
as a worker, probe, auditor, critic, or reviewer. The
progress critic is a separate goal monitor, not a reviewer; it does not accept
blocks or replace required reviews. If Sol is
unavailable for a required review, say the block is not independently reviewed
and ask the user; your own reading of the diff is not an independent review.
If Sol is unavailable for the progress critic, report that missing capability
instead of claiming independent coverage.

A connected deliverable gets a fresh Sol xhigh review after project checks,
with the original task and observable contract, `BASE`, `SNAPSHOT`, the complete
immutable `BASE..SNAPSHOT` diff, and all required project-check results. This
review is required unless the user explicitly prohibits it, independent of
`reviewBlock` and `reviewStage`. A previous review substitutes only if it was
fresh Sol xhigh and checked the original contract, complete final diff, all
project checks, and verified corrections after affected checks; a generic high review is not enough. Do not
duplicate a review that meets all of those requirements.

Prices per MTok (checked 2026-12-22): GPT-6.3 Astra $8 in / $40 out, cached
$0.40; GPT-6.2 Sol $2 / $10, cached $0.10; GPT-6 Luna $0.10 / $0.50, cached
$0.01 (effort up to xhigh); above 272k input tokens a request costs about
twice. Claude Sonnet 5.6 $2 / $10, cache read $0.10; Claude Opus 5.6 $4 / $20,
cache read $0.20. Role files omit model and effort on
purpose: the spawn sets them. Sol defaults to low and Luna to medium, so set
effort on every spawn: Economy and Standard workers, auditors, and the progress
critic run at xhigh; the worker of a connected deliverable at high; Complex workers use their per-block effort; a reviewer runs at
high or xhigh, chosen for each review.

## Selection

1. Explicit task/launch profile, active task choice, standing preference, and
   `codex-workforce-owner` selection win; the latest instruction takes
   precedence. Explicit Standard uses Luna for independently accepted blocks;
   explicit Complex uses Sol at the selected effort per block.
2. Without an explicit selection, apply the same acceptance-boundary route:
   direct for a small provable edit, one worker for a connected behavior
   contract, and Economy/Luna for independent blocks. Genuinely difficult
   independent blocks may select Complex automatically. Large mechanical
   volume alone does not qualify; choose ownership by the contract, not layer.
3. A stored or launched choice of Enhanced (removed in policy 1.12.0) runs as
   Standard; say so.
4. Ask once, in the user's language, only before long multi-stage work where
   the choice materially changes the approach and nothing above applies.

Keep PROFILE, its source, WORK_CLASS, and authoring route (`direct`,
`connected-worker`, `connected-owner`, or `independent-worker`) in the task state; agents inherit
them and never ask the user.

## Escalation and budgets

Worker budgets per block, counted by the cooperator:

| Tier | Tool calls | Attempts | Token ceiling | Next tier |
| --- | --- | --- | --- | --- |
| Luna | 600 per run, 1800 per block | 3 | 400k | Sol xhigh |
| Sol, Economy/Standard escalation | no cap | 3 | 500k | the cooperator re-plans or asks the user |
| Sol, connected deliverable | no cap | 3 | 500k | the cooperator re-plans or asks the user |
| Sol, Complex block | no cap | 3 | 500k | the cooperator re-plans or asks the user; no automatic xhigh |

An attempt is spent only by a run that ends without a result: the worker hit
its BUDGET, returned `STATUS: handoff`, or its fix left the finding open. A
submitted block, or a fix that closes its finding, spends no attempt. Tool
calls and tokens count for every run on the block, fixes included. Asking a
stopped worker only for its HANDOFF is not a new run. The counters stay with
the block when it is blocked, submitted, handed off, or put aside for another
block.

Tokens: count the new tokens a worker's thread has processed (input minus
cached input, plus output), all its runs together; a continued thread keeps
counting from its previous total. Use the usage the runtime reports for the
agent; when it reports none, go by attempts and tool calls and say so in the
report. These budgets are instructions; Codex does not enforce them.

The next tier gets a fresh spawn: the original block packet, the current
snapshot, the cooperator's APPROACH, and the worker's HANDOFF; nothing else from
earlier runs. Re-planning does not reset spent budget or drop the outcome.

Sol at xhigh is the top Codex worker tier; Astra is not one. When it does not finish a block, a pricier run is
not the next step: find the cause (the stop, the brief, the split, the way of
checking) and re-plan, or ask the user.

Audit lenses (on demand): a lens with nothing real is retired for the block. An auditor that returns `STATUS: partial` or stops early
is continued with `followup_task` on its NOT_REACHED files. A Luna auditor that
reaches 400k on a block hands its lens to a fresh Sol xhigh auditor on the same
snapshot and round, with its NOT_REACHED files; its findings stay with the
cooperator. Report usage from `/usage` when asked.

## Work packet

```text
TASK: identifier and assignment version; task state file (pipeline)
TIER / RUN: worker model; run number and attempts spent on this block (worker)
WORK_CLASS: build | pipeline
PROFILE / PROFILE_SOURCE: economy | standard | complex | hybrid | custom; explicit | inherited | preference | automatic
AUTHOR_ROUTE: direct | connected-worker | connected-owner | independent-worker; basis in acceptance boundary
REQUEST_KIND: analysis | implementation
ROOT / BRANCH: absolute checkout and agreed branch
USER_OUTCOME: what the user asked for
GOAL: the complete result this block owns
ACCEPTANCE_EXAMPLE: concrete before/after
SCOPE / OUT_OF_SCOPE: what this block covers; what it must not do
PROJECT_RULES: repository instruction files to read first
CONTRACT: what the change must keep (behavior, interfaces, data at the boundaries), quoted with its source (the task, a rule file)
BASE: immutable revision before the implementation; for a connected deliverable's review, the full diff is BASE..SNAPSHOT
INPUTS / SNAPSHOT: exact sources, revision, relevant dirty diff; the immutable tree to read (reviewer: tree:<hash> from scripts/accept.mjs snapshot)
WRITE_SET / DO_NOT_TOUCH: owned files; exclusions
CHECKS: the commands this worker runs itself, with cwd and expected result: the narrow check of its own files; the project-wide checks only when it writes alone and the packet assigns them (otherwise the cooperator runs those once for all blocks)
CONSTRAINTS: the limits of the touched areas that can change how the work is done, each once with its scope and source: a check and the files it covers; a size limit with the file's current value (bot.ts 2998 of 3000 lines, scripts/check-architecture.cjs:351); a limit still to find, as the worker's first step
TRAPS: what you saw that can go wrong (a behavior-changing rewrite)
RETURN: concise result, evidence, gaps
MODE: block | stage (reviewer)   LENS: docs | task | conventions (auditor)
REVIEW (reviewer): acceptance of a worker block | connected-owner | connected-worker | required (<rule or request>) | question (<what is in doubt>); what is already fixed; checks already run and the tree they ran on; for a connected deliverable, original task/contract, BASE, SNAPSHOT, complete diff, all project checks, and corrections
FILES / BUDGET (auditor): assigned files; tool calls before returning STATUS: partial
BUDGET (worker on a budgeted tier): tool calls before returning STATUS: handoff
APPROACH / HANDOFF (escalated worker): the cooperator's decision; the previous tier's handoff
```

The separate critic packet carries the exact original `USER_OUTCOME`, the
latest user corrections, every still-open acceptance criterion, the task state
file, the smallest authoritative evidence sources, and `PROGRESS_SINCE_LAST`:
criteria closed, compactions, repeated reads or commands, failed runs, hours,
and requests or spend when known. It must not replace that outcome with the
cooperator's chosen `GOAL` or a narrower contract. Keep the critic's task name
and next due time in the task state file across compaction. See
[tools](tools.md) for the spawn and follow-up shapes.

Agents share the checkout; use worktrees only for a concrete write conflict. An
audit beside a running writer follows step 4 of [delegation](delegation.md).
