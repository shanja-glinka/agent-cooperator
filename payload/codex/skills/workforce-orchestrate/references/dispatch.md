# Routing and the work packet (Codex)

`{{CODEX_HOME}}/codex-workforce/profiles.json` is the routing record; this file
holds its defaults. A model release updates the record, not the workflow.
Read the record only to route outside the defaults below.

## Models

Work is hard when one of these holds: constraints that interact, long tracing
or a cause that is not known, open local design, a behavior contract with
guards and fallbacks to work out from the code, or a money, auth, security,
migration, or concurrency path. Size alone does not make it hard. Everything
else is ordinary.

| Role | Ordinary | Hard |
| --- | --- | --- |
| Cooperator (user-facing session) | `gpt-6.3-astra`, medium | the same; high by the user's choice |
| Worker (`workforce_worker`), Standard | `gpt-6.2-sol`, high | `gpt-6.3-astra`, low; medium with open design, or when low did not finish |
| Worker, Hybrid ([Claude](hybrid.md)) | `sonnet`, medium | `sonnet`, high; `opus`, medium or high, when the reasoning itself is the hard part |
| Block reviewer (`workforce_reviewer`, MODE=block) | `gpt-6.2-sol`, high | `gpt-6.2-sol`, xhigh |
| Stage reviewer (`workforce_reviewer`, MODE=stage), only for an integration part no block review covered | `gpt-6.2-sol`, high | `gpt-6.2-sol`, xhigh |
| Probe (`workforce_probe`) | `gpt-6.2-sol`, low | `gpt-6.2-sol`, medium |
| Audit lens (`workforce_auditor`, on demand) | `gpt-6.2-sol`, high | same |
| Progress critic (`workforce_progress_critic`, build/pipeline from 45 minutes) | `gpt-6.2-sol`, xhigh | same |

You decide architecture, block boundaries, and how blocks interact before
briefing; the worker keeps bounded search, reproduction, the local way to
implement, and testing its hypotheses. Astra is the cooperator and the worker
of hard blocks; never spawn it as a probe, auditor, critic, or reviewer.
{{^reviewBlock}}Block review is off in this install. {{/reviewBlock}}{{^reviewStage}}Stage review is off in this install. {{/reviewStage}}Audit lenses run only on demand
(delegation, step 6). A prompt never changes the running model, so report a
mismatch instead of claiming one. The progress critic is a separate goal
monitor, not a reviewer; it does not accept blocks or replace required
reviews. If Sol is unavailable for a required review, say the block is not
independently reviewed and ask the user; your own reading of the diff is not
an independent review. If Sol is unavailable for the progress critic, report
that missing capability instead of claiming independent coverage.

Prices per MTok (checked 2026-12-22): GPT-6.3 Astra $8 in / $40 out, cached
$0.40; GPT-6.2 Sol $2 / $10, cached $0.10; above 272k input tokens a request costs about
twice. Claude Sonnet 5.6 $2 / $10, cache read $0.10; Claude Opus 5.6 $4 / $20,
cache read $0.20. Role files omit model and effort on
purpose: the spawn sets them. Sol defaults to low, so set model and effort on
every spawn.

## Selection

1. The user's explicit choice (launch profile, model, effort, budget) or
   standing preference wins; the latest instruction takes precedence.
2. Otherwise Standard. Only the user chooses Hybrid, because it sends the block
   to Claude.
3. There is no profile for easy or hard work: the difficulty of each block
   picks its worker and the reviewer's effort.
4. A stored or launched Economy, Complex, or Enhanced runs as Standard; say so.
5. Ask once, in the user's language, only before long multi-stage work where
   the choice materially changes the approach and nothing above applies.

Keep PROFILE, its source, and WORK_CLASS in the task state; agents inherit them
and never ask the user.

## Escalation and budgets

Worker budgets per block, counted by the cooperator:

| Tier | Attempts | Token ceiling | Next tier |
| --- | --- | --- | --- |
| Sol (Standard) | 3 | 500k | Astra |
| Astra (Standard) | 3 | 500k | the cooperator re-plans or asks the user |
| Sonnet (Hybrid) | 3 | 500k | Opus at high |
| Opus (Hybrid) | 3 | 500k | the cooperator re-plans or asks the user |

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

At the top of the ladder a pricier run is not the next step: find the cause
(the stop, the brief, the split, the way of checking) and re-plan, or ask the
user.

Audit lenses (on demand): a lens with nothing real is retired for the block. An auditor that returns `STATUS: partial` or stops early
is continued with `followup_task` on its NOT_REACHED files. Report usage from `/usage` when asked.

## Work packet

```text
TASK: identifier and assignment version; task state file (pipeline)
TIER / RUN: worker model; run number and attempts spent on this block (worker)
WORK_CLASS: build | pipeline
DIFFICULTY: ordinary | hard (<why>)
PROFILE / PROFILE_SOURCE: standard | hybrid; explicit | inherited | preference | automatic
REQUEST_KIND: analysis | implementation
ROOT / BRANCH: absolute checkout and agreed branch
USER_OUTCOME: what the user asked for
GOAL: the complete result this block owns
ACCEPTANCE_EXAMPLE: concrete before/after
SCOPE / OUT_OF_SCOPE: what this block covers; what it must not do
PROJECT_RULES: repository instruction files to read first
CONTRACT: what the change must keep (behavior, interfaces, data at the boundaries), quoted with its source (the task, a rule file)
BASE: immutable revision before the implementation (reviewer: the full diff is BASE..SNAPSHOT)
INPUTS / SNAPSHOT: exact sources, revision, relevant dirty diff; the immutable tree to read (reviewer: tree:<hash> from scripts/accept.mjs snapshot)
WRITE_SET / DO_NOT_TOUCH: owned files; exclusions
CHECKS: the commands this worker runs itself, with cwd and expected result: the narrow check of its own files; the project-wide checks only when it writes alone and the packet assigns them (otherwise the cooperator runs those once for all blocks)
CONSTRAINTS: the limits of the touched areas that can change how the work is done, each once with its scope and source: a check and the files it covers; a size limit with the file's current value (bot.ts 2998 of 3000 lines, scripts/check-architecture.cjs:351); a limit still to find, as the worker's first step
TRAPS: what you saw that can go wrong (a behavior-changing rewrite)
RETURN: concise result, evidence, gaps
MODE: block | stage (reviewer)   LENS: docs | task | conventions (auditor)
REVIEW (reviewer): acceptance of a worker block | required (<rule or request>) | question (<what is in doubt>); what is already fixed; checks already run and the tree they ran on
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
