import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { renderPolicySections } from '../lib/installer.js';

const read = (p) => fs.readFileSync(new URL(`../payload/${p}`, import.meta.url), 'utf8');
const editions = ['claude', 'codex'];
const skill = (edition) => read(`${edition}/skills/workforce-orchestrate/SKILL.md`);
const delegation = (edition) => read(`${edition}/skills/workforce-orchestrate/references/delegation.md`);
const dispatch = (edition) => read(`${edition}/skills/workforce-orchestrate/references/dispatch.md`);
const worker = (edition) => read(`${edition}/skills/workforce-worker/SKILL.md`);

test('the route is chosen from measured anchors: a task of about 20 turns is done directly', () => {
  for (const e of editions) {
    const text = skill(e);
    assert.doesNotMatch(text, /do not invent numbers/);
    assert.match(text, /a task you\s+finish in about 20 turns/);
    assert.match(text, /\*\*Yourself:\*\*[^]*a task of about\s+20 turns: a small fix, a bug with a clear\s+symptom, a patch review/);
    const profiles = JSON.parse(read(`${e}/profiles.json`));
    assert.match(profiles.workClasses.direct, /a task of about 20 turns/);
    assert.doesNotMatch(profiles.workClasses.build, /of any size/);
  }
});

test('Astra does connected work itself and delegates for parallel, oversized, or requested work', () => {
  const text = skill('codex').replace(/\s+/g, ' ');
  assert.match(text, /Do the work yourself unless delegating wins\. It wins in three cases:.*\*\*Parallel:\*\*.*\*\*Too large for one context:\*\*.*\*\*The user asks for workers\*\*/);
  assert.match(text, /Work you do yourself needs none of the references/);
  assert.match(text, /Add one Sol review at xhigh of your full diff when a miss is expensive/);
  const profiles = JSON.parse(read('codex/profiles.json'));
  assert.match(profiles.workClasses.direct, /a connected change up to about 50 files or 100 turns/);
  assert.match(skill('claude'), /\*\*Worker blocks:\*\* work several times that size/);
});

test('every code change after a review goes back to the same reviewer as a delta', () => {
  for (const e of editions) {
    for (const text of [skill(e), delegation(e)]) {
      assert.doesNotMatch(text, /bears on/);
      assert.doesNotMatch(text, /A small local change\s+with a clear contract and passing checks you may accept/);
    }
    assert.match(skill(e), /Every code change after the review, whoever writes it,\s+goes back to the\s+same reviewer as a delta before you accept/);
    assert.match(delegation(e), /Any code change after the\s+review, by a worker\s+or by you, a fix for a failed check included, goes to\s+the same reviewer as\s+a delta before you accept/);
    const profiles = JSON.parse(read(`${e}/profiles.json`));
    assert.doesNotMatch(JSON.stringify(profiles), /bears on/);
    assert.match(profiles.review.smallLocal, /^On a direct route/);
  }
});

test('a haiku block is not split only to stay under the 100k tier', () => {
  for (const text of [skill('claude'), delegation('claude'), read('claude/profiles.json')]) assert.doesNotMatch(text, /about 25 requests/);
  assert.match(delegation('claude'), /so blocks are not split only to stay under it/);
});

// One rule seen from three sides: the cooperator owns the project-wide checks, the packet says which
// checks are the worker's, and the worker runs those and no others.
test('project-wide checks run once per iteration, by the cooperator, and a failure goes to its owner', () => {
  for (const e of editions) {
    const text = skill(e);
    assert.match(text, /The project-wide checks \(the test suite, the build, lint and types over the\s+project, the CI script\) are yours\. They run once per iteration/);
    assert.match(text, /Workers do not each run them/);
    assert.match(text, /A failed\s+check goes to the worker whose WRITE_SET holds the failing file/);
    assert.match(text, /a failure that no block explains is yours to trace/);
    assert.match(text, /you run the project's\s+checks once on the whole tree \(Checks\)/);
    assert.match(delegation(e), /5\. \*\*Check and accept the block\.\*\* When the blocks of an iteration are\s+submitted, run the project-wide checks once on the whole tree/);
    assert.match(dispatch(e), /^CHECKS: the commands this worker runs itself, .*otherwise the cooperator runs those once for all blocks\)$/m);
    assert.match(worker(e), /Run the CHECKS your packet gives you, and only those/);
    assert.match(worker(e), /The project's whole test suite, build, and CI are not yours\s+unless the packet assigns them/);
    assert.doesNotMatch(worker(e), /^Run CHECKS and report each exit code/m);
    assert.match(JSON.parse(read(`${e}/profiles.json`)).review.checks, /run once per iteration/);
  }
});

// The reviewer stays GPT-6.2 Sol; what changed is that its effort is a choice with stated grounds.
test('the cooperator chooses the reviewer\'s effort, high or xhigh, for each review', () => {
  for (const e of editions) {
    const text = skill(e);
    assert.match(text, /Choose the effort of\s+each review\./);
    assert.match(text, /`high` is the working level/);
    assert.match(text, /`xhigh`\s+is for a review\s+where a miss is\s+expensive or the tracing is long/);
    assert.match(text, /the worker's SITES names them/);
    for (const t of [text, delegation(e), dispatch(e), read(`${e}/global-instructions.md`)]) {
      assert.doesNotMatch(t, /independent review by\s+GPT-6\.2 Sol at xhigh|reviewer of their results on (Codex )?GPT-6\.2 Sol at\s+xhigh|Sol at xhigh\s+reviews|stage review \(Sol at xhigh\)/i);
    }
    const profiles = JSON.parse(read(`${e}/profiles.json`));
    const byDefault = profiles.profiles[profiles.selectionRules.default];
    for (const reviewer of [byDefault.blockReviewer, byDefault.stageReviewer]) {
      assert.deepEqual([reviewer.model, reviewer.effort, reviewer.effortUp], ['gpt-6.2-sol', 'high', 'xhigh']);
    }
    assert.match(profiles.review.effort, /The cooperator chooses the reviewer's effort for each review/);
  }
  assert.match(read('codex/skills/workforce-orchestrate/references/tools.md'), /The reviewer's `reasoning_effort` is `high` or `xhigh`, chosen for each review/);
  assert.match(read('claude/skills/workforce-orchestrate/references/tools.md'), /`review` →\s+`gpt-6\.2-sol` at `high`; add `--effort xhigh` for a review that needs it/);
});

test('two Codex launch layers set the cooperator, and difficulty picks the worker', () => {
  assert.deepEqual(fs.readdirSync(new URL('../payload/codex/config/', import.meta.url)).sort(), ['workforce-hybrid.config.toml', 'workforce-standard.config.toml']);
  for (const layer of ['standard', 'hybrid']) {
    const text = read(`codex/config/workforce-${layer}.config.toml`);
    assert.match(text, /^model = "gpt-6\.3-astra"\nmodel_reasoning_effort = "medium"$/m);
    assert.match(text, /Whether to delegate follows the skill; doing a step yourself is part of the profile\./);
    assert.match(text, /difficulty of the block/);
  }
});

test('one definition of difficulty picks the worker and the review effort in both editions', () => {
  const codex = JSON.parse(read('codex/profiles.json'));
  const claude = JSON.parse(read('claude/profiles.json'));
  assert.equal(codex.difficulty, claude.difficulty);
  assert.match(codex.difficulty, /^Work is hard when .*Size alone does not make it hard\. Everything else is ordinary\.$/);
  const flat = (text) => text.replace(/\s+/g, ' ');
  for (const e of editions) for (const text of [skill(e), dispatch(e)]) assert.ok(flat(text).includes(codex.difficulty), e);
  assert.deepEqual([codex.policyVersion, claude.policyVersion], ['1.20.0', '1.15.0']);
  assert.deepEqual(Object.keys(codex.profiles), ['standard', 'hybrid']);
  assert.deepEqual(Object.keys(claude.profiles), ['standard']);
  assert.deepEqual([codex.selectionRules.default, claude.selectionRules.default], ['standard', 'standard']);
  assert.deepEqual(codex.profiles.standard.worker.ordinary, { model: 'gpt-6.2-sol', effort: 'high' });
  assert.deepEqual(codex.profiles.standard.worker.hard, { model: 'gpt-6.3-astra', effort: 'low', effortUp: 'medium' });
  for (const worker of [codex.profiles.hybrid.worker, claude.profiles.standard.worker]) {
    assert.deepEqual(worker.ordinary, { model: 'sonnet', effort: 'medium' });
    assert.deepEqual(worker.hard, { model: 'sonnet', effort: 'high' });
    assert.deepEqual(worker.hardest, { model: 'opus', effort: 'medium', effortUp: 'high' });
  }
  assert.equal(claude.profiles.standard.worker.mechanical.model, 'haiku');
  // Astra is the cooperator and the hard-block worker only; Luna is in no route.
  for (const profile of Object.values(codex.profiles)) for (const [role, value] of Object.entries(profile)) {
    if (!['orchestrator', 'design', 'worker', 'workerLadder'].includes(role)) assert.doesNotMatch(JSON.stringify(value), /astra/, role);
  }
  for (const text of [codex, claude].map((p) => JSON.stringify(p))) assert.doesNotMatch(text, /luna/i);
  // The user's choice of Hybrid permits the claude CLI; a ban on the project's services does not undo it.
  assert.match(flat(read('codex/skills/workforce-orchestrate/references/hybrid.md')), /The user's choice of Hybrid is the permission to run the `claude` CLI/);
  assert.match(skill('codex'), /previously working normal input at the\s+changed boundary and the edge case/);
  assert.match(skill('codex'), /A writable directory, file count, or per-slice\s+lint alone does not establish independent acceptance/);
  assert.match(dispatch('codex'), /BASE: immutable revision before the implementation/);
});

test('the installed review switch turns block review on and off', () => {
  const template = skill('codex');
  const on = renderPolicySections(template, { reviewBlock: true, reviewStage: true }, 'Codex SKILL.md');
  const off = renderPolicySections(template, { reviewBlock: false, reviewStage: false }, 'Codex SKILL.md');
  assert.match(on, /A block a worker submitted is accepted after an independent review/);
  assert.match(off, /Block review is off in this install/);
  assert.doesNotMatch(off, /accepted after an independent review/);
});
