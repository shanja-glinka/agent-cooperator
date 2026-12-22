#!/usr/bin/env node
// Memory and time guard of a bench cell. Nothing else limits what an agent and its subagents start
// (eslint, tsc, jest with a worker per core), and the host also runs its owner's own work.
//
// usage: guard.mjs room  [--minutes 30]                 wait until a cell fits into free memory
//        guard.mjs start --pid P --owner O --log DIR [--cell ID] [--minutes 180] [--poll-ms 3000]
//        guard.mjs done  --log DIR                      wait for the watcher's last word
// env:   BENCH_CELL_MEM_GB=6    memory of all processes of one cell together
//        BENCH_FREE_MIN_PCT=15  the cell stops when the host has less than this left
//
// `start` leaves a detached watcher, so killing the bench does not kill it: when the owner (cell.sh)
// is gone, it stops the cell's processes. It counts the descendants of P, every process that carries
// BENCH_CELL=ID, and those it saw earlier whose parent has ended. It writes <log>/memory.json, and
// <log>/killed.txt when it stopped the cell.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [mode, ...rest] = process.argv.slice(2);
const opt = {};
for (let i = 0; i < rest.length; i += 2) opt[rest[i].replace(/^--/, '')] = rest[i + 1];
const GB = 1024 ** 3;
const limit = Number(process.env.BENCH_CELL_MEM_GB || 6) * GB;
const floor = Number(process.env.BENCH_FREE_MIN_PCT || 15);
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, LC_ALL: 'C' }, stdio: ['ignore', 'pipe', 'ignore'] });
// Percent of the host's memory macOS still counts as available.
const freePct = () => (process.platform === 'darwin' ? Number(run('sysctl', ['-n', 'kern.memorystatus_level'])) : (os.freemem() / os.totalmem()) * 100);
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
const gb = (bytes) => Math.round((bytes / GB) * 100) / 100;

function table() {
  const rows = new Map();
  for (const line of run('ps', ['-axo', 'pid=,ppid=,rss=,lstart=,comm=']).split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\w{3} \w{3} [ \d]\d \d\d:\d\d:\d\d \d{4})\s+(.*)$/.exec(line);
    if (m) rows.set(Number(m[1]), { pid: Number(m[1]), ppid: Number(m[2]), rss: Number(m[3]) * 1024, born: m[4], comm: path.basename(m[5].trim()) });
  }
  return rows;
}
function tagged(id) {
  if (!id) return [];
  const mark = ` BENCH_CELL=${id} `;
  return run('ps', ['-Eww', '-axo', 'pid=,command=']).split('\n').filter((l) => `${l} `.includes(mark)).map((l) => Number(l.trim().split(/\s+/)[0]));
}
// The cell's processes now. `seen` keeps pid -> start time, so a reused pid is not taken for ours.
function cellProcesses(seen) {
  const rows = table();
  const mine = new Set();
  const add = (pid) => { const r = rows.get(pid); if (r && pid !== process.pid && !mine.has(pid)) { mine.add(pid); seen.set(pid, r.born); } };
  add(Number(opt.pid));
  tagged(opt.cell).forEach(add);
  for (const [pid, born] of [...seen]) if (rows.get(pid)?.born === born) add(pid);
  for (let grew = true; grew;) { grew = false; for (const r of rows.values()) if (mine.has(r.ppid) && !mine.has(r.pid)) { add(r.pid); grew = mine.has(r.pid) || grew; } }
  return [...mine].map((pid) => rows.get(pid));
}
async function stop(seen) {
  const signal = (list, s) => { for (const r of list) try { process.kill(r.pid, s); } catch { /* already gone */ } };
  signal(cellProcesses(seen), 'SIGTERM');
  for (let i = 0; i < 10 && cellProcesses(seen).length; i += 1) await sleep(500);
  for (let i = 0; i < 6; i += 1) { const left = cellProcesses(seen); if (!left.length) break; signal(left, 'SIGKILL'); await sleep(300); }
}

if (mode === 'room') {
  const need = floor + (limit / os.totalmem()) * 100;
  const until = Date.now() + Number(opt.minutes ?? 30) * 60000;
  for (let told = false; freePct() < need; told = true) {
    if (Date.now() > until) { console.error(`guard: ${Math.round(freePct())}% of memory is free, a cell needs ${Math.ceil(need)}%`); process.exit(1); }
    if (!told) console.error(`guard: waiting for memory: ${Math.round(freePct())}% free, a cell needs ${Math.ceil(need)}%`);
    await sleep(Math.min(10000, Math.max(0, until - Date.now()) + 1));
  }
} else if (mode === 'start') {
  const child = spawn(process.execPath, [import.meta.filename, 'watch', ...rest], { detached: true, stdio: 'ignore' });
  fs.writeFileSync(path.join(opt.log, 'guard.pid'), String(child.pid));
  child.unref();
} else if (mode === 'watch') {
  const seen = new Map();
  const started = Date.now();
  let peak = { bytes: 0 }; let lowest = 100; let low = 0; let why = null;
  while (alive(Number(opt.pid))) {
    const list = cellProcesses(seen);
    const bytes = list.reduce((sum, r) => sum + r.rss, 0);
    const free = freePct();
    lowest = Math.min(lowest, free);
    if (bytes > peak.bytes) peak = { bytes, at: new Date().toISOString(), processes: list.length, top: list.sort((a, b) => b.rss - a.rss).slice(0, 5).map((r) => `${r.comm} ${gb(r.rss)} GB`) };
    low = free < floor ? low + 1 : 0;
    if (bytes > limit) why = `memory: the cell used ${gb(bytes)} GB, its limit is ${gb(limit)} GB`;
    else if (low >= 2) why = `memory: the host has ${Math.round(free)}% left, the floor is ${floor}%`;
    else if (Date.now() - started > Number(opt.minutes ?? 180) * 60000) why = `time: over ${opt.minutes ?? 180} minutes`;
    else if (!alive(Number(opt.owner))) why = 'owner: the bench was stopped';
    if (why) { fs.writeFileSync(path.join(opt.log, 'killed.txt'), `${why}\n`); break; }
    await sleep(Number(opt['poll-ms'] ?? 3000));
  }
  const left = why ? [] : cellProcesses(seen).map((r) => `${r.pid} ${r.comm} ${gb(r.rss)} GB`);
  await stop(seen);
  fs.writeFileSync(path.join(opt.log, 'memory.json'), `${JSON.stringify({ limitGb: gb(limit), peakGb: gb(peak.bytes), peakAt: peak.at, processes: peak.processes, top: peak.top, lowestFreePct: Math.round(lowest), stopped: why, leftAfterEnd: left, stillAlive: cellProcesses(seen).length }, null, 1)}\n`);
} else if (mode === 'done') {
  const file = path.join(opt.log, 'memory.json');
  for (let i = 0; i < 120 && !fs.existsSync(file); i += 1) await sleep(250);
  if (!fs.existsSync(file)) { console.error('guard: the watcher gave no result'); process.exit(1); }
} else { console.error('usage: guard.mjs room|start|done'); process.exit(64); }
