# Changelog

## 1.10.0 — 2026-12-22

**Removed**

- Codex profiles Economy and Complex, with their launch layers `workforce-economy` and `workforce-complex`. A stored choice of one runs as Standard; `codex -p workforce-economy` no longer starts.
- The Hybrid, Standard and Enhanced choice in Claude Code. There is one scheme.
- The `codex-workforce-owner` command. GPT-6.2 Sol is a worker and the reviewer, not a cooperator.
- GPT-6 Luna and Claude Fable from every route.

**Changed**

- Codex: GPT-6.3 Astra is the cooperator, at medium, or at high by your choice.
- Two Codex profiles: Standard, the default, with OpenAI workers, and Hybrid with Claude workers.
- The difficulty of a block picks its worker and the effort of its review. Ordinary work goes to GPT-6.2 Sol high or Claude Sonnet 5.6 medium; hard work to GPT-6.3 Astra low or medium, Sonnet high, or Opus 5.6 medium or high. Haiku 5.5 takes exact mechanical edits in Claude Code. The reviewer is GPT-6.2 Sol, at high, or at xhigh for hard work.
- In Codex, Astra does connected work itself, up to about 50 files. It delegates large parallel deliverables, work larger than one context, and what you ask a worker to write.
- `reviewBlock=off` now turns off every block review the kit starts by itself.
- Claude models are 5.6: Opus 5.6 and Sonnet 5.6. There is no Haiku 5.6; Haiku stays 5.5.

**Added**

- `claude-run.mjs` runs a Claude worker from Codex: it always ends, resumes a worker for fixes, and reports status and tokens.
- The bench runs one cell at a time, limits a cell's memory, and ends the processes it leaves behind (`guard.mjs`).

Measurements: [README](README.md#measured-with-and-without-the-kit). Policies: Codex 1.20.0, Claude Code 1.15.0.

## 1.9.1 — 2026-11-27

- Codex chooses how to staff a task from its acceptance criteria. GPT-6.2 Sol can implement one connected deliverable and have a second Sol review the complete change. Standard uses Luna for separately deliverable implementation blocks. Complex uses GPT-6.2 Sol workers at low, medium or high effort according to the block.
- The optional `codex-workforce-owner` command makes the author and reviewer choice explicit. The default workflow can make that choice from the task itself.
- Claude Code carries forward the routing measured on the [earlier eight-task series](evaluation/evidence/2026-11-27-codex-standard-fix-181748/REPORT.md). The [release check](evaluation/evidence/2026-11-27-release-1-9-1/REPORT.md) compares both CLIs on the same large task.

## 1.8.1 — 2026-11-17

- Astra is named GPT-6.2 Astra (`gpt-6.2-astra`) where the kit says that no
  profile uses it. No route assigns Astra, as before; the installed roles,
  skills, and profiles are unchanged. `policycheck.mjs` and the installer test
  now fail on `gpt-6.2-astra` as well as `gpt-6-astra` in any installed file.
  Records of past versions and measurements keep the name GPT-6 Astra.

## 1.8.0 — 2026-11-17 (not measured)

- The Sol model is GPT-6.2 Sol (`gpt-6.2-sol`) everywhere GPT-6.1 Sol was
  (Claude policy 1.13.0, Codex policy 1.16.0): the block and stage reviewer,
  the Hybrid escalation tier and `codex-run.mjs` defaults, the Codex cooperator,
  Standard worker, probe escalation, progress critic and the launch layers
  `workforce-economy.config.toml` and `workforce-standard.config.toml`. Efforts
  and the rest of the routing are unchanged.
- Codex record: `gpt-6.2-sol` succeeds `gpt-6.1-sol`, which stays served. No
  published API price for `gpt-6.2-sol` was found on 2026-11-17; the bench
  prices it as `gpt-6.1-sol` ($2 / $10, cached $0.10) until one is.
- Bench: `cell.sh` and `waitcheck.sh` run Sol as `gpt-6.2-sol`;
  `policycheck.mjs` expects the default stage reviewer on `gpt-6.2-sol` from
  these policies on. The measurements in the README and `docs/research.md`
  were taken with GPT-6.1 Sol and still name it.

## 1.7.0 — 2026-11-15 (not measured)

- Work moves in iterations that the cooperator runs (Claude policy 1.12.0,
  Codex policy 1.15.0). The project-wide checks (the test suite, the build,
  lint and types over the project, the CI script) run once per iteration, on
  the tree that holds every submitted block: by the cooperator, or by one agent
  given only that job. In live use every worker ran them itself; several full
  runs at once load one machine, and in a shared checkout each run sees the
  other workers' unfinished edits.
  - A worker runs only the narrow check its brief names for its own files; a
    worker that writes alone may get the full check as its last step.
  - A failed check goes back to the worker whose WRITE_SET holds the failing
    file, with the log lines that show it. A failure no block explains is the
    cooperator's to trace.
  - The review starts once the checks pass, or beside them when they are slow.
- The reviewer stays GPT-6.1 Sol. Its effort is now the cooperator's choice for
  each review instead of xhigh every time:
  - high is the working level: a block whose diff changes no protective site,
    a local or mechanical change with a clear contract;
  - xhigh is for a review where a miss is expensive or the tracing is long: the
    diff changes guards or fallbacks the CONTRACT protects, the change is on a
    money, auth, security, migration, or concurrency path, or blocks interact.

  `codex-run.mjs --role review` defaults to high and takes `--effort xhigh`; in
  Codex the cooperator sets `reasoning_effort` on the reviewer's spawn.
  `profiles.json` records a reviewer as `effort: high` with `effortUp: xhigh`,
  and `status` prints `high/xhigh`. The report names the effort each review
  ran at.
- Claude record: `fable` is Claude Fable 5.2 at $8 / $40 per MTok (checked
  2026-11-15; it was Fable 5.1 at $10 / $50). The Agent tool takes an `effort`
  per call (Claude Code 2.1.292 and later, checked on 2.1.325) that overrides
  the role's frontmatter; the kit sets it only for a reviewer that runs through
  Agent (Standard, Enhanced, the fallback without Codex). The texts no longer
  say that the Agent tool has no per-call effort.
- Bench: from these policies on, `policycheck.mjs` expects the default stage
  reviewer on Sol at high with xhigh as its upper effort, and reads the new
  wording of a review-on install. It no longer takes the launch layers'
  sentence about the progress critic ("it does not replace block or stage
  review") for a review of their own: with it the pre-run check failed on
  1.6.0, and `bench.sh` stopped before any cell.
- The version is released without a measurement; no performance comparison is
  claimed.

## 1.6.0 — 2026-10-25 (measurement pending)

- Codex policy 1.14.0 adds a progress critic for build and pipeline tasks, aimed
  at long tasks that dig in: the context fills and compacts, the same files are
  read again, and nothing the user asked for gets closer. Real Sol sessions ran
  25–45 hours and 3,300 requests with 15–16 compactions, and Luna workers 3,000
  requests with 26.
  - One Sol xhigh critic per goal, with a fresh context, first after 45 minutes
    of work, then every 45 minutes, and at once after a cooperator compaction,
    a third identical failure, a block's third continuation or spent budget, or
    a period with nothing closed. The cooperator reads the clock at its own
    turns and continues the same critic; nothing sleeps for it.
  - The critic reports what closed since the last check, the loop shape
    (repeater, wanderer, looper), detours, and one remedy. The cooperator
    applies it or records why not; two `stuck` reports on the same criterion
    make a reset to a fresh agent with a written handoff mandatory. Findings do
    not become questions for the user.
  - The critic is read-only, bounded to 8 tool calls and 250 words, and stays
    separate from code review. Claude payload and policy are unchanged.
- `extras/codex-loop-guard`: an optional Codex hook, not installed by the kit.
  It notes a tool call repeated with the same result, a failure repeated the
  same way, and context compactions. Tested with synthetic events only.
- The version has not been measured yet; no performance comparison is claimed.

## 1.5.0 — 2026-10-21

- Measured on the same four tasks as 1.4.1, three runs per task and model:
  - the contract held in 24 runs of 24, as in 1.4.1;
  - the Opus line cost $4.70 (1.4.1: $4.85; without the kit: $5.93);
  - on Sol, the bug hunt and the patch review cost about half, and the whole
    line 12% less ($2.37 against $2.68).

  On that day the OpenAI API answered 20–60% slower per request, so Sol's
  wall time is not comparable, and the README keeps 1.4.1's Sol numbers. One
  Opus run was repeated after its model looped on one reply up to the 128k
  output limit ($7.49). With that run the Opus line would be $6.30. The
  evidence is in `evaluation/evidence/2026-10-21-v11/`.
- An intermediate version also split Haiku blocks to stay under the 100k
  tier. That halved the long-prompt surcharge, but doubled the briefs,
  acceptances and review passes, and the large task cost 24% more. The split
  is not in this release.
- The route is chosen from measured anchors instead of "compare in words; do
  not invent numbers". A task of about 20 turns (a small fix, a bug with a clear
  symptom, a patch review) is done directly: through a worker and a review it
  cost about twice as much and took two to three times as long. Work several
  times larger goes to workers. In 1.4.1 the Sol cooperator delegated all twelve
  measured tasks. The Codex launch layers now set the models for delegation and
  no longer read as an order to delegate. Policy: Claude 1.11.0, Codex 1.13.0.
- Every code change after a review, by a worker or by the cooperator, goes back
  to the same reviewer as a delta; a delta round costs about a quarter of the
  first review. The cooperator may fix a small finding itself instead of a worker
  round. Its own reading accepts only work that never went to review. In 1.4.1
  two of three large Claude tasks accepted such a fix without the reviewer.
- Bench counters, after an external audit of the 1.4.1 measurements:
  - a Claude cell's thinking now includes the reasoning of the Codex runs it
    started (the 1.4.1 Opus cells missed 43,195 tokens; prices were right);
  - a session's own fork agents are a route of their own, not "alone", and
    their price has its own row;
  - "fix rounds" are now workers' continuations: they count every turn beyond
    the first assignment, not only fixes;
  - new rows: the long-prompt surcharge (Haiku above 100k tokens, OpenAI above
    272k), the model's seconds per request by role (the API's speed on the day
    of the run), and the files of the result written after the last review turn
    began (`cell.sh` records when each file was last written);
  - the cold-start price is described as what it is: the part beyond the prefix
    every run shares is repriced as a cache write. Text rows without data are
    left out.
- README: the cold-start wording, "by the checks above", and what
  `verify-evidence.mjs` checks: the arithmetic and the tables, not the contract
  verdicts. The 1.4.1 evidence is rebuilt with these counters; no price changed.

## 1.4.1 — 2026-10-21

- Measured on the same four tasks as 1.4.0, three runs per task and model: the
  contract held in 24 runs of 24 (1.4.0: 23), and both lines cost less (Opus
  −6%, Sol −5%) and took less time (−14% and −26%). The README charts and table
  now compare 1.4.1 with the same models without the kit, priced at a cold
  prompt cache.
- README: "Check it yourself". The run data is published in
  `evaluation/evidence/`: per-cell metrics and every model request's token
  counts, without the private project. `verify-evidence.mjs` recomputes every
  price and rebuilds the tables. There are also steps to run the benchmark on
  your own project. The evidence is not part of the npm package.
- Bench:
  - `post.sh` recounts a run from its logs;
  - `accept.mjs` closes are counted from the real calls;
  - the reviewer's `MODE` is read from its packet;
  - new metrics: the cold-start price, the route and its price, the price of a
    correct result;
  - `replay-review.sh` re-runs a saved review on the same tree with another kit;
  - `pack.mjs` packs a run for handover;
  - `evidence.mjs` and `verify-evidence.mjs` publish and check evidence.
- The reviewer judges a protective site against the inputs the contract covers.
  "Kept" used to accept "the value's real range" as a basis, and in a measured
  run a reviewer drew that range from today's callers and accepted a changed
  fallback on database data that the contract protected. Now outside data (a
  database row, a message, parsed JSON, an environment variable) and any value
  taken from it can hold anything, whatever its type; a guard counts when the
  code under review runs it itself, and a guard in today's callers counts only
  when the contract protects an outer behavior and every path to it is traced.
  A violated or not-established site keeps the block not accepted. Same rule in
  both editions.
- `accept.mjs run` started checks with `/bin/sh`, which Windows does not have, so
  no check could pass there. It now uses `sh` from `PATH` (Git for Windows ships
  one) and falls back to the platform shell.

## 1.4.0 — 2026-10-20

- README: measurements with and without the kit on four tasks, three runs per
  task and model, as charts (`docs/images/*.svg`, rebuilt by
  `node docs/images/charts.mjs`) and a table.
- v8: review against the contract. The packet carries `CONTRACT` (what the
  change must keep, with its source); the reviewer lists every changed
  protective site from the diff and gives each kept, violated, or not
  established. A review may end with `accepted_if <check> on tree:<hash>`,
  which `skills/workforce-orchestrate/scripts/accept.mjs` closes when a
  recorded run of that check passed on the reviewed tree, without another
  reviewer call. Stage review runs only for an integration part no block
  review covered, on GPT-6.1 Sol xhigh. Briefs carry the constraints of the
  touched areas once each, with scope and source; an unknown limit is the
  worker's first step. Codex: GPT-6 Astra and the Enhanced profile are
  removed (a stored Enhanced choice runs as Standard), the worker ladder ends
  at Sol, and the launch layers set `[features.multi_agent_v2]` waits to 20
  minutes (min = default = 1200000 ms, max 3600000 ms). `status` prints the
  installed routing. Policy: Claude 1.10.0, Codex 1.12.0.
- v7: the organization around light workers. The route decision counts the
  whole route a brief sets off (the cooperator's turns, the worker, the
  review, the fix rounds). Audit lenses run only on demand, for an area the
  checks and the review do not cover; the Sol xhigh review of light workers'
  blocks stays, and blocks ready together share one review run. While agents
  run the cooperator waits (no polling, sleep, or scheduled wake-ups); workers
  send no progress. Briefs carry `CONSTRAINTS` with their source files;
  workers keep long output in files. Policy: Claude 1.9.0, Codex 1.11.0.
- Install policy: `profiles.json` `policy` holds `reviewBlock` and
  `reviewStage`; the installer renders `{{#key}}…{{/key}}` and `{{^key}}…{{/key}}`
  sections of every installed text from it, `--set key=on|off` overrides a
  switch, and an unknown key is rejected. The launch layers and global blocks
  no longer name a review of their own.
- Bench: a variant may carry install switches (`name=commit@task+key=value`),
  and `policycheck.mjs` checks every variant's delivered texts before a run;
  the metrics record each agent's request effort, Codex usage per response
  (compaction included), the cooperator's requests, and the workers' prompt
  sizes.
- A light-worker team under a strong cooperator is the default (replaces the
  v5 rule "start yourself; size is not a reason" below). Claude Code: Hybrid
  by default, with `haiku` workers and probes (`workforce-worker-lite` now at
  xhigh), Codex Luna auditors, and a Codex GPT-6.1 Sol xhigh reviewer; Standard
  on the user's choice or when Codex is unavailable. Codex: Economy by default,
  with Luna workers and auditors at xhigh and the block reviewer on Sol at
  xhigh in every profile. The cooperator does itself only work whose packet
  would cost as much as doing it, looks only as far as the brief needs, and
  does not solve a task first to dictate it; parts with disjoint write sets run
  in parallel. Policy: Claude 1.8.0, Codex 1.10.0.
- Every block a light worker submits goes through the audit game and the Sol
  xhigh review before acceptance; real findings go back to the same worker and
  the same reviewer checks the delta; a repeated finding without progress
  stops the loop for the cooperator. The report carries one `REVIEW:
  rounds=<n> findings=<n> real=<n>` line per reviewed block. Packets carry
  `REVIEW` (acceptance, required, or question) instead of `INDEPENDENCE`, and
  `TRAPS`.
- Checks keep their exit code (`cmd > log 2>&1; echo "exit=$?"`), and commits
  follow only a passing check. Prices in dispatch and the routing records are
  checked on 2026-10-20, with Haiku's tier above 100k prompt tokens.
- Bench: every cell has its own `/tmp` (`tmpjail/`), the Claude kit's block goes
  into the system prompt so the project's `AGENTS.md` still loads, the task
  goes to the skill as a file path, Claude cells get their own Codex home, and
  the metrics price every request and count agents' turns and review rounds.
- The cooperator starts itself. An unknown cause is the normal start of a fix,
  not a reason for an agent; workers no longer write every non-`direct` change
  by rule. An agent is added only when the cooperator's own look shows a need it
  can name: the rest will not fit its context, a broad search with a short
  answer (a probe), exhausted hypotheses, required independence, or the user's
  request. The report states the open question each agent or check round
  closed. The work class records the route taken after the look.
- One independence rule for own and delegated work. A review that a project
  rule, the user, or the task requires runs whatever it costs; the kit itself
  only requires the cooperator to read every delegated diff; an optional
  reviewer or audit lens needs a named open question (property at risk, place,
  evidence so far, what it does not answer) and does not repeat what the
  project's CI or reviewers already do. "Money, security, data" alone is no
  longer a trigger. Packets carry `INDEPENDENCE`; on an optional review the
  reviewer answers the question first and repeats a check only when its sources
  changed, its result is not trustworthy, or the scenario is not covered.
- A short default path. The orchestration skills keep only what every task
  needs (Claude 17.0k → about 6k characters); the delegation procedure moved
  without changes of meaning into `references/delegation.md`, read in full
  before the first agent; dispatch and the routing record are read only when a
  model is chosen. The examples no longer copy a benchmark task. Motivation
  (2026-10-19, v4 against no kit): the Codex cooperator read the routing record
  in 12 of 12 runs, also without agents, and on a bug known only by its symptom
  delegating the investigation took 51 and 61 model requests against 16–17
  without the kit for the same result. v5 itself is not measured yet. Policy:
  Claude 1.7.0, Codex 1.9.0.

- Doing the next step itself is always one of the cooperator's moves. Work is
  classified by what is still unknown, not by size: any change the cooperator
  can describe exactly is `direct`, however many files. Each agent, audit,
  review, and stage acceptance needs a named reason (an unknown to find out,
  work beyond its context, required independence, risk, or the user's model
  choice); the report states it. Measured on a known 49-file change: a team
  made two to four times the model requests of one session for the same
  result.
- Mechanical work goes `direct`: a change the cooperator can already describe
  exactly, even across many files, is made inline with the project's checks; the
  skill being invoked does not oblige it to spawn agents. Codex cooperators wait
  for agents with `wait_agent`, never with `sleep`. Measured on a real 16-file
  mechanical fix: with agents the same result cost 1.4–2.2× (Claude) and about
  4× (Codex) more than a single session.
- Choosing the next move, both editions: the cooperator takes the move that
  gets the task to a verified, delivered result at the lowest total cost, with
  the user's limits, permissions, and required project rules first. It keeps an
  OPEN list of the outcome, required checks, and accepted findings; an item
  closes only with evidence, never by a handoff, a new worker, a submitted
  block, round 3, or a blocker. A short table covers situations that meet
  (submitted at the limit, unchanged blocker, auditor at its ceiling, reviewer
  accepting without a required check, findings for a block whose worker moved
  on, a parallel audit over changing files). DONE, BLOCKED, and BUDGET_STOP
  are the ends.
- Worker attempts: only a run that ends without a result spends one of the
  three attempts (limit hit, handoff, or a fix that left its finding open); a
  submitted block or a fix that lands spends none, while its tool calls and
  tokens still count. `profiles.json` records `attempts` and tool calls per
  block (`haiku` 360, Luna 1800).
- Token ceilings are measurable (checked live on 2026-10-19). Claude Code's
  per-agent token count is the agent's context size at its last request, so the
  latest count is compared and never summed. A Codex thread keeps counting
  across resume, so `codex-run.mjs` takes `--baseline <previous result.json>`
  to report a resumed run's own usage, and `result.json` adds `tokens.uncached`
  (input minus cached input, plus output). `tokens.status` (`known`, `partial`,
  `unknown`) says how far the counters can be trusted: unknown is `null`, never
  zero, and cumulative snapshots are no longer summed. A final JSONL event
  without a trailing newline is parsed.
- The cooperator scheme, examples, and reasons are back in both orchestration
  skills, the READMEs, and the docs. Round 3 ends the audit, and real findings
  not yet fixed still go to the worker. Option (c) audits in parallel only when
  the next block changes nothing the audit reads, or on a snapshot made with
  `git stash create` and a detached worktree.
- Worker, auditor, and reviewer skills: a required check that did not run is
  not a pass; the reviewer reads the whole diff, fixes and earlier audited
  areas included; HANDOFF.OPEN keeps everything still open.
- The always-loaded instruction blocks keep their previous text, with one
  correction: Claude Code reads `AGENTS.md` only when there is no `CLAUDE.md`.
- Claude `workforce-worker-lite` turn limit 130, so the handoff fits after its
  120-call budget. Enhanced design and stage fallback is `opus` high, matching
  the installed roles. Codex escalation rules no longer contradict the Sol and
  Luna xhigh roles. Behavior cases cover these transitions in pairs. Policy:
  Claude 1.6.0, Codex 1.8.0.

- Rename the project to Agent Cooperator (`shanja-glinka/agent-cooperator`).
  New entry command `agent-cooperator claude|codex <install|update|status|uninstall>`;
  the `claude-workforce` and `codex-workforce` binaries, role names, state
  directories, and instruction markers are unchanged, so installations update
  in place.
- Worker ladder with handoff, both editions. The cooperator holds a budget per
  worker tier and block: Claude `haiku` 120 tool calls per run (new role
  `workforce-worker-lite`), 3 attempts, 400k tokens; `sonnet` 3 attempts, 500k;
  Codex Luna 600 tool calls per run, 3 attempts, 400k; Sol 3 attempts, 500k. A worker at its
  limit returns `STATUS: handoff` (DONE, STOPPED_AT, TRIED, OPEN, NEXT); a block
  that exhausts a tier moves up (Claude: `sonnet` → `opus`, Hybrid `haiku` →
  Codex GPT-6.1 Sol xhigh → `opus`; Codex: Luna → Sol → Astra) as a fresh
  agent with the original packet, the cooperator's APPROACH, and the handoff
  only. Auditors on `haiku` or Luna follow the same 400k ceiling.
- The orchestration skills now describe the cooperator as the brain of the
  task: it analyzes handoffs and decides whether to continue, change approach,
  or split and re-scope a block.
- Codex: Standard workers run GPT-6.1 Sol at xhigh; new Economy profile with
  Luna xhigh workers and the `workforce-economy` launch layer.
- Claude Hybrid: `codex-run.mjs --role work` runs an escalated worker on Sol
  with a writable workspace; `result.json` includes observed usage and its
  availability status.

## 1.3.2 — 2026-10-12

- Audit coverage, both editions: the auditor gets its assigned FILES and a
  BUDGET (Claude: 40 tool calls, 80% of the 50-turn limit), and returns
  `STATUS: complete | partial` with NOT_REACHED. A partial pass is never
  presented as the whole.
- An auditor that returns `partial` or hits its turn limit is continued with
  SendMessage / `followup_task` (Hybrid: `codex-run.mjs --resume`) on its
  NOT_REACHED files, never replaced by a fresh auditor that rereads everything.
  A round ends only when every lens is complete; nothing goes to the worker
  before that.
- Only findings that quote a rule, document line, or acceptance line at a line
  that really violates it count; the cooperator opens both before accepting.
  Everything else is NOTES, which never go to the worker and never win a round.
  Policy: Claude 1.4.1, Codex 1.6.2.

## 1.3.1 — 2026-10-11

- Audit game, both editions: round 1 runs every lens, after that only the
  lenses that won the last round (found something real) play again. A lens
  that found nothing real is retired for that block and is not re-run to
  double-check; the reviewer still reads the whole diff. Policy: Claude 1.4.0,
  Codex 1.6.1.
- Claude Code: add the opt-in Hybrid profile. `opus` at high effort is the
  brain, `haiku` workers implement (`sonnet` when a worker loops), Codex GPT-6
  Luna xhigh audits and Codex GPT-6.1 Sol xhigh reviews blocks and stages,
  read-only. Chosen only explicitly or by standing preference; falls back to
  Agent roles when Codex is unavailable.
- Claude Code: add `skills/workforce-orchestrate/scripts/codex-run.mjs`, the only
  way the cooperator starts Codex. It feeds the packet on stdin from a file,
  turns approvals off, ignores the user's Codex config, and ends runs that go
  silent, ask for input, or run too long, so a background Codex run always
  reports back. Fixes a cooperator waiting hours on a Codex run that was
  waiting for input.

## 1.3.0 — 2026-10-08

- Reject AI co-author trailers in commit messages: CI job plus a versioned
  `commit-msg` hook in `.githooks/` (enable with `git config core.hooksPath .githooks`).
- Add the auditor role to both editions: `workforce-auditor` (Claude Code,
  `haiku` at effort xhigh) and `workforce_auditor` (Codex, GPT-6 Luna at xhigh),
  read-only, with the `workforce-audit` skill. After a worker submits a block,
  the cooperator (the orchestrator) chooses to audit it, skip, or start the next
  block with auditors running in parallel on one or more submitted blocks.
  Auditors play up to three rounds per block, report everything through one
  lens (docs, task, conventions), and the cooperator takes only real findings to
  the same worker.
- Rewrite the orchestration skills, dispatch, tools, roles, and global blocks of
  both editions around the cooperator flow: one routing record per edition, no
  duplicated rules, no instructed self-verification, reporters report
  everything and the cooperator judges.
- Update model resolution: Claude `sonnet` and `haiku` now resolve to Sonnet 5.5
  and Haiku 5.5 (Haiku 5.5 supports effort up to `xhigh`); Codex moves from
  GPT-6 Sol to GPT-6.1 Sol at the same price (policy 1.5.0). Checked 2026-10-08.

## 1.2.0 — 2026-09-24

- Move the Codex edition to the GPT-6 family (policy 1.4.0): GPT-6 Sol replaces
  GPT-5.6 Terra for implementation and block review and becomes the Standard
  orchestrator (a stated cost choice; Astra keeps stage acceptance, the Enhanced
  brain, and open design); GPT-6 Luna answers read-only lookups with Sol as the
  judgment fallback; effort is set per block (`medium` for settled blocks, `high`
  for debugging and non-trivial work). The `workforce-standard` launch layer now
  sets Sol high. Trim the Codex global block and document optional `config.toml`
  cost settings the kit does not install.
- Document the current Claude model resolution behind the kit's aliases: `fable`
  is Claude Fable 5.1, `opus` is Claude Opus 5.5 (lower price, `medium` default
  effort), `sonnet` is Claude Sonnet 5, `haiku` is Claude Haiku 4.5 with a
  retirement commitment no sooner than 2026-10-15 and `sonnet` as the probe
  fallback. Recorded in `profiles.json` (`modelResolution`, policy 1.1.0),
  dispatch, and the Claude Code docs. Workflow and role files unchanged.
- Codex delegates to GPT-5.6 Terra instead of GPT-5.5; block review defaults to high, with xhigh/max reserved for rare justified reasoning needs.

## 1.1.0 — 2026-09-17

- Add the Claude Code edition: `claude-workforce` binary installing subagent roles
  (`workforce-worker`, `workforce-probe`, `workforce-reviewer`), the
  `/workforce-orchestrate` skill with dispatch and tool references, worker, probe,
  review, and smoke skills, a routing policy, and a managed block in `CLAUDE.md`.
- Encode the brain/worker pattern found in live Claude Code configurations:
  `direct`/`build`/`pipeline` classification before any spawn, brain out of product
  code, explicit `model` per Agent call, write sets and turn budgets, same-agent fix
  rounds via SendMessage, review on finished boundaries, state in files, end-to-end
  proof. See `docs/research.md`.
- Port the shared workflow rules to the Codex edition: repository rules as
  PROJECT_RULES, SCOPE/OUT_OF_SCOPE packet fields, in-scope/follow-up/
  behavior-change finding tags, decision-before-brief, changelog content rule
  (Codex policy 1.2.0). Rewrite both READMEs around the two editions.
- Make the Claude kit opt-in: the managed block and the orchestration skill run
  only on `/workforce-orchestrate` or an explicit request; ordinary sessions spawn
  nothing. Normalize CRLF payload checkouts (Windows CI) and pin LF in git.
- Add repository-rule reading (`CLAUDE.md`, `AGENTS.md`, `.claude/rules/`,
  `CONTRIBUTING.md`) to every Claude role and a `PROJECT_RULES` packet field;
  add scope lock (`SCOPE`, `OUT_OF_SCOPE`), reviewer finding tags
  (in-scope / follow-up / behavior-change), and changelog content rules after a
  behavioral check showed a Sonnet brain expanding a two-bug fix into three review
  rounds. See "Behavioral check" in `docs/claude-code.md`.
- Make the installer target-aware: payload moved to `payload/codex` and
  `payload/claude`; one manifest, state directory, and marker pair per target so
  both kits can share a machine. `--home` is accepted as a generic alias.
- Treat named profiles as optional, adaptable recommendations; support custom or
  unnamed routing without inferring strict model requirements from a profile choice.

- Replace the per-task profile gate with contextual selection: concrete work proceeds,
  autonomous and unattended work chooses automatically, and existing preferences persist.
- Reserve questions for uncertain multi-stage work where the choice materially matters.
- Continue authorized prerequisites during a required question; disclose automatic
  routing deviations without creating a second gate. Strict runtime limits still apply.

## 1.0.0 — 2026-09-10

- Initial model-neutral Codex Workforce release.
- Standard and Enhanced hybrid profiles combining GPT-6 Astra and GPT-5.5.
- Explicit profile choice once per task, inherited by workers and retained on resume.
- Complete-result assignments, worker self-review, independent block review, stage acceptance.
- Native global agents, skills, managed instructions, and optional CLI config profiles.
- GitHub/npx install, update, status, dry-run, and ownership-aware uninstall.
- English and Russian documentation, installer tests, and instruction acceptance cases.
