# Research and routing rationale

The 1.10.0 section below was prepared on 2026-12-22, the v12 section on 2026-11-15, the v10 and v11 sections on
2026-10-21, the v9, v8, v7, v6, and v5 sections on 2026-10-20, and the Route Decision synthesis on 2026-10-19,
all for both editions.
The earlier Claude Code configuration survey was recorded on 2026-09-17; later
project observations carry their own dates. Those historical reports are not
current routing instructions or independently repeated benchmarks for this kit.
The authoritative workflow is the [Codex orchestration skill](../payload/codex/skills/workforce-orchestrate/SKILL.md)
and its [Claude counterpart](../payload/claude/skills/workforce-orchestrate/SKILL.md).

## Release 1.10.0 — 2026-12-22: who writes the code

Codex policy 1.20.0, Claude policy 1.15.0. One private TypeScript project, two runs per
row, list prices. The large task clears 178 lint warnings in about 50 files under one
behavior contract. Every run in the table kept the contract and passed CI.

| Large task, GPT-6.3 Astra as the cooperator | Price | Time |
| --- | ---: | ---: |
| Astra alone, no kit | $1.21 | 4:18 |
| Kit 1.10.0, Astra does it itself | $1.54 | 5:34 |
| One GPT-6.2 Sol worker and a Sol review | $2.19 | 13:40 |
| One Claude Sonnet 5.6 medium worker and a Sol review | $2.45 | 14:39 |
| Sonnet 5.6 high | $2.60 | 15:51 |
| Opus 5.6 medium | $3.66 | 15:42 |
| Opus 5.6 high | $3.96 | 17:27 |
| Astra at high, Opus 5.6 medium | $4.08 | 15:22 |

- **Delegation.** On a task of this size a worker roughly doubled the price and tripled
  the time. On two tasks of about 20 turns it cost three to four times as much. So Astra
  does such work itself; workers are for parallel deliverables and work larger than one
  context. That boundary is a judgment: nothing larger was measured.
- **Claude worker.** Opus cost 49–62% more than Sonnet medium and kept the same contract.
  So Sonnet medium is the working level. Two runs per level do not separate Sonnet medium
  from high.
- **Not measured.** Astra as a worker, two or more workers in parallel, and Hybrid after
  its last change: in two earlier Hybrid runs Astra took the Claude CLI for a forbidden
  external service and used Sol. The text now says that choosing Hybrid permits it.

Evidence: [1.10.0 on Codex](../evaluation/evidence/2026-12-22-v20-std/COMPARISON.md),
[worker calibration](../evaluation/evidence/2026-12-22-hyb-calib/COMPARISON.md),
[no kit and Sol worker](../evaluation/evidence/2026-12-22-hyb-final-codex/COMPARISON.md).
In that last run the column `hyb` is a Sol worker too, for the reason above.

## v12 (release 1.7.0) — 2026-11-15: iterations and the reviewer's effort

Claude policy 1.12.0, Codex policy 1.15.0. Not measured.

Two reports from live use (the maintainer, 2026-11-15):

- **Every worker ran the project's checks itself.** With several workers in
  one checkout, the same suite ran several times at once on one machine, and
  each run saw the other workers' unfinished edits. v12 gives the project-wide
  checks to the cooperator: one run per iteration on the tree that holds every
  submitted block, a worker's own check narrowed to its files, and each
  failure sent to the worker whose WRITE_SET holds the failing file.
- **The reviewer ran at xhigh on every block.** In the v11 cells the reviewer
  took $0.66 of the large Claude task's $2.91 and $0.26 of the small Sol
  task's $0.65. v12 keeps GPT-6.1 Sol as the reviewer and makes its effort the
  cooperator's choice: high as the working level, xhigh where a miss is
  expensive or the tracing is long.

Neither change has a measurement of its own. The bench does not yet count who
ran the project's checks or how often.

| Source | What it reports, as read | Use here and its boundary |
| --- | --- | --- |
| [Effective Strategies for Asynchronous Software Engineering Agents](https://arxiv.org/html/2603.21489v1) (Geng and Neubig, 2026-03) | A manager with engineers in separate git worktrees; changes enter main "only through explicit merge and test validation". A shared workspace with instruction-level separation scored below worktrees: 55.5 against 63.3 on PaperBench, 56.1 against 59.1 on Commit0-Lite. Higher API cost; runtime not substantially lower | Integration is validated in one place, by whoever merges. The kit keeps a shared checkout, so that run happens when the writers are done. The ablation numbers come from a model-written summary of the page's second half. |
| [Multi-agent Collaboration with State Management](https://arxiv.org/html/2605.20563) (STORM, 2026-05) | One shared workspace with a version counter per file: a write is rejected when a file the agent read has changed. Commit0-Lite with Sonnet 4.6: 82.5 against 63.8 for worktrees and 66.4 for one agent. Concurrent shell commands are not serialized | Concurrent runs in a shared workspace stay open even where concurrent writes are handled. The limitation is from a model-written summary. |
| [Which Agent Causes Task Failures and When?](https://arxiv.org/abs/2505.00212) (2025; abstract only) | Automatic attribution of a failure from logs: the best method names the responsible agent in 53.5% of cases and the step in 14.2%; some methods are below random | A failed check goes to its owner by the failing file's WRITE_SET, not by reading transcripts; what no block explains stays with the cooperator. |
| [Which LLM should review your code?](https://www.qodo.ai/?p=22396) (Qodo, 2026-10-12; a vendor's blog) | 125 internal PRs with 703 known bugs, scored by an LLM judge. "More reasoning is not always better": a higher level usually raises recall and lowers precision. Claude Opus 5.5: F1 56.8% at high and 54.0% at xhigh. GPT-6 Sol: F1 48.7% at medium for $0.18 per PR, 48.4% at xhigh for $0.51, with recall 49.3% against 41.4% | xhigh is for a review where a miss costs more than extra findings to judge. Internal data, some configurations run once, GPT-6 Sol and not 6.1, no high level for Sol; the Sonnet figures in its text and table disagree. |
| [GPT-5.5 reasoning curve](https://www.stet.sh/blog/gpt-55-codex-graphql-reasoning-curve) (stet.sh, 2026-05-07, updated 2026-11-11) | 26 Go tasks, one run each, GPT-5.5 in Codex 0.128.0. At high and at xhigh: tests pass 96% and 92%, review-quality score 2.82 and 3.37, $4.49 and $9.77 per task. The author keeps high as the default and xhigh for ambiguous or high-risk work | The same shape for a model that implements: xhigh buys depth at about twice the price. An older model and one seed; the author calls it inspect-grade. |
| [Reasoning effort, not tool access, buys first-try reliability](https://arxiv.org/abs/2607.02436) (Mehta, 2026-07; abstract only) | 90 runs building one app from one specification: first-try perfect runs 28% at high and 89% at xhigh, corrective prompts cut about five times, 9–29% more cost | Why light workers stay at xhigh. It is not a study of review. |
| Claude Code [sub-agents](https://code.claude.com/docs/en/sub-agents.md) and [changelog](https://code.claude.com/docs/en/changelog.md) (read 2026-11-15) | The Agent call takes `effort` from 2.1.292 on; the order is `CLAUDE_CODE_EFFORT_LEVEL`, the call, the role's frontmatter, the session. 2.1.317: a subagent on another model uses that model's saved effort. 2.1.321: reports from background subagents that wait together are answered in one model call | The texts no longer say the Agent tool has no per-call effort. Checked on 2.1.325: one role on one model answered the same question with no tool call in 5 seconds at `low` and with ten in 18 seconds at `xhigh`. The changelog entries were read as a summary. |
| [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) (read 2026-11-15) | Claude Fable 5.2 $8 / $40, cache read $0.20; Fable 5.1 $10 / $50; Opus 5.5, Sonnet 5.5, and Haiku 5.5 as recorded | `fable` in the record is Fable 5.2; an Agent call with `model: "fable"` resolved to `claude-fable-5-2`. |

## v10 and v11 (release 1.5.0) — 2026-10-21: route by measured anchors

Claude policy 1.11.0, Codex policy 1.13.0.

The 1.4.1 cells were broken down by role, cost component, and input source:

- **Route choice.** The Opus cooperator did the bug hunt and the patch review
  itself in 6 of 6 runs. The Sol cooperator delegated all 12 of its tasks, at
  about twice the price of doing them directly. The Codex launch layer told it
  to use Luna workers, and both editions forbade numbers in the route choice.
- **Haiku tier.** Haiku requests above the 100k tier made 64% of Haiku's
  price: $0.61 per large Claude task.
- **Re-review.** A delta round of review cost about $0.08, a quarter of the
  first review. Two of three large Claude tasks had accepted a fix after the
  review without one.
- **Sol cooperator input.** Code reading was 3–13% of its input. Most of it
  went to the kit text (27–55%) and the first prompt (36–44%), carried through
  about 25 requests.

v10 changed three things: route anchors (a task of about 20 turns is done
directly), Haiku blocks sized to stay under the tier, and a delta review of
every change after a review.

- **Contract:** 24 of 24.
- **Route:** the tasks of about 20 turns cost 31–53% less.
- **Haiku blocks:** six blocks instead of three halved the surcharge. But the
  cooperator and the reviewer did more work, the large Claude task cost 24%
  more, and the Opus line 9% more.

v11 is v10 without the block sizing.

- **Contract:** 24 of 24.
- **Opus line:** $4.70 against $4.85.
- **Sol line:** $2.37 against $2.68.
- **Bug hunt and patch review on Sol:** about half the price.
- **Re-review:** no file of a result was written after the last review began.
- **Repeated run:** one Opus run was repeated after its model looped on one
  reply up to the output limit.

The OpenAI API was 20–60% slower per request that day, so Sol's wall time is
not compared, and the README keeps 1.4.1's Sol numbers.

## v9 (release 1.4.1) — 2026-10-20: the basis of a kept verdict

Claude policy 1.10.0, Codex policy 1.12.0, unchanged.

An external audit of the v8 report and a recount of its logs found three
things:

- **The reviewer accepted a contract break that it had listed itself.** In one
  large Claude task the reviewer listed both changed fallbacks on database data
  (`|| null` to `?? null`, `|| {}` to `?? {}`). It marked them kept because
  today's callers normalize the input, yet the task's contract protects those
  checks. The skill allowed this: "kept" accepted "the value's real range" as a
  basis without tying it to the inputs the contract covers.
- **v7 started with a warm cache.** Five of twelve v7 Opus cells found their
  whole prompt prefix already cached, written by an aborted attempt of the same
  cells less than an hour earlier. Priced cold, v8 on Opus cost 8% more than
  v7, not 14%.
- **Two counters were wrong.**
  - `accept.mjs` was used for 14 closes, all closed. The counter had taken a
    commit message that mentioned the script for a close, and read only one of
    two closes in one command.
  - The reviewer's `MODE` is in its packet: in 4 of 10 delegated Codex cells one
    reviewer did block and stage review in one pass.

v9 changes only what "kept" means for the reviewer:

- the same results and errors for every input the contract covers;
- outside data (a database row, a message, parsed JSON, an environment
  variable), and any value taken from it, can hold anything;
- a guard counts when the code under review runs it itself;
- a guard in today's callers counts only when the contract protects an outer
  behavior and every path to it is traced;
- a violated or not-established site keeps the block not accepted.

Before the series, the reviewer alone was replayed on saved results, with the
same packets on the same trees.

- **First wording** ("a guard … on the same path is a basis"): one replay of
  three still accepted the break, by counting the callers' normalization as a
  guard on the path.
- **Final wording:** the break was caught in 6 of 6 replays on two results, one
  of which the patch had not seen. On a correct result there was no false
  finding (0 of 3). Elsewhere there was one low-severity false finding (1 of 9).

The v9 series ran 24 cells with the same tasks, models, and launch layers. The
no-kit and v8 cells were taken from their own runs.

- **Contract:** held in 24 of 24 (v8: 23).
- **Opus line:** $4.85 against v8's $5.18 (−6%), 34.7 minutes (−14%).
- **Sol line:** $2.68 against $2.81 (−5%), 39.6 minutes (−26%).
- **Mechanics:** 0 Codex wait timeouts; 11 `accept.mjs` closes, all closed.
- **Large Claude task:** the reviewers made 2, 1, and 3 real findings, and none
  reached the final code (contract 3 of 3; v8: 2 of 3).

The data and a command that recomputes it are in `evaluation/evidence/`.

## v8 — 2026-10-20: review against the contract

Claude policy 1.10.0, Codex policy 1.12.0. v7 measured 2026-10-20 (private suite, 30
cells, report corrected after an external audit) cost less than v6 in 7 of 8
groups, but «solved» meant only that the suite's check passed. A hidden test of
the large task's contract (defensive checks on database and JSON data stay),
run on the saved final code of every earlier run, found the behavior broken on
the Claude line in 3 of 3 large tasks without review (no kit, v5, v7 without
the reviewer) and in 1 of 3 with the v7 review, which missed two such sites in
one task; on the Codex line in none. In four of six large Claude tasks the
briefs left out the file-size limit, and CI failed on it in three of them; the
Codex cooperator woke 72
times on one-minute waits, mostly to write a status or look at the workers'
files. v8 changes how acceptance works:

- **The reviewer checks the contract:** the packet carries CONTRACT with its
  source; the reviewer lists every changed protective site from the diff and
  gives each kept, violated, or not established, without writing a paragraph
  per line, and checks the other requirements too.
- **A passed check closes a condition:** `accepted_if <check> on tree:<hash>`
  closes through `scripts/accept.mjs` when a recorded run of that check passed
  on the reviewed tree; a later code change sends the delta to the same
  reviewer.
- **Stage review only for an unreviewed integration part,** on Sol xhigh.
- **Constraints before the work:** each limit of the touched areas once, with
  scope and source; an unknown limit is the worker's first step.
- **Codex:** no GPT-6 Astra and no Enhanced profile; the ladder ends at Sol;
  the launch layers set `[features.multi_agent_v2]` waits to 20 minutes (Codex
  0.163.0 requires min ≤ default ≤ max).

## v7 — 2026-10-20: the organization around light workers

Claude policy 1.9.0, Codex policy 1.11.0. v6 measured 2026-10-20 (private suite, 30
cells) showed where the money goes when light workers do the work: on the
Codex line the Luna workers took 7.3% of the price, the Sol cooperator 62.1%,
the reviewer 24.5%, and three default audit lenses 6.1%; Haiku requests over
100k tokens of prompt gave 80% of Haiku's price; workers redid blocks after CI
rejected a file-size limit the brief had not named. An external audit of that
run also found that the variant without the reviewer still delivered a
reviewer requirement through the launch layer and the global blocks. v7
changes the organization, not the workers:

- **The route decision counts the whole route** a brief sets off (the
  cooperator's turns, the worker, the review, the fix rounds), not the brief
  alone.
- **No audit lens by default;** a lens runs for an area the checks and the
  review do not cover. The Sol xhigh review of light workers' blocks stays,
  and blocks ready together share one review run.
- **Fewer cooperator turns:** no polling, sleep, or scheduled wake-ups while
  agents run; workers send their packet, a blocker, or a contract question,
  not progress.
- **Briefs name the project's constraints with their source files;** workers
  keep long output in files and read what the next decision needs.
- **One install policy** (`reviewBlock`, `reviewStage`) renders every
  installed text, so a variant cannot deliver contradicting instructions; the
  bench checks each variant's delivered texts before a run.

These changes come from the measurement and its audit, not from new sources.

## v6 — 2026-10-20: light workers under a strong cooperator by default

Claude policy 1.8.0, Codex policy 1.10.0. v6 replaces the v5 rule "start
yourself; size is not a reason" with the scheme the user works with: the
cooperator is the brain and the integrator, and light models at xhigh do the
reading and the typing.

- **Hybrid (Claude Code) and Economy (Codex) are the defaults.** Workers and
  probes on Haiku 5.5 or GPT-6 Luna at xhigh, auditors on Luna, the reviewer on
  GPT-6.1 Sol at xhigh. Per token, Haiku costs 1/40 of Opus 5.5 while a
  request's prompt stays at or under 100k tokens and 1/8 above, and Luna 1/20 of
  Sol. v5 started no agent in 24 of 24 runs (2026-10-20), so all of its cost was
  on the expensive model; on the large lint task three Opus forks (2026-10-19,
  no kit) did the bulk for $3.06, which at Haiku prices is $0.13. That is a
  re-pricing of tokens, not a measurement of Haiku.
- **What the cooperator does itself:** only work whose packet would cost as
  much as doing it. It looks as far as the brief needs and does not solve the
  task first to dictate it. Parts with disjoint write sets run in parallel.
- **Every delegated block is audited and reviewed.** The Sol xhigh review is
  how cheap work is accepted; real findings go back to the same worker and the
  same reviewer checks the delta. In the user's practice the reviewer catches
  real defects in light workers' results again and again. The v4 reviewers
  received diffs that were already fixed, so their value on cheap workers'
  output was never measured.
- **A check keeps its exit code.** A v5 run piped CI into `tail`, lost its
  status, and ran the full CI again before committing.
- **The Codex global block no longer points at the routing record;** the
  defaults are in `dispatch.md`.

| Source | What it reports, as read | Use here and its boundary |
| --- | --- | --- |
| [The advisor strategy](https://claude.com/blog/the-advisor-strategy) (Anthropic, 2026-04-09) | Haiku executing with an Opus advisor: BrowseComp 41.2% against 19.7% for Haiku alone, 29% below Sonnet alone at 85% lower cost per task; Sonnet with an Opus advisor: +2.7 points on SWE-bench Multilingual at 11.9% lower cost per task; the advisor answers in about 400–700 tokens | The strong model's tokens go to decisions, the cheap model's to the work. The advisor tool is an API beta; Claude Code 2.1.303 has an `advisorModel` setting that the kit does not use. |
| [Claude Haiku 4.5 launch coverage](https://thenewstack.io/anthropic-launches-claude-haiku-4-5/) (2025-10) | A larger model splits a problem and hands the parts to parallel Haiku sub-agents | The hybrid layout. Secondary coverage; the announcement itself was not read. |
| [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing), [OpenAI pricing](https://developers.openai.com/api/docs/pricing), [OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) (read 2026-10-20) | List prices; Haiku 5.5 pays five times more for a request whose prompt is over 100k tokens; OpenAI bills cache writes at 1.25x input | The ratios in the skills and dispatch; a Haiku worker gets a fresh context with a packet instead of a fork. |
| [Towards a Science of Scaling Agent Systems](https://arxiv.org/html/2512.08296) | More agents lowered results when one agent already succeeded on about 45% | Measured with agents of one model; it says nothing about cheap workers under a strong cooperator. v6 keeps work a packet does not pay for with the cooperator. |
| [What Should a Skill Remember?](https://arxiv.org/html/2606.09421v1) (cited by an external review of v5; not read) | Removing concrete commands can shrink a skill and raise the work that follows | The CI recipe in the skills stays concrete. |

v6 is measured on the private suite against the no-kit and v5 cells of the
2026-10-19 and 2026-10-20 runs, with and without the reviewer on the large task
(`evaluation/runs/`, not in git).

## v5 — 2026-10-20: start yourself, one independence rule, a short default path

Claude policy 1.7.0, Codex policy 1.9.0. Three changes, motivated by a local
benchmark of v4 against no kit on 2026-10-19 (private suite; the numbers below
are observations from that run, not a measurement of v5):

- **An unknown cause is not a reason for an agent.** The cooperator looks first
  and adds an agent only for a need it can name. On a bug known only by its
  symptom, the Codex cooperator handed the investigation to a worker and added
  a reviewer in two of three repeats: 51 and 61 model requests against 16–17
  without the kit, for the same result; its repeat without agents took 19.
- **One independence rule for own and delegated work.** Required review runs
  whatever it costs; the kit itself requires only that the cooperator read every
  delegated diff; an optional reviewer or audit lens needs a named open question.
  The Codex cooperator had added a reviewer under "money, security, data" in 7
  of 12 runs although the project had no review rule; those reviewers received
  diffs that were already fixed, so their value was not measured.
- **A short default path.** The orchestration skill keeps what every task
  needs; the delegation procedure moved to `references/delegation.md`, read in
  full before the first agent; the routing record is read only when a model is
  chosen. The Codex cooperator had read the 12k-character routing record in 12
  of 12 runs, including runs without agents. In its runs without agents the
  extra input over no kit (+12–18%) is of the order of the kit text times the
  number of requests; that is an estimate, not a measurement.

| Source | What it reports, as read | Use here and its boundary |
| --- | --- | --- |
| [Towards a Science of Scaling Agent Systems](https://arxiv.org/html/2512.08296) (v3; journal version in *Nature Machine Intelligence*, 2026-07-24, not read) | 260 runs on six benchmarks: when one agent already succeeds on about 45% or more, more agents lowered results; on SWE-bench Verified every multi-agent design was worse (−2% to −15%); token overhead +58% to +515% | Start yourself; add agents for a named need. Older models; no threshold is transferred. |
| [Evaluating AGENTS.md](https://arxiv.org/html/2602.11988) (2026-02) | Context files: success change not significant, cost +20–23%; tools named in the file get used (1.6 against under 0.01 per task); no dependence on file length | Procedures named on the default path get used, so delegation moves off it instead of only getting shorter. |
| [SWE-CC](https://arxiv.org/html/2610.06193v1) (2026-10) | Functionally correct runs violated 43% of applicable mandatory policies; half of the violations happen in intermediate steps | Required independence stays required and is tracked on the OPEN list. |
| [ParanoiaEval](https://arxiv.org/html/2610.08662) (2026-10) | Excess defensive work in 11–59% of runs; the evidence that makes it unnecessary halves it (24% against 48%); validation owned by CI or maintainer review was repeated regardless; native-harness comparisons only | An optional review needs an open question; validation the project already owns is not repeated. |
| [MCR-Bench](https://arxiv.org/html/2608.27442v1) (2026-08) | Reviewers flag resolved defects as new (38% of state errors) | The reviewer packet says what is already fixed and which checks ran. |
| [Sentry](https://arxiv.org/html/2610.02994v1) (2026-10) | A lesson collection kept in context lowered scores against the same lessons attached at the failure | The delegation procedure is attached at the fork, not loaded for every task. |
| [SkillsBench](https://arxiv.org/html/2602.12670v1) (2026-02) | Curated skills +16 points on average, software engineering +4.5; two or three skills best; comprehensive documentation −2.9 on a small sample | A focused default path. |
| [SkillReducer](https://arxiv.org/html/2603.29919v2) (2026) | In 600 skills: 38.5% rules, 40.7% background, 12.9% examples; moving non-rules to on-demand files cut bodies by 39% with quality not lower for 86% of skills; failures came from examples that act as requirements and rules hidden in examples | Rules stay in `SKILL.md`; procedures and rationale move to a reference; one example per concept, rules stated outside examples. |
| [SkillZip Pro](https://arxiv.org/html/2608.30785) (2026-08) | Compression fails through lost reachability; contracts must stay verbatim | Each moved part has an explicit "read when" line; the packet template is unchanged. |
| [Is Progressive Disclosure All You Need?](https://arxiv.org/html/2607.17598) (2026-07) | One flat level of disclosure helps; a second level hurts | References sit one level below `SKILL.md`. |
| [Skill-use](https://arxiv.org/html/2608.04828) (2026-08) | Triggering a skill and following it fail separately; a partial procedure is worse than none | Delegation is read in full before the first agent. |
| [Token Reduction Is Not Cost Reduction](https://arxiv.org/abs/2607.12161) (2026-07, abstract only); [instruction-compression trial](https://arxiv.org/html/2603.23525v1) (2026-03) | Token cuts did not track billed cost under prompt caching; moderate compression cut cost, aggressive compression did not | v5 is judged by cost per solved task and by requests, not by skill size; the trim is moderate. |

These sources were read on 2026-10-20 through a page-extraction tool that
covers the first 100,000 characters of each HTML version; later sections were
not read. Their results do not establish performance for this kit.

## Route Decision — 2026-10-19

The 1.4.0 draft (Codex policy 1.8.0, Claude policy 1.6.0) uses this objective:

$$
a^*(s)=\underset{a\in A_{\mathrm{allowed}}(s)}{\arg\min}
\left[C_{\mathrm{step}}(s,a)+\mathbb{E}\!\left[V^*(S')\mid s,a\right]\right].
$$

Choose the next allowed action by the expected full cost of reaching the agreed,
verified and delivered outcome. This is a design synthesis, not a formula copied
from one paper or a claim that this instruction pack computes an optimal policy.
`s` describes the available task knowledge; `S'` is the state after observing the
action's result. `V*` denotes the best allowed continuation cost under an assumed
model. That cost is unknown in ordinary use. The instructions use grounded
qualitative comparisons, without invented probabilities or numerical scores.
The [POMDP introduction](https://www.pomdp.org/talks/who-needs-pomdps/index.html)
provides background on decisions under partial information; [metareasoning for
planning](https://arxiv.org/abs/1505.00399) provides background on the cost of
deliberation itself. Neither supplies a fitted transition model for this kit.

### Practical interpretation

Permissions, separately explicit user constraints and applicable mandatory
project rules define admissibility before cost comparison. Recommendations do
not become mandatory solely because a document or skill exists. Required skills
remain required. An action that is already known to leave a necessary prerequisite
unavailable is not made useful by choosing a more capable model.

The working state covers the agreed outcome, observed work, current evidence,
open obligations, permissions and remaining budgets: `(G, X, E, U, P, B)`. These
are conceptual fields in the existing task record, not six required files. For
build/pipeline work, the cooperator retains the record in the permitted task
store and restores it after handoff or compaction. Direct work needs no separate
state file. An obligation closes only with evidence of completion or a sourced
reason it does not apply. Changing workers, reaching the audit cap, submission,
environmental blockage and budget exhaustion preserve unresolved obligations.
New task-relevant dependencies can add obligations; minimizing their count is
not the objective.

Evidence remains useful only for the source, scope and relevant conditions it
actually covers. Reuse a passed check while those conditions hold; recheck
affected conclusions after a relevant source, environment or dependency changes.
Parallel audits require a stable view of their read dependencies, including
relevant uncommitted work. Disjoint write sets alone do not establish that view.
A reviewer verdict cannot replace a missing mandatory check. Once the outcome
and requirements are confirmed, perform the agreed delivery and stop. BLOCKED
and BUDGET_STOP retain unfinished work; they are not zero-cost successful ends.

Cost comparison includes routing, all participating agents, context transfer,
checks, failed attempts, recovery and necessary human work. One script call can
still contain many costly operations. Money, elapsed time and human effort can
conflict; no universal weights are supplied. The policy therefore does not run
an elaborate route search before each routine read. The executable instructions
live under "Choosing the next move" in the
[Codex](../payload/codex/skills/workforce-orchestrate/SKILL.md#choosing-the-next-move) and
[Claude](../payload/claude/skills/workforce-orchestrate/SKILL.md#choosing-the-next-move)
orchestration skills, and the situation table for delegated work in their
`references/delegation.md`; the skills state the rule in words, without the formula.

### Primary research and the limited inference used here

The following September–October 2026 papers motivate parts of the design.
Their results do not establish performance for Agent Cooperator.

| Source | Relevant contribution and boundary of use |
| --- | --- |
| [Jev](https://arxiv.org/html/2610.13092v1) | Evaluates cost of delivered results, including auxiliary work and unsuccessful attempts. Motivates whole-execution accounting; supplies no savings estimate for this kit. |
| [RepoNorm](https://arxiv.org/html/2610.07757v1) | Represents repository norms with scope, conditions and strength. Motivates applicability-aware obligations rather than promoting every convention to a hard constraint. |
| [CaMeLoT](https://arxiv.org/html/2609.18674v1) | Examines action and execution-sequence constraints. Motivates checking necessary transition conditions; this Markdown policy does not reproduce its formal planning machinery. |
| [SemNav](https://arxiv.org/html/2609.31176v1) | Builds task-relative context and connects reuse to repository state. Motivates targeted reading and explicit evidence scope. |
| [SWE-CC](https://arxiv.org/html/2610.06193v1) | Separates functional results from compliance during execution. Motivates tracking process requirements alongside output correctness. |
| [Sentry](https://arxiv.org/html/2610.02994v1) | Distinguishes invocation failures, lack of progress and unsupported actions. Motivates diagnosis before a retry or handoff. |
| [CIPO](https://arxiv.org/html/2610.04991v1) | Learns choices between primitive tools and composed procedures using alternative continuations from a state. Motivates optional skill selection; installing a skill does not reproduce the learned policy. |
| [HEXIS, v2](https://arxiv.org/html/2609.30123v2) | Separates model reasoning from state and transition control. Motivates retained state and explicit conditions; this kit does not add a runtime state machine. |
| [StateWise](https://arxiv.org/html/2610.05241v1) | Examines the validity of stored premises used for continuation. Motivates revisiting affected evidence when its assumptions change. |
| [ParanoiaEval](https://arxiv.org/html/2610.08662v1) | Uses controlled changes in evidence to examine unnecessary defensive work. Motivates paired behavior cases and stopping when task-local requirements are satisfied. |

### Usage provenance and validation limits

The [OpenAI Codex exec mapper at commit
`1b89beea82ae60e0dbeacb38f1ad2eae9dfed377`](https://github.com/openai/codex/blob/1b89beea82ae60e0dbeacb38f1ad2eae9dfed377/codex-rs/exec/src/event_processor_with_jsonl_output.rs)
was inspected on 2026-10-19. `usage_from_last_total()` copies the accumulated
thread counters into `turn.completed.usage`; it returns default zeros when no
usage was captured. A completion label alone does not establish a per-run delta,
and a zero report alone does not prove that no resources were spent.

The Hybrid wrapper consequently replaces cumulative snapshots instead of summing
them and exposes `tokens.status`, nullable run fields, source and scope. Cached
input is included in input and is not added again. Incomplete run evidence is
marked partial; incremental-only events without reliable identity are not
summed. The internal raw `token_count` adapter is exercised by synthetic
fixtures and is not claimed to be a public exec stdout event.

Live measurements on 2026-10-19 (codex-cli 0.163.0, Claude Code 2.1.303):

- A Codex thread keeps counting across `codex exec resume`. A Luna audit run
  reported 79,504 input (69,888 cached) and 406 output tokens; a one-word reply
  on the resumed thread reported 95,762 input and 411 output, that is +16,258
  input and +5 output. The latest `threadTotal` is therefore the running total
  of that agent, and the wrapper's `--baseline <previous result.json>` gives a
  resumed run's own usage by subtraction.
- The token count Claude Code reports for a subagent (`totalTokens`) equals the
  usage of its last request: a `sonnet` worker reported 39,483 (2 input, 537
  cache creation, 37,228 cache read, 1,716 output), while the session's
  `modelUsage` for `sonnet` was 298,092 cache read, 37,765 cache creation and
  9,856 output. The count is the agent's context size, not its spend; ceilings
  compare the latest count and never add counts across continuations.
- Claude Code reads `AGENTS.md` only when the project has no `CLAUDE.md`
  (checked with marker files in both arrangements).
- Kit versus a plain session on a real 16-file mechanical fix in a private
  TypeScript service (9 lint errors plus 25 async route handlers), one run each,
  same model and effort, all results green: Opus 5.5 took 4:42 and $0.68 alone,
  6:18 and $0.98 with the kit at `0d1e02f`, 7:48 and $1.48 at `4232092`;
  GPT-6.1 Sol took 3:33 and about $0.41 alone, 9:39 and about $1.76 at
  `0d1e02f`, 7:10 and about $1.59 at `4232092`. Both cooperators had
  classified the work as `build`. This is why mechanical changes are now
  `direct`.
- A known 49-file change (178 warnings of two behavior-sensitive lint rules,
  same requirements, one run each): Opus 5.5 alone made 87 tool calls and 88
  model requests in 11:12; with the kit, a cooperator, three workers, and a
  reviewer made 179 calls and 181 requests in 17:32. GPT-6.1 Sol alone made 45
  calls and 41 requests in 8:44; with the kit, 228 calls and 166 requests in
  12:05 (three Sol xhigh workers, a Sol reviewer, and Astra stage acceptance).
  The mean input per request fell with the team (Opus 99.6k to 53.8k, Sol
  79.3k to 70.5k) but the number of requests rose two to four times. No
  worker hit its budget, so the ladder was not exercised. This is why size no
  longer justifies a team and every agent needs a named reason.

Behavior cases compare decisions from states that differ in one material fact,
such as current versus stale evidence or completed versus missing required work.
Installer tests establish installation behavior; runner tests establish parsing
and process boundaries. Neither proves agent adherence, optimality, effective
model availability, or reduced cost. Measuring a policy change requires matched
tasks, outcome and obligation checks, actual usage from all participants,
rework and elapsed time. No before/after savings result is claimed here.

## Live configurations — historical survey, 2026-09-17

### LeanerCloud `dotclaude` (global CLAUDE.md)

- Loop: implementer does one atomic plan task; an Opus reviewer reads the diff on
  six dimensions (completeness, correctness, security, bugs, duplication,
  over-engineering); the implementer fixes; the same reviewer re-reviews until a
  pass has "no actionable findings".
- Continuity: "Reuse live agents via SendMessage when they already hold relevant
  files and context." Fresh agents only for independence (adversarial review), a
  different tier, or polluted context. Same-file work is batched into one agent;
  independent calls run in parallel with `run_in_background`.
- Routing: Haiku for mechanical edits and lookups; Sonnet for simpler
  implementation with a decided shape; Opus for planning, review loops,
  architecture, debugging, non-trivial implementation; Fable as a reserve tier for
  the hardest money-path and architecture calls. "When in doubt, go one tier
  cheaper and re-spawn stronger if it struggles" except for the Opus defaults.
- Every Agent call sets the model explicitly.
- Verification: "Never mark a task complete without proving it works." Trace the
  real end-to-end scenario; green tests are necessary but not sufficient.
- Source: https://github.com/LeanerCloud/dotclaude/blob/main/CLAUDE.md

### paulingham `.claude` (global playbook)

- Work-class routing before any pipeline: PAIR (questions, spikes, docs, config,
  trivial code), BUILD (bug fixes, standard features), PIPELINE (critical or
  cross-cutting). Only PIPELINE gets the heavy orchestration.
- Pipeline: Plan -> Build (worktrees, parallel subagents) -> Security review +
  Code review (parallel) -> Final gate (parallel validators) -> Ship.
- The orchestrator "never writes code/tests". Builders run on Sonnet; planning
  and ship on Opus; review roles currently execute on Sonnet despite an Opus
  contract.
- Source: https://github.com/paulingham/.claude/blob/main/CLAUDE.md

### AndreAlbuquerque `claude-config`

- `@pm` router classifies into DIRECT / SINGLE / BATCH / EPIC / DISCOVERY-NEEDED
  and routes to researcher, implementer, qa, reviewer. Small work is direct.
- "Deep review escalation is not the default. Use it only for: large features
  (> 5 files or multiple domains), refactors, security-sensitive code, or
  performance-sensitive paths."
- Agents carry `model`, `maxTurns`, `memory`, `tools` in frontmatter, with
  scope-drift guardrails and soft tool budgets.
- Source: https://github.com/AndreAlbuquerque/claude-config

### Frameworks

- Superpowers, subagent-driven development: fresh implementer per task; one task
  review covering spec compliance and code quality; fix rounds 1-3 resume the
  same implementer, rounds 4-5 use a fresh, more capable model; one broad final
  review; "Turn count beats token price"; ledger file as recovery because
  "Conversation memory does not survive compaction".
- GSD (Get Shit Done): plans grouped into dependency waves; fresh executor per
  plan with its own context, often in a worktree; executors write `SUMMARY.md`;
  "Orchestrator coordinates, not executes"; a verifier checks the phase goal.
- Compound Engineering: brainstorm -> plan -> build -> review -> capture
  learnings, as skills per stage rather than a mandatory per-task swarm.
- Sources: https://github.com/obra/superpowers,
  https://github.com/gsd-build/get-shit-done,
  https://github.com/EveryInc/compound-engineering-plugin

### Daily-use reports

A widely upvoted r/ClaudeCode workflow post (August 2026) and its top comment
describe the same shape: a planning brain that never writes code, versioned task
briefs, one task per fresh context, cheap workers and an expensive brain, hard
concurrency and turn limits, explicit allowed files per worker, verification gates,
and state saved to files rather than context. Reddit could not be fetched
programmatically during this check; the description follows the user-provided
summary.

### Controlled experiment

Fresh Worktree, "Are better models replacing Superpowers?" (August 2026): the same
greenfield gym-booking app, five runs per workflow, a frozen 66-test suite.

| Workflow | Median cost | Median time | Subagents | Tests |
| --- | ---: | ---: | ---: | ---: |
| Plain Opus 5 | $5.62 | 20.1 min | 0 | 66/66 |
| Opus builder + Fable reviewer | $17.48 | 42.1 min | 2 | 66/66 |
| Superpowers | $35.49 | 111.6 min | 28 | 64/66 |

Caveats from the author: plain Opus wrote zero unit tests; one benchmark on a
greenfield task; brownfield results pending.
Source: https://fresh-worktree.ghost.io/are-better-models-replacing-superpowers/

## Historical policy rationale

Items 1–9 describe the 2026-09-17 design; items 10–12 record later project reports.
They explain the evolution of the kit. Current budgets and transition rules in
the orchestration skill supersede earlier round-based escalation and unconditional
continuity statements here.

1. **Classify before orchestrating.** The surveyed setups used a gate (PAIR/BUILD/
   PIPELINE, DIRECT/SINGLE/BATCH/EPIC). The kit uses `direct` / `build` /
   `pipeline`, and `direct` never spawns agents.
2. **Brain/worker, not a tree of general-purpose agents.** An expensive brain
   plans, briefs, integrates, and accepts; cheaper workers implement in fresh
   contexts with explicit scope. The brain does not write product code outside
   `direct` work.
3. **Agent continuity for fix rounds (2026-09-17).** The early design returned
   findings to the same worker and reviewer via SendMessage, retaining context
   for correction deltas. It kept rounds 1–3 and escalated on round 4. That
   escalation rule is superseded: current continuity is subject to per-tier,
   per-block budgets and the documented handoff, including fixes after submission.
4. **Explicit model on every call.** Role files use `model: inherit` so the Agent
   call decides; the brief states the intended effort.
5. **Complete owned blocks with a write set.** One owner per block, disjoint
   write sets, one owner for shared contracts. Budgets: parallel limit, `maxTurns`
   per role, fix-round limit.
6. **Diff review on finished boundaries only.** Block review for substantial
   blocks, refactors, security/money/performance paths; stage review before
   closing; never a reviewer per edit.
7. **State in files.** Plans, briefs, decisions, and summaries live in files or
   git; context does not survive compaction.
8. **Prove it end to end.** Green tests are necessary, not sufficient; failed,
   blocked, and not-run are not PASS.
9. **Cost honesty.** The reported experiment illustrates orchestration overhead
   for its particular task and configurations. It does not establish a general
   multiplier. The kit does not promise savings and asks for actual `/cost` or
   `/usage` evidence instead.
10. **Only winning audit lenses play again (2026-10-11).** Running every lens
    every round re-audited clean areas: in live use a lens that had already
    found nothing real kept being re-run on fixes made for another lens. Round
    1 runs every lens; after that a lens continues only while it finds
    something real, and the reviewer covers the whole diff afterwards.
11. **Hybrid runs Codex through a wrapper that always exits (2026-10-11).** In
    live use a cooperator started Codex in the background and waited hours for
    the completion notification while Codex waited for input. `codex exec`
    (codex-cli 0.162.0, checked 2026-10-11) reads stdin until end of input when
    stdin is piped, and the user's config can enable MCP tools that ask for
    approval. The wrapper feeds stdin from a file, sets
    `approval_policy="never"`, a read-only sandbox, and `--ignore-user-config`,
    and ends silent, input-requesting, or overlong runs, so the background job
    always reports back. `codex exec resume` has no `-s` or `-C` flag: the
    sandbox is set through `-c sandbox_mode=...`, and the run starts in the
    project root because resume filters sessions by working directory.
12. **Partial audit coverage (2026-10-12).** A project report described a
    120-file block receiving 46 audit cycles: each
    Haiku auditor stopped at its turn limit after a part of the block and
    reported as if it had covered the whole; the next one started from zero,
    reread everything, found "new" places in another part, and the cooperator
    sent each part's findings to the worker as a new round. Minor wording
    without a rule was accepted as findings. This motivated packets with
    `STATUS: complete | partial`, NOT_REACHED, an explicit tool-call budget,
    and continuation on unread files. Native turn limits are a separate counter.
    Current policy
    continues the same auditor within budget and permits a token-ceiling
    handoff without restarting coverage. A round ends only when every lens is
    complete, and only findings with a quoted rule count (the rest are NOTES).
