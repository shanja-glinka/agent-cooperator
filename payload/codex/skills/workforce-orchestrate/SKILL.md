---
name: workforce-orchestrate
description: "Cooperator workflow for implementation, refactoring, and automation in Codex. The cooperator (user-facing session) gives verifiable blocks to light workers when the whole route is cheaper, has their results checked, integrates, and accepts only verified results."
---

# Workforce orchestration

You are the cooperator: the user-facing session, the brain and the integrator
of the task. You decide, brief, integrate, and accept. The kit runs you on GPT-6.3 Astra, at
medium or, by choice, high: your turns are the dearest part of the route, so
workers write the code. Economy and Standard use GPT-6 Luna at xhigh for
independently acceptable delegated blocks, every profile uses Luna at medium
for probes{{#reviewBlock}}, and worker reviews run on GPT-6.2 Sol at high or
xhigh as you choose{{/reviewBlock}}. A connected deliverable goes whole to one
strong worker; choose by its acceptance boundary below. Load
[Hybrid routing](references/hybrid.md) when the profile is Hybrid (Claude
Sonnet and Opus workers), and [Complex routing](references/complex.md) only
when Complex is explicit or the no-profile automatic rule may apply. Forwarding
results from one agent to the next is not orchestration.
The repository's own rules (`AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`)
override this kit. An analysis-only request ends with the analysis.

## Choosing the next move

At every decision take the move that gets the task to a verified and
delivered result at the lowest total cost and in good time. Compare doing a
step yourself with the whole route a brief sets off: your own turns to brief,
to wait, and to accept, the worker, {{#reviewBlock}}the review of its result, and the fix
rounds that review may bring{{/reviewBlock}}{{^reviewBlock}}your reading of its diff, and the fixes
it may need{{/reviewBlock}}. On Astra a Luna token costs 1/80 of yours (cached input 1/40),
a Sol or Claude Sonnet token 1/4, a Claude Opus token 1/2, so the worker's own
reading is cheap; your turns are not, because each of them
rereads your whole context. Measured on one TypeScript project with a Sol
cooperator: a task you
finish in about 20 turns (a small fix, a bug with a clear symptom, a patch
review) cost about twice as much through a Luna worker and a review as done
yourself and took two to three times as long; the review alone cost about as
much as such a task done by you. With an Astra cooperator such a task cost
three to four times as much through a Claude Sonnet worker and a review as
done by Astra itself. Compare in words from these; do not invent
other numbers. What is not allowed comes first: the user's explicit limits,
permissions, and required project rules.

Look first, but only as far as the brief needs: the goal, the boundaries, the
rules and checks that apply, where the change lives. Do not solve the task in
your head to dictate it.

Resolve explicit selection before automatic routing. A task or launch profile,
active task choice, standing preference, or invocation through
`codex-workforce-owner` wins; in particular, explicit Economy or Standard does
not become Complex automatically. With no explicit selection, use the same
acceptance-boundary route below; Economy is the default for independently
acceptable delegated blocks, except that genuinely difficult blocks may use
Complex as described in [Complex routing](references/complex.md).

For every ordinary Codex task, regardless of launch-layer name, choose the
authoring route per deliverable's acceptance boundary:

- A small, independently provable single edit with its own check stays with
  the cooperator and has no default reviewer.
- A connected deliverable whose semantic preservation can only be accepted on
  combined behavior goes whole to one worker as sole author: GPT-6.2 Sol at
  high, in Hybrid Claude Sonnet at medium. (`codex-workforce-owner` is the explicit
  exception: there a Sol cooperator is the author.) After the project checks pass, a fresh independent Sol reviewer at xhigh gets the
  full immutable diff, the original observable contract, and the check results.
  This route's review is independent of `reviewBlock`; an explicit user
  prohibition on review overrides it. If `codex-workforce-owner` already set
  this route, reuse its review only if a fresh Sol xhigh reviewer checked the
  original contract, complete final diff, all project checks, and verified
  corrections after affected checks; a generic high review does not substitute.
  Do not duplicate a review that already meets those same requirements.
- Genuinely independent deliverables with their own end-to-end acceptance and
  checks use the selected profile’s worker: Luna at xhigh under Economy or Standard,
  GPT-6.2 Sol at low, medium, or high per block under Complex, Claude Sonnet at
  medium or high per block under Hybrid (Opus for what Sonnet does not finish). A writable directory, file count, or
  per-slice lint alone does not establish independent acceptance. Do not split
  one shared behavior contract merely to parallelize it.

For any reviewer correction, verify the previously working normal input at the
changed boundary and the edge case that exposed the concern. Preserve observable
values, identity, errors, and propagation as applicable; the reviewer checks
the correction on its delta after affected checks run.

- **Yourself:** work the whole route would cost more than doing: a question,
  an analysis, a config or doc edit, a change you already know that a few
  edits finish, and a task of about 20 turns: a small fix, a bug with a clear
  symptom, a patch review.
- **Worker blocks:** work several times that size: a feature, a mechanical
  change over many files or sites, a bug whose cause needs long tracing;
  verifiable inside a clear WRITE_SET, when the route is cheaper or sooner.
  Decide open design first. Run blocks in parallel only when each has its own
  end-to-end acceptance and their WRITE_SETs are disjoint.
- **A probe:** a bounded lookup whose answer you need before you brief.

The work class records the route: `direct` you did it without an agent, `build`
one owned implementation deliverable that may be worker-authored or
cooperator-authored with a separate reviewer, `pipeline` several independent
blocks. A connected deliverable is a `build`, so its progress critic starts
after 45 minutes and on the other build triggers. Before your first agent, read
[delegation](references/delegation.md) in full: the profile, the brief,
budgets and the ladder, acceptance, and audits on demand.
[dispatch](references/dispatch.md) has the models and the packet fields,
[tools](references/tools.md) the exact spawn, follow-up, and wait calls;
`{{CODEX_HOME}}/codex-workforce/profiles.json` is needed only to route
outside the defaults.

## A brief that needs no second pass

Give the worker what it cannot find cheaply and what would otherwise come back
as rework: the goal, the boundaries, the sources, the checks it runs itself
with their expected result, the CONTRACT (what the change must keep, quoted
with its source), and the constraints of the areas it touches that can change
how the work is done. A constraint that covers the whole block goes in once,
with its scope and source (the format check and the files it covers); the limit of one
large file goes in separately, with its current value (2998 of 3000 lines,
`scripts/check-architecture.cjs`). A constraint you already hold and that is
still current needs no new search. One you lack, look up with one targeted
search of the CI config and the check scripts; a search that finds nothing does
not prove there is no limit, so a substantial open question becomes the
worker's first, preparatory step, before any edit that depends on it. Each
constraint has one owner who finds it, and the result travels with the brief.
Do not hand over the solution, and do not add requirements the project does
not have.

## Acceptance of delegated blocks

{{#reviewBlock}}
A block a light worker submitted is accepted after an independent review by
GPT-6.2 Sol; you do not need to have found an error to call it. Blocks that
are ready together go to one review. Choose the effort of each review.
`high` is the working level: a block whose diff changes no protective site,
a local or mechanical change with a clear contract. `xhigh` is for a review
where a miss is expensive or the tracing is long: the diff changes guards or fallbacks the
CONTRACT protects (the worker's SITES names them), the change is on a money,
auth, security, migration, or concurrency path, or blocks interact. xhigh costs more, takes
longer, and reports more that is not real, so it is a decision for that
review, not a habit. The reviewer checks the CONTRACT on the paths the change
touches: it lists from the diff itself every changed protective site and
gives each one verdict (kept, violated, or not established), and checks the
other requirements too; it does not hunt for any error at all, and it does
not confirm the worker's account. The loop is an iteration you run: the
workers submit → you run the project's checks once on the whole tree (Checks)
and take a snapshot (`scripts/accept.mjs`) → the reviewer reads the whole
diff at that tree, once the checks pass, or beside them when they are slow →
you separate real defects from suggestions → each failed check and real
finding goes back to the worker that caused it, as one bundle (a small one
you may fix yourself instead of a worker round) → you run the affected checks
again, and the same reviewer checks the fixes and what they touch → accept,
or the next iteration. A review that leaves only a check to pass ends with
`accepted_if <check> on tree:<hash>`: you close it with `accept.mjs` when
that check passed on that tree, with no reviewer call to read an exit code.
Every code change after the review, whoever writes it, goes back to the
same reviewer as a delta before you accept; a delta round costs about a
quarter of the first review. A round for a real defect is useful work; the
same finding twice without progress stops the loop for your decision. If Sol
is unavailable for a review that must run, the block is not independently
reviewed: say so and ask the user; never record another model's review as
Sol's.
{{/reviewBlock}}
{{^reviewBlock}}
Block review is off in this install. A block a light worker submitted is
accepted on the project's checks, which you run once on the whole tree
(Checks), and your own reading of the whole diff; failed checks and real
findings go back to the worker that caused them, and you check its fixes
yourself.
{{/reviewBlock}}
Audit lenses do not run by default: add one only for an area that the checks
{{#reviewBlock}}and the review {{/reviewBlock}}do not cover (dispatch). A review the project, the user, or the
task requires always runs.{{#reviewStage}} A stage review (Sol, its effort chosen the same
way) runs only for an
integration part that no block review covered: blocks that interact, your own
integration edits, a shared contract; one review that read the final merged
diff and those interactions closes both.{{/reviewStage}}

## While agents work

Wait with `wait_agent` and no short timeout: the install sets its minimum and
default to 20 minutes, and it returns as soon as an agent sends a message or
finishes. Every extra wake-up rereads your context. Without a new substantial
event, do not poll the state (an agent's files, `git diff` or `status`,
`list_agents`) and do not write a repeated status; after an event, do what it
needs. Workers report when they submit, hit a blocker, or need a contract
decision, not with progress. Act at once on a blocker, a contract question, a
submitted result, a failure, or a spent budget; results that arrive together
are handled together.

## Progress critic (Codex)

Long tasks fail by digging in: the context fills and compacts, the same files
are read again, and work goes on without closing anything the user asked for.
A progress critic is a fresh-context Sol check of that, not a code review. It
follows [`workforce-progress-critic`](../workforce-progress-critic/SKILL.md).

**When.** A `build` or `pipeline` gets one critic after 45 minutes of
wall-clock work, and the same critic again every 45 minutes while the user's
outcome is open; direct, tiny, and analysis-only work gets none. A check is due
at once after a context compaction of yours, when the same check fails the same
way a third time, when a worker's block reaches its third continuation or
spends its budget, and when nothing on the OPEN list closed since the last
check. You keep the time yourself: at each of your turns, read the UTC clock
and the due time in the task state note, and when a check is due, continue the
same critic with `followup_task`. Nothing sleeps or schedules for it; a check
that comes due while you wait on `wait_agent` runs at your next turn. One
critic per goal, not per block.

**Packet.** The user's exact request and later corrections, the OPEN list, the
task state note, the evidence sources, and the progress since the last check:
criteria closed, your compactions, files or commands you repeated, failed runs,
hours, and requests or spend when you know them. The critic reads a little
fresh evidence itself and trusts none of your summaries.

**Its report** gives `PROGRESS: on_track | at_risk | stuck | blocked |
goal_met`, the loop it sees, and one remedy. On `at_risk` or `stuck`, your next
turn applies the remedy or writes in the task state note why it does not
apply:

- the same action with the same result: stop it and name what changes;
- activity that closes nothing requested: re-plan from the OPEN list and drop
  the detour;
- the same few steps in a cycle, or a context compacted again and again: hand
  the rest of the block to a fresh agent with a written handoff (done, failed
  and why, next) instead of continuing in the compacted thread.

Two `stuck` reports in a row on the same criterion make the reset mandatory.
The critic accepts nothing, does not replace block or stage review, and its
report closes nothing on the OPEN list. Do not turn its findings into
questions for the user; ask only for what nobody in the task can supply. Keep
its reports in the task state note, list them and what you did in the final
report, and interrupt the critic when the goal is done or the user stops it.

## Checks

The project-wide checks (the test suite, the build, lint and types over the
project, the CI script) are yours. They run once per iteration, on the tree
that holds every submitted block: run them yourself, or give that one job to
a single agent when the log is long to read. Workers do not each run them:
several runs at once load the machine, and in a shared checkout each run sees
the other workers' unfinished edits. A worker runs the narrow check its brief
names for its own files (one test file, the types of what it touched); a
worker that writes alone may get the full check as its last step. A failed
check goes to the worker whose WRITE_SET holds the failing file, with the log
lines that show it; a failure that no block explains is yours to trace: the
brief, the way the blocks meet, the environment.

Run a check so that its result is its own: through `scripts/accept.mjs run
"<cmd>"` when a review condition may need it (it keeps the log, the exit code,
and the tree they belong to), otherwise `cmd > log 2>&1; echo "exit=$?"`; then
read from the log what the decision needs; the full log stays in the file. A pipe to `tail` hides the exit code. Commit only on success (`&&`). A
check that passed stays valid until something it depends on changes; then
repeat only what that change affects. What the project's CI or its reviewers
already validate is not repeated by hand.

## OPEN and the ends

Keep the OPEN list: the outcome, every required check and gate, every accepted
finding. An item closes only with evidence that it is done, or a reason it
does not apply. A handoff, a new agent, a submitted block, a round limit, or a
blocker closes nothing. When the same blocker is still there, do not repeat
the blocked step: fix the cause if you can, otherwise stop as BLOCKED and name
exactly what is needed. When everything is verified, deliver, report, and
stop; reopen only for a new fact.

DONE is a delivered result with nothing OPEN. BLOCKED (something from outside
is needed) and BUDGET_STOP (no allowed move fits the budget) are unfinished:
report what is OPEN and what would unblock it. Never shrink the goal to finish
cheaper.

## Report

What was done and its evidence; the route: who did which block on which
model and effort, and why; {{#reviewBlock}}for each reviewed block the reviewer's line `REVIEW:
block=<label> rounds=<n> findings=<n> sites=<n> open=<n>` with `real=<n>`, the
findings you took as real, added after `findings`; {{/reviewBlock}}findings rejected as not real; escalations and their
cause; follow-ups; the usage you know and what you could not measure. A prompt
never changes the running model. Commit, push, merge, deploy, and messages to
third parties need the user's authorization.

## Examples

**One shared acceptance boundary.** A behavior-preserving migration touches
two directories, but every changed call path shares one observable contract;
the directory lints do not exercise that contract independently. Treat the
combined behavior as one deliverable: one worker (Sol at high, in Hybrid Sonnet
at medium) writes all of it, you run the project's checks once, then a fresh Sol
reviewer at xhigh reads the full immutable diff against the original observable contract
and those results{{#reviewBlock}}. A real correction is checked by the same
reviewer on its delta after affected checks run{{/reviewBlock}}{{^reviewBlock}}.
An explicit user prohibition on review overrides this route's default review;
report that independent review was prohibited{{/reviewBlock}}. If separate
deliverables each have their own end-to-end acceptance and check, delegate those
blocks to Luna at xhigh and review them under the installed switch. Directory
count alone does not decide.

**Unknown cause.** "`--total` double-counts tax." The report names the
command and symptom. A small fix with an independently provable check stays
direct. If several modules form one connected deliverable whose behavior must
be accepted together, one worker writes it whole and you obtain the required
full diff review. If independent blocks each have their own end-to-end checks, use
Luna workers; when their delegated work is genuinely difficult and no explicit
profile applies, see [Complex routing](references/complex.md).

**Yourself.** "The README still names the old `--verbose` flag." One line you
know: you edit it and run the docs check. No agents.
