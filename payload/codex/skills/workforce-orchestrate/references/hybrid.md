# Hybrid routing (Codex cooperator, Claude workers)

Load this reference when the user chose Hybrid: `codex -p workforce-hybrid`, or
a request for Claude, Sonnet, or Opus workers. You (GPT-6.3 Astra) decide,
brief, integrate, and accept; Claude workers write the delegated code; GPT-6.2
Sol reviews it. When to delegate still follows SKILL.md: a connected change
up to about 50 files is yours; large parallel deliverables, work larger than one context,
and what the user asks Claude to write go to workers.

The user's choice of Hybrid is the permission to run the `claude` CLI on this
checkout. A task that forbids external services means the project's own
(deploys, databases, third-party APIs), not the workers the user chose; do not
replace Claude with Sol for that reason. Only a prohibition that names Claude,
or sending code to it, does that.

## Model and effort per block

| Block (difficulty as in [dispatch](dispatch.md)) | Worker |
| --- | --- |
| Ordinary | `sonnet` medium |
| Hard | `sonnet` high |
| Hard, and the reasoning itself is the hard part, or `sonnet` at high did not finish | `opus` medium; high when a miss is expensive and no test would show it |

Choose for each block before you start it. `xhigh` and `max` only when the user
asks. Measured on one TypeScript project (a 178-warning cleanup over four
directories under one behavior contract, two runs each): every run kept the
contract; against Sonnet medium the task cost on average 6% more on Sonnet
high, 49% more on Opus medium, and 62% more on Opus high, and none of them was
faster on average. So size is no reason for Opus; name the hard question when
you choose it.

Ladder: Sonnet → Opus at high → you re-plan or ask the user.

## Start a worker

Write the work packet (dispatch) to a file outside the checkout, then run the
wrapper from the shell. Never call `claude` directly, and never through
`spawn_agent`: native agents cannot run Claude.

```sh
node {{CODEX_HOME}}/skills/workforce-orchestrate/scripts/claude-run.mjs \
  --name blk1-r1 --packet "$OUT/blk1.md" --cd "$ROOT" --out "$OUT" \
  --model sonnet --effort medium
```

It gives the worker its skill and your packet, and always ends: a watchdog stops
a run that is silent for 20 minutes or lasts 90. The worker has the rights of
your shell: write into the packet what the task forbids outside the checkout
(network, databases, push), and that a test harness of its own blocks sockets
before it loads project code that can open a connection. It exits 0 only when the run is a result, and writes
`<name>.md` (the worker's packet) and `<name>.result.json` (`status`,
`packetStatus`, `sessionId`, `tokens`).

## Wait without waking

Start every ready block and wait for all of them in one `exec` call, so that you
wake when they are done and not every minute:

```js
// @exec: {"yield_time_ms": 1800000}
const run = async (cmd) => {
  let r = await tools.exec_command({ cmd, yield_time_ms: 30000 });
  let out = r.output;
  while (r.session_id) { r = await tools.write_stdin({ session_id: r.session_id, chars: "", yield_time_ms: 300000 }); out += r.output; }
  return out.slice(-600);
};
text((await Promise.all([run(CMD1), run(CMD2)])).join("\n"));
```

If the call yields before they end, continue it with `wait` and the longest time
it accepts. Without this tool, run the wrapper in the shell and use the longest
wait the shell tool has. Do not look at the workers' files meanwhile.

## Read, continue, escalate

- `status: ok`: read `<name>.md`. `packetStatus` says `submitted`, `handoff`,
  or `blocked`; go on as in [delegation](delegation.md).
- Fixes, failed checks, and real findings go to the same worker, in its
  context: a packet with only the new bundle, a new `--name` (`blk1-r2`), and
  `--resume <sessionId>`. The resumed run may take another effort; another
  model is a fresh run with the original packet, the current snapshot, your
  APPROACH, and the HANDOFF.
- `tokens.uncached` counts the whole session, resumed runs included: compare the
  latest result with the ceiling and do not add the runs up.
- `timeout` or `stalled`: resume it once and ask only for its HANDOFF.
- `unavailable` (no CLI, or not signed in), or two failures whose cause you
  cannot fix: run the block on the Standard worker for its difficulty through
  `spawn_agent`, and say so once. Do not change the user's Claude login.

{{#reviewBlock}}
Every submitted Claude block gets the independent Sol review of delegation,
step 5.
{{/reviewBlock}}
{{^reviewBlock}}
Block review is off in this install: accept a Claude block on the checks and
your own reading of its diff.
{{/reviewBlock}}
In the report, name the model and effort each block ran on, from its
`result.json`.
