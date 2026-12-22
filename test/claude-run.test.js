import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const RUNNER = path.resolve(import.meta.dirname, '..', 'payload', 'codex', 'skills', 'workforce-orchestrate', 'scripts', 'claude-run.mjs');

// A stand-in for the claude CLI. FAKE_MODE selects its behavior; it records its argv, stdin, and
// the variables a parent Claude Code session would have left.
const FAKE_CLAUDE = `
import fs from 'node:fs';
const args = process.argv.slice(2);
const mode = process.env.FAKE_MODE;
const stdin = fs.readFileSync(0, 'utf8');
fs.writeFileSync(process.env.FAKE_RECORD, JSON.stringify({ args, stdin, cwd: process.cwd(), nested: process.env.CLAUDECODE ?? null }));
const emit = (event) => fs.writeSync(1, JSON.stringify(event) + '\\n');
emit({ type: 'system', subtype: 'init', session_id: 'session-123', model: 'claude-sonnet-5-6' });
const modelUsage = { 'claude-sonnet-5-6': { inputTokens: 8, cacheCreationInputTokens: 8000, cacheReadInputTokens: 55000, outputTokens: 800 } };
if (mode === 'login') {
  emit({ type: 'result', is_error: true, result: 'Not logged in · Please run /login', modelUsage: {} });
  process.exit(1);
}
if (mode === 'ok' || mode === 'handoff') {
  emit({ type: 'result', is_error: false, result: 'interim', modelUsage: {} });
  emit({ type: 'result', is_error: false, num_turns: 4, result: mode === 'ok' ? 'STATUS: submitted\\nRESULT: done' : '**STATUS:** handoff', modelUsage });
  process.exit(0);
}
setInterval(() => {}, 1000);
`;

async function runFake(t, mode, extra = []) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'claude-run-test-'));
  t.after(() => fs.rm(temp, { recursive: true, force: true }));
  const fake = path.join(temp, 'fake-claude.mjs');
  const packet = path.join(temp, 'packet.md');
  const record = path.join(temp, 'record.json');
  const out = path.join(temp, 'out');
  await fs.writeFile(fake, FAKE_CLAUDE);
  await fs.writeFile(packet, 'GOAL: token-42\n');
  const result = spawnSync(process.execPath, [
    RUNNER, '--name', 'blk1-r1', '--packet', packet, '--cd', temp, '--out', out,
    '--model', 'sonnet', '--effort', 'medium', '--idle-minutes', '0.01', ...extra,
  ], { env: { ...process.env, WORKFORCE_CLAUDE_BIN: fake, CLAUDECODE: '1', FAKE_MODE: mode, FAKE_RECORD: record }, encoding: 'utf8', timeout: 30_000 });
  const summary = JSON.parse(await fs.readFile(path.join(out, 'blk1-r1.result.json'), 'utf8'));
  const recorded = JSON.parse(await fs.readFile(record, 'utf8'));
  return { result, summary, recorded, temp, out };
}

const valueOf = (args, name) => args[args.indexOf(name) + 1];

test('claude-run feeds the worker skill and the packet on stdin with the chosen model and effort', async (t) => {
  const { result, summary, recorded, temp, out } = await runFake(t, 'ok');
  assert.equal(result.status, 0, result.stderr);
  assert.match(recorded.stdin, /# Complete the owned block/);
  assert.match(recorded.stdin, /token-42/);
  assert.equal(valueOf(recorded.args, '--model'), 'sonnet');
  assert.equal(valueOf(recorded.args, '--effort'), 'medium');
  assert.equal(valueOf(recorded.args, '--setting-sources'), 'project,local');
  assert.equal(valueOf(recorded.args, '--disallowedTools'), 'Agent,Workflow');
  assert.ok(recorded.args.includes('--strict-mcp-config'));
  assert.equal(recorded.nested, null);
  assert.equal(await fs.realpath(recorded.cwd), await fs.realpath(temp));
  assert.deepEqual([summary.status, summary.packetStatus, summary.sessionId, summary.resolvedModel, summary.turns], ['ok', 'submitted', 'session-123', 'claude-sonnet-5-6', 4]);
  assert.deepEqual(summary.tokens, { status: 'known', scope: 'session', input: 8, cacheWrite: 8000, cacheRead: 55000, output: 800, uncached: 8808 });
  assert.match(await fs.readFile(path.join(out, 'blk1-r1.md'), 'utf8'), /^STATUS: submitted/);
  assert.match(result.stdout, /claude-run blk1-r1: ok packet=submitted session=session-123/);
});

test('claude-run resumes a session with the packet only', async (t) => {
  const { recorded } = await runFake(t, 'ok', ['--resume', 'session-123']);
  assert.equal(valueOf(recorded.args, '--resume'), 'session-123');
  assert.ok(!recorded.args.includes('--session-id'));
  assert.equal(recorded.stdin, 'GOAL: token-42\n');
});

test('claude-run reports a handoff, a missing login, and a silent run apart', async (t) => {
  const handoff = await runFake(t, 'handoff');
  assert.deepEqual([handoff.summary.status, handoff.summary.packetStatus], ['ok', 'handoff']);
  const login = await runFake(t, 'login');
  assert.equal(login.result.status, 2);
  assert.equal(login.summary.status, 'unavailable');
  assert.equal(login.summary.tokens.status, 'unknown');
  const silent = await runFake(t, 'silent');
  assert.equal(silent.result.status, 2);
  assert.equal(silent.summary.status, 'stalled');
});

test('claude-run has no default model or effort: the cooperator chooses them for each block', () => {
  const args = ['--name', 'x', '--packet', RUNNER, '--cd', '.', '--out', '.'];
  for (const [extra, missing] of [[[], /missing --model/], [['--model', 'opus'], /missing --effort/], [['--model', 'opus', '--effort', 'huge'], /--effort must be one of/]]) {
    const result = spawnSync(process.execPath, [RUNNER, ...args, ...extra], { encoding: 'utf8' });
    assert.equal(result.status, 64);
    assert.match(result.stderr, missing);
  }
});
