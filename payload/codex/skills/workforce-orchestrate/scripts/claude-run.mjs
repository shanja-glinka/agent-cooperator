#!/usr/bin/env node
// Runs one Claude worker turn (Sonnet or Opus) for the Codex Workforce hybrid profile.
// The process always exits: the prompt is a file on stdin (EOF guaranteed), nobody is asked for
// permission, and a watchdog kills a run that goes silent or runs too long.
// The worker has the rights of the shell that starts it: inside a Codex sandbox it stays in it.
// The last line printed names the result; the worker's packet is in <name>.md.

import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const USAGE = `usage: claude-run.mjs --name NAME --packet FILE --cd ROOT --out DIR --model sonnet|opus --effort medium|high
  [--resume SESSION_ID] [--idle-minutes 20] [--timeout-minutes 90] [--max-budget-usd N]
  [--claude-bin PATH]   (default: $WORKFORCE_CLAUDE_BIN, else claude on PATH)`;

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
// What a parent Claude Code session leaves in the environment would tie the worker to it.
const PARENT_ENV = ['CLAUDECODE', 'CLAUDE_CODE_SESSION_ID', 'CLAUDE_CODE_CHILD_SESSION', 'CLAUDE_CODE_MESSAGING_SOCKET',
  'CLAUDE_CODE_MESSAGING_TOKEN', 'CLAUDE_CODE_SESSION_ATTENDED', 'CLAUDE_PID', 'CLAUDE_EFFORT', 'CLAUDE_CODE_ENTRYPOINT'];
const NO_LOGIN = /not logged in|failed to authenticate|please run \/login|invalid api key|oauth token/i;

function fail(message) {
  console.error(`claude-run: ${message}\n${USAGE}`);
  process.exit(64);
}

function parseArgs(argv) {
  const options = { idleMinutes: 20, timeoutMinutes: 90, claudeBin: process.env.WORKFORCE_CLAUDE_BIN || 'claude' };
  const names = {
    '--name': 'name', '--packet': 'packet', '--cd': 'cd', '--out': 'out', '--model': 'model', '--effort': 'effort',
    '--resume': 'resume', '--claude-bin': 'claudeBin', '--max-budget-usd': 'maxBudgetUsd',
    '--idle-minutes': 'idleMinutes', '--timeout-minutes': 'timeoutMinutes',
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') {
      console.log(USAGE);
      process.exit(0);
    } else if (names[arg] && index + 1 < argv.length) {
      options[names[arg]] = argv[++index];
    } else {
      fail(`unknown or incomplete argument: ${arg}`);
    }
  }
  // The model and effort are the cooperator's choice for each block, so neither has a default.
  for (const key of ['name', 'packet', 'cd', 'out', 'model', 'effort']) {
    if (!options[key]) fail(`missing --${key}`);
  }
  if (!/^[\w.-]+$/.test(options.name)) fail('--name may contain letters, digits, dot, dash, underscore');
  if (!EFFORTS.includes(options.effort)) fail(`--effort must be one of ${EFFORTS.join(', ')}`);
  if (!fs.existsSync(options.packet)) fail(`no packet at ${options.packet}`);
  for (const key of ['idleMinutes', 'timeoutMinutes']) {
    options[key] = Number(options[key]);
    if (!(options[key] > 0)) fail('the time limits must be positive numbers of minutes');
  }
  options.out = path.resolve(options.out);
  options.cd = path.resolve(options.cd);
  return options;
}

function stripFrontmatter(text) {
  return text.startsWith('---\n') ? text.slice(text.indexOf('\n---\n', 4) + 5) : text;
}

function buildPrompt(options) {
  const packet = fs.readFileSync(options.packet, 'utf8');
  if (options.resume) return packet;
  const skillPath = path.resolve(import.meta.dirname, '..', '..', 'workforce-worker', 'SKILL.md');
  const skill = stripFrontmatter(fs.readFileSync(skillPath, 'utf8')).trim();
  return `${skill}\n\nYou run non-interactively: nobody will answer questions. Never wait for input; ` +
    `if something blocks you, report it in your packet and finish. Run every command in the ` +
    `foreground: the run ends with your packet.\n\n---\n\n${packet}`;
}

function claudeArgs(options, sessionId) {
  const args = [
    '-p', '--model', options.model, '--effort', options.effort,
    '--output-format', 'stream-json', '--verbose',
    '--setting-sources', 'project,local', '--strict-mcp-config',
    '--disallowedTools', 'Agent,Workflow',
    '--dangerously-skip-permissions',
  ];
  if (options.maxBudgetUsd) args.push('--max-budget-usd', String(options.maxBudgetUsd));
  return args.concat(options.resume ? ['--resume', options.resume] : ['--session-id', sessionId]);
}

const count = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : null);

// Usage as Claude Code reports it, summed over the models it used. A resumed session keeps counting
// from its first run (checked 2026-12-22), so the latest result holds the whole block's tokens.
function readTokens(result) {
  const models = Object.values(result?.modelUsage ?? {});
  if (!models.length) return { status: 'unknown', scope: 'session', input: null, cacheWrite: null, cacheRead: null, output: null, uncached: null };
  const sum = (key) => models.reduce((total, usage) => total + (count(usage[key]) ?? 0), 0);
  const tokens = { input: sum('inputTokens'), cacheWrite: sum('cacheCreationInputTokens'), cacheRead: sum('cacheReadInputTokens'), output: sum('outputTokens') };
  return { status: 'known', scope: 'session', ...tokens, uncached: tokens.input + tokens.cacheWrite + tokens.output };
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  fs.mkdirSync(options.out, { recursive: true });
  const base = path.join(options.out, options.name);
  const files = { prompt: `${base}.prompt.md`, jsonl: `${base}.jsonl`, lastMessage: `${base}.md`, result: `${base}.result.json` };
  fs.writeFileSync(files.prompt, buildPrompt(options));
  for (const stale of [files.lastMessage, files.result]) fs.rmSync(stale, { force: true });

  const env = { ...process.env };
  for (const key of PARENT_ENV) delete env[key];
  let sessionId = options.resume ?? randomUUID();
  const started = Date.now();
  const stdinFd = fs.openSync(files.prompt, 'r');
  const jsonl = fs.createWriteStream(files.jsonl);
  const [command, prefix] = /\.(mjs|cjs|js)$/.test(options.claudeBin)
    ? [process.execPath, [options.claudeBin]]
    : [options.claudeBin, []];
  const child = spawn(command, [...prefix, ...claudeArgs(options, sessionId)], {
    cwd: options.cd,
    env,
    stdio: [stdinFd, 'pipe', 'pipe'],
    shell: process.platform === 'win32' && command === options.claudeBin,
  });
  fs.closeSync(stdinFd);

  let status = null;
  let lastActivity = Date.now();
  let stderrTail = '';
  let buffered = '';
  let last = null;
  let resolvedModel = null;

  const stop = (reason) => {
    if (status) return;
    status = reason;
    child.kill('SIGTERM');
    setTimeout(() => child.kill('SIGKILL'), 10_000).unref();
  };

  const readEvent = (line) => {
    if (!line.trim()) return;
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      return;
    }
    if (event?.type === 'system' && event.subtype === 'init') {
      sessionId = event.session_id ?? sessionId;
      resolvedModel = event.model ?? resolvedModel;
    }
    // A session that ran background tasks writes one result per turn; the last one is the run's.
    if (event?.type === 'result') last = event;
  };

  child.stdout.on('data', (chunk) => {
    lastActivity = Date.now();
    jsonl.write(chunk);
    buffered += chunk.toString('utf8');
    const lines = buffered.split('\n');
    buffered = lines.pop();
    for (const line of lines) readEvent(line);
  });
  child.stderr.on('data', (chunk) => {
    lastActivity = Date.now();
    stderrTail = (stderrTail + chunk.toString('utf8')).slice(-4000);
  });

  const watchdog = setInterval(() => {
    const now = Date.now();
    if (now - started > options.timeoutMinutes * 60_000) stop('timeout');
    else if (now - lastActivity > options.idleMinutes * 60_000) stop('stalled');
  }, Math.min(5_000, options.idleMinutes * 60_000));

  child.on('error', (error) => {
    stderrTail += `\n${error.message}`;
    status ??= error.code === 'ENOENT' ? 'unavailable' : 'failed';
  });
  child.on('close', (code, signal) => {
    clearInterval(watchdog);
    readEvent(buffered);
    jsonl.end();
    const message = typeof last?.result === 'string' ? last.result : '';
    if (!status) {
      if (code === 0 && last && !last.is_error && message.trim()) status = 'ok';
      else status = NO_LOGIN.test(`${message}\n${stderrTail}`) ? 'unavailable' : 'failed';
    }
    if (message) fs.writeFileSync(files.lastMessage, `${message.trimEnd()}\n`);
    const packetStatus = /STATUS:\s*\**\s*(submitted|handoff|blocked)/i.exec(message)?.[1]?.toLowerCase() ?? null;
    const result = {
      status,
      packetStatus,
      name: options.name,
      role: 'work',
      model: options.model,
      resolvedModel,
      effort: options.effort,
      sessionId,
      exitCode: code,
      signal,
      durationSec: Math.round((Date.now() - started) / 1000),
      turns: count(last?.num_turns),
      tokens: readTokens(last),
      lastMessage: message ? files.lastMessage : null,
      jsonl: files.jsonl,
      stderrTail: stderrTail.trim().slice(-1500),
    };
    fs.writeFileSync(files.result, `${JSON.stringify(result, null, 2)}\n`);
    console.log(`claude-run ${options.name}: ${status} packet=${packetStatus ?? 'none'} session=${sessionId} result=${files.result}`);
    process.exitCode = status === 'ok' ? 0 : 2;
  });
}

main();
