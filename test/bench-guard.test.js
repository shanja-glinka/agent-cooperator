import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const GUARD = path.resolve(import.meta.dirname, '..', 'evaluation', 'bench', 'guard.mjs');
const skip = process.platform !== 'darwin'; // the bench runs on macOS only
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
// Child processes of the test itself stay zombies until reaped, so the cell runs under a shell of its own.
const until = async (check, ms = 15000) => { for (const end = Date.now() + ms; Date.now() < end;) { if (check()) return true; await new Promise((r) => { setTimeout(r, 50); }); } return check(); };

function cell(t, code, env = {}, owner = process.pid) {
  const log = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-guard-'));
  const id = path.basename(log);
  const child = spawn(process.execPath, ['-e', code], { cwd: log, stdio: 'ignore', env: { ...process.env, BENCH_CELL: id } });
  t.after(() => { child.kill('SIGKILL'); fs.rmSync(log, { recursive: true, force: true }); });
  const vars = { ...process.env, BENCH_FREE_MIN_PCT: '0', ...env };
  spawnSync(process.execPath, [GUARD, 'start', '--pid', child.pid, '--owner', owner, '--cell', id, '--log', log, '--poll-ms', '100'], { env: vars });
  const read = (name) => fs.readFileSync(path.join(log, name), 'utf8');
  return { log, child, read, result: async () => { assert.ok(await until(() => fs.existsSync(path.join(log, 'memory.json')))); return JSON.parse(read('memory.json')); } };
}
const SPAWN = `const c = require('child_process').spawn(process.execPath, ['-e', CHILD], { detached: true, stdio: 'ignore' }); c.unref(); require('fs').writeFileSync('child.pid', String(c.pid));`;

test('the bench guard stops a cell over its memory limit, its children included', { skip }, async (t) => {
  const run = cell(t, `const CHILD = "globalThis.b = Buffer.alloc(300e6, 1); setInterval(() => {}, 1000)"; ${SPAWN} setInterval(() => {}, 1000)`, { BENCH_CELL_MEM_GB: '0.25' });
  const memory = await run.result();
  assert.match(memory.stopped, /^memory: the cell used/);
  assert.match(run.read('killed.txt'), /^memory:/);
  assert.equal(memory.stillAlive, 0);
  assert.equal(alive(Number(run.read('child.pid'))), false);
});

test('the bench guard ends what a finished cell left running and does not call it stopped', { skip }, async (t) => {
  const run = cell(t, `const CHILD = "setInterval(() => {}, 1000)"; ${SPAWN} setTimeout(() => {}, 1500)`);
  const memory = await run.result();
  assert.equal(memory.stopped, null);
  assert.equal(memory.leftAfterEnd.length, 1);
  assert.equal(alive(Number(run.read('child.pid'))), false);
  assert.ok(memory.peakGb > 0);
  assert.equal(fs.existsSync(path.join(run.log, 'killed.txt')), false);
});

test('the bench guard stops the cell when the bench is gone', { skip }, async (t) => {
  const gone = spawnSync(process.execPath, ['-e', '']).pid;
  const run = cell(t, 'setInterval(() => {}, 1000)', {}, gone);
  assert.match((await run.result()).stopped, /^owner:/);
});

test('the bench guard starts no cell without free memory', { skip }, () => {
  const out = spawnSync(process.execPath, [GUARD, 'room', '--minutes', '0'], { encoding: 'utf8', env: { ...process.env, BENCH_CELL_MEM_GB: '100000' } });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /a cell needs/);
});
