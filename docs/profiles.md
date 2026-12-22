# Profiles, models, and task ownership

In Codex, GPT-6.3 Astra is the cooperator, at medium by default and at high by choice.
There are two profiles, and they differ only in who writes delegated code: OpenAI models
in Standard, Claude models in Hybrid. Easy and hard work have no profile of their own:
the cooperator picks the worker and the effort of the review from the difficulty of each
block. Claude Code has one scheme and no profiles; see [claude-code.md](claude-code.md).
[research.md](research.md) has the evidence. The progress critic is Codex-only.

[`payload/codex/profiles.json`](../payload/codex/profiles.json) is the machine-readable routing
policy. [`dispatch.md`](../payload/codex/skills/workforce-orchestrate/references/dispatch.md)
explains its use and the contextual selection rules. Both ship with the release.
This is configuration and agent guidance, not a scheduler that intercepts tool calls.
The [orchestration skill](../payload/codex/skills/workforce-orchestrate/SKILL.md)
defines action selection, open obligations, and completion; profiles recommend the
model and effort for an action within those requirements.

## Difficulty

Work is hard when one of these holds: constraints that interact, long tracing or a
cause that is not known, open local design, a behavior contract with guards and
fallbacks to work out from the code, or a money, auth, security, migration, or
concurrency path. Size alone does not make it hard. Everything else is ordinary.

| Role | Ordinary | Hard |
| --- | --- | --- |
| Cooperator | GPT-6.3 Astra medium | same; high by your choice |
| Worker, Standard | GPT-6.2 Sol high | GPT-6.3 Astra low; medium with open design, or when low did not finish |
| Worker, Hybrid | Claude Sonnet 5.6 medium | Sonnet 5.6 high; Opus 5.6 medium or high when the reasoning itself is the hard part |
| Block and stage review | GPT-6.2 Sol high | GPT-6.2 Sol xhigh |
| Probe | GPT-6.2 Sol low | GPT-6.2 Sol medium |
| Audit lens (on demand) | GPT-6.2 Sol high | same |
| Progress critic | GPT-6.2 Sol xhigh | same |

The cooperator does the work itself up to a connected change of about 50 files or 100
turns. It delegates in three cases: two or more large deliverables with their own
end-to-end acceptance can run in parallel; the work is clearly larger than one context; or
you ask for workers. Behavior that can only be accepted combined is never split. The
cooperator's own work gets a Sol xhigh review only when a miss is expensive and the checks
would not show it. Stage review runs only for an
integration part no block review covered. A build or pipeline gets one progress critic
from 45 minutes of work on, every 45 minutes and after each compaction; it checks whether
the work still moves toward the user's outcome and does not replace review.

The table is a starting recommendation. Your explicit model, effort, or budget wins.

## Standard

Standard is the default, for unattended runs too. Launch it with
`codex -p workforce-standard`, or just start the task.

## Hybrid

Hybrid is your explicit choice: `codex -p workforce-hybrid`, or a request for Claude
workers. It sends the delegated code to Claude, so the kit never picks it by itself.

Codex has no native Claude agents, so the workers run through the bundled
`claude-run.mjs`: the packet goes in from a file, the run always ends (20 minutes of
silence or 90 minutes in total), and `<name>.result.json` says whether it is a result.
It needs the `claude` CLI on PATH and signed in; the Claude edition of the kit is not
required. A worker has the rights of the shell that starts it. When Claude is
unavailable, the block runs on the Standard worker and the report says so. The
[hybrid reference](../payload/codex/skills/workforce-orchestrate/references/hybrid.md)
has the commands.

## Removed profiles

Economy and Complex were removed in policy 1.19.0, Enhanced in 1.12.0. A stored choice of
one runs as Standard. `codex -p workforce-economy` and `codex -p workforce-complex` no
longer exist after an update, and neither does the `codex-workforce-owner` command.

## Worker ladder and handoff

| Tier | Attempts | Token ceiling | Next tier |
| --- | --- | --- | --- |
| Sol (Standard) | 3 | 500k | Astra |
| Astra (Standard) | 3 | 500k | the cooperator re-plans or asks you |
| Claude Sonnet (Hybrid) | 3 | 500k | Opus high |
| Claude Opus (Hybrid) | 3 | 500k | the cooperator re-plans or asks you |

Only a run that ends without a result spends an attempt: the worker hit its
BUDGET, returned `STATUS: handoff`, or its fix left the finding open. A
submitted block, or a fix that closes its finding, spends none, but its tool
calls and tokens count. Tokens are the new tokens the worker's thread has
processed (input minus cached input, plus output), all its runs together; a
continued Codex thread keeps counting from its previous total. These budgets
are instructions; Codex does not enforce them.

A worker at its limit returns `STATUS: handoff` with DONE, STOPPED_AT, TRIED,
OPEN, and NEXT. The cooperator treats an exhausted tier as evidence the block is
hard: it reads the handoff, finds the cause, decides the APPROACH (same path
with more effort, a different route, or a split or re-scoped block), and spawns
the next tier fresh with the original packet, APPROACH, and HANDOFF only.
Earlier reports, review rounds, and transcripts stay with the cooperator. The
[dispatch reference](../payload/codex/skills/workforce-orchestrate/references/dispatch.md)
has the details.

## Selection contract

This selection contract applies to Codex. Claude Code keeps its own routing in
[claude-code.md](claude-code.md).

Reuse an explicit task or native launch profile, active task choice, or applicable
standing preference; explicit model, effort, and budget limits remain binding.
Otherwise Codex uses Standard, including autonomous instructions and unattended
execution. Preserve the applicable choice and its source across continuations.

Ask once only for long-running, multi-stage work with substantial unresolved solution
choices and material approach or resource impact, when no explicit choice or
applicable automatic route resolves it. State the unresolved decision and wait before
dependent work. Continue independent authorized prerequisites. Duration, production
risk, urgency, and step count alone do not justify asking the user to choose a profile.

The installer does not change base model settings or invent a permanent user preference.
Standard is a routing default, not evidence that the running model changed. Examples:

```text
Create and verify backups, then enable the maintenance page. Work autonomously.
Fix the described validation error.
Use Hybrid. Resolve the ambiguous contract, then complete the migration.
Plan and implement a new platform across multiple stages; architecture is undecided.
Analyze these options only. Do not edit files.
```

The first two proceed without a profile question; the third honors Hybrid; the
fourth qualifies for a question only if no existing choice or automatic route
resolves its substantial design uncertainty; the fifth remains analysis-only.

## Actual model settings

Current Codex CLI supports named config layers. The kit installs two optional layers:

```sh
codex -p workforce-standard
codex -p workforce-hybrid
```

Each starts Astra at medium. For work whose block boundaries, contracts, or concurrency
are themselves hard to decide, add `-c model_reasoning_effort="high"`.

Both layers set `[features.multi_agent_v2]` wait limits: a wait returns as soon as an
agent sends a message or finishes, and otherwise lasts 20 minutes.

Launching one is an explicit profile choice. It sets the root model/effort for that
launch and tells the agent which policy to follow. It does not modify base settings.
If a client lacks these config layers, set the root model and effort through that
client's controls. A prompt alone cannot change a running model. Effective routing
must be reported as unverified if the runtime doesn't expose it.

Roles omit model/effort intentionally, because Codex role configuration can override
spawn parameters. The orchestrator supplies actual model/effort per role. A runtime
without those capabilities cannot provide this routing; the agent must disclose
the available settings when material. A user-selected profile also allows adaptation;
explicit strict model/effort/budget requirements need the required
setting or an accepted fallback before dependent work. Do not claim exact routing.

## The cooperator and review

The orchestrator is the cooperator: it cooperates agents so that they do the
work. After a worker submits a block, the cooperator chooses what happens next.

```text
Worker submits a block
  │
  ▼
Cooperator runs the project's checks once for the blocks submitted together;
a failed check goes back to the worker that owns the failing file
  │
  ▼
Cooperator (the orchestrator) chooses:
  a) review this block              → one review run for the blocks ready
                                      together (with reviewBlock off, the
                                      cooperator reads the whole diff)
  b) small local change, clear contract, checks passed
                                   → accept on the cooperator's own reading
  c) next block to the worker      → and review the submitted blocks in
                                     parallel (only if that block changes
                                     nothing the review reads; else a snapshot)

Review: the block reviewer (GPT-6.2 Sol, high or xhigh) reads the whole diff. Real
findings go to the same worker as one bundle; the same reviewer checks the
fixes and what they touch.
```

Audit lenses run on demand: docs, task, or conventions, and only for an area
that the checks and the review do not cover. Each lens reports everything with
`file:line` and the rule or document behind it. The cooperator judges each
finding: it is real when it is in the diff or caused by it, breaks a named rule,
document, or acceptance line, and reproduces by a check or a concrete scenario.
The cooperator takes only real findings; theoretical, hypothetical, and
out-of-scope ones are rejected. Real findings go to the same worker as one
bundle. A lens with nothing real is retired for that block; one with real
findings may check the fix. A round ends only when its auditor returns
`STATUS: complete` (every assigned file read); an auditor that hits its limit is
continued where it stopped, never replaced.

With `reviewBlock` on, the block reviewer then reads the whole diff, fixes
included, together with the earlier findings and their outcome. It checks the change
against CONTRACT, the requirements the packet quotes with their sources, and lists every
changed protective site from the diff (a removed or changed condition, a changed
fallback, a normalization, null becoming undefined, a changed order of evaluation) with
one verdict: kept, violated, or not established. Checks the
project requires always run, and a reviewer's "accepted" does not replace one
that has not passed. A small local change with a clear contract and passing
checks may be accepted on the cooperator's own reading of the diff; a review that
the project, the user, or the task requires always runs. A review may end with
`ACCEPTANCE: accepted_if <check> on tree:<hash>`; the cooperator closes it with
`scripts/accept.mjs` when a recorded run of that check passed on the reviewed tree,
with no extra reviewer call.

## Complete blocks, proportional verification

Every implementation packet includes the user's original outcome, an acceptance
example, exact inputs, ownership, and intermediate results that do not count as done.
With `reviewBlock` on (the default), every block a worker submits is
reviewed before it is accepted, and blocks ready together share one review run;
the review reads the whole diff. With `reviewBlock` off, the cooperator accepts
the block on its checks and its own reading of the whole diff. A stage review on
Sol runs only when `reviewStage` is on and an integration part (blocks that
interact, the cooperator's own integration edits, or a shared contract) was not covered
by a block review; one review of the final merged diff closes both.

A minimal isolated test can establish a component contract; it cannot by itself
prove a real consumer was switched. An inventory can support planning; it cannot
stand in for implementation. Review reports state the scope they actually prove.
Findings return to the same owner as one packet, followed by affected checks and
review of the correction's impact. Required project acceptance gates still apply.

## What the research does and does not establish

Higher reasoning effort can reduce the number of attempts enough to offset a more
expensive request. That happened in the [ARC Astra benchmark](https://arcprize.org/blog/astra).
A [coding experiment](https://dev.to/shinpr/switching-from-gpt-56-sol-to-gpt-6-astra-start-with-medium-effort-25ao)
instead favored medium over high on cost for its particular task. Neither establishes
a universal best effort or a guaranteed reduction in subscription quota usage.

Use available total usage, accepted outcomes, and rework as evidence. Do not invent
token measurements. The kit has no telemetry collection, paid API client, or billing
integration, and ordinary installer tests never launch models.
