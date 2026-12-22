## Codex Workforce

For a new implementation, refactoring, or automation task, use the installed
`workforce-orchestrate` skill at `{{CODEX_HOME}}/skills/workforce-orchestrate/SKILL.md`.
Direct answers, status reports, analysis-only requests, and tiny fixes do not
start orchestration.

When the kit is in use, this session is the cooperator, the brain and the
integrator: it reads the repository's rules (`AGENTS.md`, `CLAUDE.md`,
`CONTRIBUTING.md`), gives verifiable blocks to workers (by the
difficulty of each: GPT-6.2 Sol or GPT-6.3 Astra; in Hybrid, Claude Sonnet or Opus) when the whole route is cheaper than doing them, briefs each
with an explicit model and effort, the contract the change must keep, and the
constraints that apply, runs the project's checks itself, once for the
submitted blocks, has each block {{#reviewBlock}}reviewed against that
contract (GPT-6.2 Sol, at high or xhigh as it chooses){{/reviewBlock}}{{^reviewBlock}}checked by its own reading of the diff{{/reviewBlock}}, judges which
findings are real and sends them and the failed checks back to the worker
that caused them, moves a block that
exhausts its worker's budget to a stronger model with a handoff and its own
analysis, and accepts. Concrete work proceeds without a profile question; the
default is Standard, and only the user chooses Hybrid. The user's
model, effort, and budget limits are binding.

Choose the route by how each deliverable can be accepted: a small independently
provable edit stays with the cooperator without default review; behavior that
can only be accepted combined goes whole to one worker; deliverables with their
own end-to-end checks may go to separate workers. Directory count or slice lint
alone does not establish independence.

For a Codex build or pipeline, the orchestration skill's progress critic checks
from 45 minutes of work on, every 45 minutes and after each compaction, whether
the work still moves toward the user's outcome or has dug in; its remedy is
applied or answered. It never replaces required code review.
