# Routing and the work packet (Claude Code)

`{{CLAUDE_HOME}}/claude-workforce/profiles.json` is the routing record; this file
holds its defaults. A model release updates the record, not the workflow.
Read the record only to route outside the defaults below.

## Presets

| Role | Hybrid (default) | Standard | Enhanced |
| --- | --- | --- | --- |
| Cooperator (this session) | `opus`, high | `opus`, medium | `opus`, high |
| Probe (`workforce-probe`) | `haiku`; `sonnet` when judgment is needed | `haiku`; `sonnet` when judgment is needed | `sonnet` |
| Worker | `haiku`, xhigh (`workforce-worker-lite`) | `sonnet`, medium or high by block (`workforce-worker`) | `sonnet`, medium or high by block; `opus`, high, for a block whose reasoning is itself hard |
| Worker ladder | `haiku` → Codex `gpt-6.2-sol` xhigh → `opus` | `sonnet` → `opus` | `sonnet` → `opus` |
| Audit lens (on demand) | Codex `gpt-6-luna`, xhigh | `haiku`, xhigh (Agent) | `haiku`, xhigh (Agent) |
| Block reviewer (MODE=block) | Codex `gpt-6.2-sol`, high or xhigh | `opus`, high or xhigh (Agent) | `opus`, high or xhigh (Agent) |
| Stage reviewer (MODE=stage), only for an integration part no block review covered | Codex `gpt-6.2-sol`, high or xhigh | `opus`, high or xhigh (Agent) | `fable`, high (Agent) |
| Open design | you decide architecture, block boundaries, and how blocks interact before briefing; the worker keeps bounded search, reproduction, the local way to implement, and testing its hypotheses | targeted `opus` help | bounded `fable` block |

Presets are starting recommendations. A named profile is an approach preference;
the user's explicit model, effort, and budget limits are binding. Sol reviews
blocks and stages in Hybrid, at high or xhigh as the cooperator chooses for
each review (SKILL.md, "Acceptance of delegated blocks"); Standard and
Enhanced keep the reviewers declared above and run only when the user chooses
them, never as a silent replacement for Hybrid. If `fable` is unavailable,
use `opus` at high and say so.

In Standard and Enhanced choose the `sonnet` worker's effort for each block
before you start it, and pass it on the Agent call. Medium is the working
level: a bounded block with a clear contract and its own check, a mechanical
change over many files, a fix whose place is known, a connected deliverable
whose contract is clear. High is for a block that needs tracing or local
design, whose constraints interact, or whose contract the worker must first
work out from the code, and for money, auth, security, migration, and
concurrency paths. A `sonnet` token costs half an `opus` token; `opus` is for
what `sonnet` at high did not finish.

Hybrid is the default: `opus` thinks, judges, and integrates, and `haiku` reads
and types at xhigh{{#reviewBlock}}; GPT-6.2 Sol reviews the blocks light workers
submit{{/reviewBlock}}{{^reviewBlock}}; block review is off in this install{{/reviewBlock}}{{^reviewStage}}, and so is stage review{{/reviewStage}}. Audit lenses run only on
demand (delegation, step 6). Codex runs go through the wrapper in
[tools](tools.md), never through the Agent tool; they need the `codex` CLI on
PATH and logged in (the Codex edition of the kit is not required). If Codex is
unavailable or fails twice, audit on `haiku` xhigh and review on `opus` high
through Agent, mark that review as the fallback, and say so once. Hybrid
wants the session at high effort: if it runs at medium, say so once and
suggest `/effort high`.

Prices per MTok (checked 2026-12-22): `opus` Claude Opus 5.6 $4 in / $20 out,
cache read $0.20, 1-hour cache write $8 (default effort medium); `sonnet`
Claude Sonnet 5.6 $2 / $10, cache read $0.10 (default effort medium); `haiku` Claude Haiku 5.5 $0.10 /
$0.50, cache read $0.01, while a request's prompt stays at or under 100k
tokens, and $0.50 / $2.50, cache read $0.05, above (effort up to xhigh);
`fable` Claude Fable 5.2 $8 / $40, cache read $0.20. Codex:
GPT-6 Luna $0.10 / $0.50, cached $0.01; GPT-6.2 Sol $2 / $10, cached $0.10. Role files use `model: inherit` so the model on the Agent call
is what runs. Effort comes from the role frontmatter (light worker xhigh,
worker high, probe medium, auditor xhigh, reviewer high); an `effort` on the
Agent call overrides it (Claude Code 2.1.292 and later), and the kit sets it
for a `sonnet` worker and for a reviewer that runs through Agent. A cooperator on `opus` runs at
medium unless `/effort` is set.

## Selection

1. Explicit choice, active task choice, or standing preference wins; the latest
   instruction takes precedence.
2. Otherwise Hybrid, also for "work autonomously", "choose yourself", and
   unattended runs.
3. Standard or Enhanced only on the user's choice. When Codex is unavailable,
   Hybrid keeps its `haiku` workers and uses the fallback above; say so.
4. Ask once, in the user's language, only before long multi-stage work where
   the choice materially changes the approach and nothing above applies.

Keep PROFILE, its source, and WORK_CLASS in the task state; agents inherit them
and never ask the user.

## Escalation and budgets

Worker budgets per block, counted by the cooperator:

| Tier | Tool calls | Attempts | Token ceiling | Next tier |
| --- | --- | --- | --- | --- |
| `haiku` (`workforce-worker-lite`) | 120 per run, 360 per block | 3 | 400k | Codex `gpt-6.2-sol` xhigh; without Codex `sonnet` high |
| `sonnet` | role turn limit | 3 | 500k | `opus` |
| Codex `gpt-6.2-sol` (Hybrid) | runner time limits | 3 | 500k | `opus` |
| `opus` | role turn limit | 3 | none | the cooperator re-plans or asks the user |

An attempt is spent only by a run that ends without a result: the worker hit
its BUDGET or turn limit, returned `STATUS: handoff`, or its fix left the
finding open. A submitted block, or a fix that closes its finding, spends no
attempt. Tool calls and tokens count for every run on the block, fixes
included. Asking a stopped worker only for its HANDOFF is not a new run. The
counters stay with the block when it is blocked, submitted, handed off, or put
aside for another block.

Tokens (measured 2026-10-19). The token count Claude Code reports for an agent
(`totalTokens` on completion) is the size of its last request, that is, its
context, not its spend: a `sonnet` worker reported 39,483 while its requests
processed about 346k. A continued agent carries its context, so compare the
agent's latest count with the ceiling and never add counts across its runs.
For a Codex run in Hybrid, compare `tokens.threadTotal.uncached` from the
latest `result.json` (new tokens the thread has processed, all its runs
included; see [tools](tools.md)). The real spend is in `/cost`. When a count is
missing, go by attempts and tool calls and say so in the report. These budgets
are instructions; neither Claude Code nor the runner enforces them.

The next tier gets a fresh packet: the original block packet, the current
snapshot, the cooperator's APPROACH, and the worker's HANDOFF; nothing else from
earlier runs. Re-planning does not reset spent budget or drop the outcome. If
Codex is unavailable, the `haiku` worker's next tier is `sonnet` at high.

Audit lenses (on demand): the packet BUDGET is 40 tool calls per run, separate from the role's
50-turn limit. An auditor on `haiku` (Codex Luna in Hybrid) whose count reaches
400k hands its lens to `sonnet` in the auditor role (Codex Sol xhigh) on the
same snapshot and round, with its NOT_REACHED files; its findings stay with the
cooperator. A lens with nothing real is retired for the block.

`fable` high is for a stated unresolved design question and its expected
benefit: architecture, a money or auth path, a security boundary. When the
account cannot use `fable`, the high-effort roles run on `opus` high; say so.

Turn limits per run: worker 60, light worker 130, probe 20, auditor 50,
reviewer 30; up to three workers in parallel. Codex runs are bounded by the
runner's idle and total time limits instead. Report usage from `/cost` or
`/usage` when asked.

## Work packet

```text
TASK: identifier and assignment version; task state file (pipeline)
TIER / RUN: worker model; run number and attempts spent on this block (worker)
WORK_CLASS: build | pipeline
PROFILE / PROFILE_SOURCE: hybrid | standard | enhanced | custom; explicit | preference | automatic
REQUEST_KIND: analysis | implementation
ROOT / BRANCH: absolute checkout and agreed branch
USER_OUTCOME: what the user asked for
GOAL: the complete result this block owns
ACCEPTANCE_EXAMPLE: concrete before/after
SCOPE / OUT_OF_SCOPE: what this block covers; what it must not do
PROJECT_RULES: repository instruction files to read first
CONTRACT: what the change must keep (behavior, interfaces, data at the boundaries), quoted with its source (the task, a rule file)
INPUTS / SNAPSHOT: exact sources, revision, relevant dirty diff; the tree to read (reviewer: tree:<hash> from scripts/accept.mjs snapshot)
WRITE_SET / DO_NOT_TOUCH: owned files; exclusions
CHECKS: the commands this worker runs itself, with cwd and expected result: the narrow check of its own files; the project-wide checks only when it writes alone and the packet assigns them (otherwise the cooperator runs those once for all blocks)
CONSTRAINTS: the limits of the touched areas that can change how the work is done, each once with its scope and source: a check and the files it covers; a size limit with the file's current value (bot.ts 2998 of 3000 lines, scripts/check-architecture.cjs:351); a limit still to find, as the worker's first step
TRAPS: what you saw that can go wrong (a behavior-changing rewrite)
RETURN: concise result, evidence, gaps
MODE: block | stage (reviewer)   LENS: docs | task | conventions (auditor)
REVIEW (reviewer): acceptance of a light worker's block | required (<rule or request>) | question (<what is in doubt>); what is already fixed; checks already run and the tree they ran on; the audit log
FILES / BUDGET (auditor): assigned files; tool calls before returning STATUS: partial
BUDGET (worker on a budgeted tier): tool calls before returning STATUS: handoff
APPROACH / HANDOFF (escalated worker): the cooperator's decision; the previous tier's handoff
```

Agents share the checkout; use `isolation: "worktree"` only for a concrete write
conflict, and merge the result back. An audit beside a running writer follows
step 4 of [delegation](delegation.md).
