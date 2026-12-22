# Hybrid routing (Codex cooperator, Claude workers)

Load this reference when the profile is Hybrid: `codex -p workforce-hybrid`, or
the user asks for Claude, Sonnet, or Opus workers. You (GPT-6.3 Astra) decide,
brief, integrate, and accept; Claude workers write the code; GPT-6.2 Sol
reviews it; probes, audit lenses, and the progress critic stay as in Economy.
Whether to delegate at all still follows SKILL.md: a small provable edit and a
task of about 20 turns are yours.

## Model and effort per block

| Block | Worker |
| --- | --- |
| The working level: a bounded block with a clear contract and its own check, a mechanical change over many files, a connected deliverable whose contract is clear | `sonnet` medium |
| Tracing or local design, interacting constraints, a contract the worker must first work out from the code | `sonnet` high |
| A block `sonnet` at high did not finish, or an open design question inside one write set | `opus` medium |
| Hard reasoning where a miss is expensive: concurrency, a money, auth, or migration path with no test that would show the mistake | `opus` high |

Choose for each block before you start it; blocks of one job may differ. Do not
use `xhigh` or `max` unless the user asks. A user's own choice of model or
effort is binding. Measured on one TypeScript project (a 178-warning cleanup
over four directories under one behavior contract, two runs each): every run
kept the contract; against Sonnet medium the task cost on average 6% more on
Sonnet high, 49% more on Opus medium, and 62% more on Opus high, and none of
them was faster on average. So size is
no reason for Opus; name the hard question when you choose it.

Ladder: Sonnet → Opus at high → you re-plan or ask the user. Three attempts and
500k tokens per tier, counted as in [dispatch](dispatch.md).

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
  cannot fix: run the block on a GPT-6.2 Sol worker at high through
  `spawn_agent`, and say so once. Do not change the user's Claude login.

{{#reviewBlock}}
Every submitted Claude block gets the independent Sol review of delegation,
step 5; a connected deliverable gets it at xhigh over the full diff.
{{/reviewBlock}}
{{^reviewBlock}}
Block review is off in this install: accept a Claude block on the checks and
your own reading of its diff. A connected deliverable still gets its fresh Sol
xhigh review unless the user prohibits it.
{{/reviewBlock}}
In the report, name the model and effort each block ran on, from its
`result.json`.
