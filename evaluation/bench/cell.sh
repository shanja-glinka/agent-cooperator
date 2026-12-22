#!/bin/zsh
# One benchmark cell: isolated repository and kit, one agent run, the suite's quality check.
# usage: cell.sh <out> <suite> <task> <variant-name> <model> <repeat>
set -uo pipefail
BENCH=${0:A:h}
[[ -n ${DRY:-} ]] || node $BENCH/guard.mjs room || exit 255
OUT=$1; SUITE=$2; TASK=$3; VARIANT=$4; MODEL=$5; REPEAT=$6
source $SUITE/suite.env
ID=$TASK-$VARIANT-$MODEL-r$REPEAT
# Results stay with the run; checkouts and homes live outside $HOME, because Claude Code
# reads CLAUDE.md and AGENTS.md from every parent directory of the checkout.
CELL=$OUT/cells/$ID; LOG=$CELL/logs
WORK=${BENCH_TMP:-/private/tmp/agent-cooperator-bench}/${OUT:t}/$ID; WT=$WORK/repo; HOMES=$WORK/homes
BRANCH=bench/${OUT:t}/$ID
mkdir -p $LOG $HOMES $OUT/running
echo "$TASK $VARIANT $MODEL $REPEAT" > $CELL/cell.txt

# A fresh repository with only the task's base commit and its history: no other branches,
# no remote, no results of other cells. BASE_<task> in the suite overrides BASE.
TASK_BASE=BASE_$TASK
BASE=$(git -C $REPO rev-parse "${(P)TASK_BASE:-$BASE}^{commit}")
git init -q $WT
git -C $WT fetch -q --no-tags $REPO $BASE
git -C $WT checkout -q -b $BRANCH $BASE
rm -f $WT/.git/FETCH_HEAD
# The kit is installed into each Claude checkout's .claude/; keep it out of the agents' git status.
echo '/.claude/' >> $WT/.git/info/exclude
# A checkout whose setup failed is not run: its agent would start in another environment.
(cd $WT && zsh $SUITE/setup.sh $REPO) > $LOG/setup.log 2>&1 || { echo "cell $ID: setup failed, see $LOG/setup.log"; exit 1; }

KIT=$OUT/kits/$VARIANT
# The variant's install-policy switches (bench.sh wrote them from +key=value).
SETS=(); [[ -s $OUT/sets/$VARIANT.txt ]] && for kv in $(<$OUT/sets/$VARIANT.txt); do SETS+=(--set $kv); done
# Signed-in Claude config dir and Codex auth file; the suite may set both.
CLAUDE_DIR=${BENCH_CLAUDE_CONFIG_DIR:-${CLAUDE_CONFIG_DIR:-$HOME/.claude}}
CLAUDE_CONFIG_ENV=()
if [[ -n ${BENCH_CLAUDE_CONFIG_DIR:-} || -n ${CLAUDE_CONFIG_DIR:-} ]]; then
  CLAUDE_CONFIG_ENV=("CLAUDE_CONFIG_DIR=$CLAUDE_DIR")
fi
CODEX_AUTH=${BENCH_CODEX_AUTH:-${CODEX_HOME:-$HOME/.codex}/auth.json}
# The cell's own /tmp: every zsh its agents start reads tmpjail/zshenv first (ZDOTDIR), which
# moves /tmp paths of a command into $CTMP; Claude Code's file tools go there through the hook,
# and programs through TMPDIR. The user's zsh startup files still run.
CTMP=$WORK/tmp; ZD=$HOMES/zdot
mkdir -p $CTMP $ZD
cp $BENCH/tmpjail/zshenv $ZD/.zshenv
for f in zprofile zshrc zlogin; do print -r -- "[[ -f \$HOME/.$f ]] && source \$HOME/.$f" > $ZD/.$f; done
# The macOS TMPDIR (/var/folders/...) is reached through a symlink, so a program's temp paths
# differ from their realpath; the cell's TMPDIR keeps that (/tmp links to /private/tmp), or a
# test comparing the two would pass in the cell and fail in the suite's check.
CTMP_LINK=${CTMP/#\/private\/tmp\//\/tmp\/}
JAIL=(BENCH_TMP=$CTMP_LINK TMPDIR=$CTMP_LINK/ ZDOTDIR=$ZD)
KIT_DELIVERY=none
# Codex: the cooperator (Sol or Astra) and, in a Claude cell, the kit's Codex auditors and reviewers.
CH=$HOMES/codex
mkdir -p $CH
# A link, not a copy: a token refresh then writes through to the host's own file.
ln -sf $CODEX_AUTH $CH/auth.json
# Model of a Codex cell: the no-kit cooperator, and the base config under a kit's launch layer.
case $MODEL in
  sol) CODEX_MODEL=gpt-6.2-sol; CODEX_EFFORT=high ;;
  astra) CODEX_MODEL=gpt-6.3-astra; CODEX_EFFORT=medium ;;
  *) CODEX_MODEL= ;;
esac
if [[ -n $CODEX_MODEL ]]; then
  FH=$HOMES/home
  mkdir -p $FH/.agents/skills
  cat > $CH/config.toml <<TOML
model = "$CODEX_MODEL"
model_reasoning_effort = "$CODEX_EFFORT"
model_reasoning_summary = "detailed"
approval_policy = "never"
sandbox_mode = "danger-full-access"
cli_auth_credentials_store = "file"

[features]
multi_agent = true

[agents]
max_depth = 1

[projects."$WT"]
trust_level = "trusted"
TOML
  printf '[user]\n\tname = %s\n\temail = %s\n' "$(git -C $REPO config user.name)" "$(git -C $REPO config user.email)" > $FH/.gitconfig
  [[ -d $KIT ]] && { node $KIT/bin/agent-cooperator.js codex install --codex-home $CH --skills-dir $FH/.agents/skills $SETS >/dev/null; KIT_DELIVERY=codex-home; }
else
  print -r -- "{\"hooks\":{\"PreToolUse\":[{\"matcher\":\"Read|Write|Edit|MultiEdit|NotebookEdit|Glob|Grep\",\"hooks\":[{\"type\":\"command\",\"command\":\"node $BENCH/tmpjail/hook.mjs\"}]}]}}" > $HOMES/settings.json
  KIT_INSTRUCTIONS=()
  if [[ -d $KIT ]]; then
    node $KIT/bin/agent-cooperator.js claude install --claude-home $WT/.claude $SETS >/dev/null
    for pair in ${=BENCH_MAXTURNS:-}; do
      f=$WT/.claude/agents/${pair%%:*}.md
      [[ -f $f ]] && sed -i '' -E "s/^maxTurns: .*/maxTurns: ${pair##*:}/" $f
    done
    # Installed for real, the kit's block sits in the user's ~/.claude/CLAUDE.md. In the
    # checkout's .claude/CLAUDE.md it would count as the project's CLAUDE.md, and Claude Code
    # would stop loading the project's AGENTS.md; it goes into the system prompt instead.
    if [[ -f $WT/.claude/CLAUDE.md ]]; then
      mv $WT/.claude/CLAUDE.md $HOMES/kit-instructions.md
      KIT_INSTRUCTIONS=(--append-system-prompt-file $HOMES/kit-instructions.md); KIT_DELIVERY=system-prompt
    fi
  fi
fi

# The agent's command. env takes its -u options before the first NAME=VALUE; every process the
# agent starts inherits BENCH_CELL, so the ones it leaves behind can be found.
CLEAN=(-u CLAUDECODE -u CLAUDE_CODE_SESSION_ID -u CLAUDE_CODE_CHILD_SESSION -u CLAUDE_CODE_MESSAGING_SOCKET -u CLAUDE_CODE_MESSAGING_TOKEN -u CLAUDE_CODE_SESSION_ATTENDED -u CLAUDE_PID -u CLAUDE_EFFORT -u CLAUDE_CODE_ENTRYPOINT)
if [[ $MODEL == opus ]]; then
  AGENT=(env $CLEAN CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=${CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS-0} BENCH_CELL=$ID DISABLE_AUTOUPDATER=1 $CLAUDE_CONFIG_ENV CODEX_HOME=$CH $JAIL ${CLAUDE_BIN:-claude})
else
  # The kit's Claude workers (claude-run.mjs) start through this wrapper: the cell replaces HOME,
  # and Claude Code needs the real one to sign in; the file-tool hook keeps their /tmp in the cell.
  print -r -- "{\"hooks\":{\"PreToolUse\":[{\"matcher\":\"Read|Write|Edit|MultiEdit|NotebookEdit|Glob|Grep\",\"hooks\":[{\"type\":\"command\",\"command\":\"node $BENCH/tmpjail/hook.mjs\"}]}]}}" > $HOMES/settings.json
  { print -r -- '#!/bin/zsh -f'
    print -r -- "export HOME=${(q)HOME} DISABLE_AUTOUPDATER=1 ${(q)CLAUDE_CONFIG_ENV}"
    print -r -- "[[ \$1 == -p ]] && exec ${(q)CLAUDE_BIN:-claude} --settings ${(q)HOMES}/settings.json \"\$@\""
    print -r -- "exec ${(q)CLAUDE_BIN:-claude} \"\$@\""; } > $HOMES/claude-worker
  chmod +x $HOMES/claude-worker
  AGENT=(env $CLEAN -u CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS -u CLAUDE_CONFIG_DIR BENCH_CELL=$ID HOME=$HOMES/home CODEX_HOME=$CH WORKFORCE_CLAUDE_BIN=$HOMES/claude-worker $JAIL ${CODEX_BIN:-codex})
fi
# A Claude project directory left from an earlier cell with the same path would carry its
# sessions and memory into this one (the kit's Claude workers in a Codex cell included).
STALE=$CLAUDE_DIR/projects/${WT//[^A-Za-z0-9]/-}
[[ -e $STALE ]] && { echo "$STALE exists" > $LOG/stale-project.txt; echo "cell $ID: stale Claude project dir $STALE" >&2; rm -rf $WORK; exit 1; }
# A dry run starts the same command, only with --version.
[[ -n ${DRY:-} ]] && { (cd $WT && $AGENT --version) > $LOG/dry-agent.txt 2>&1 || echo "cell $ID: the agent command does not start: $(<$LOG/dry-agent.txt)" >&2; }

if [[ -z ${DRY:-} ]]; then
  PROMPT=$(sed "s#{BRANCH}#$BRANCH#g" $SUITE/tasks/$TASK.txt)
  # A variant's own requirement, stated as the user's words after the task (suite.env, by VARIANT).
  [[ -n ${TASK_SUFFIX:-} ]] && PROMPT+=$'\n\n'$TASK_SUFFIX
  date -u +%FT%TZ > $LOG/start.txt
  cd $WT
  if [[ $MODEL == opus ]]; then
    # The skill gets the task as a file path: Claude Code puts a skill's arguments into the skill
    # text ($ARGUMENTS, or an appended ARGUMENTS: line), and the prompt would carry it twice.
    if [[ -d $KIT ]]; then print -r -- "$PROMPT" > $WORK/task.md; PROMPT="/workforce-orchestrate $WORK/task.md"; fi
    SID=$(uuidgen | tr A-Z a-z); echo $SID > $LOG/session-id.txt
    # Live logs of this cell, read by tmpclean.mjs of the cells that finish meanwhile.
    print -l "file $LOG/claude.stream.jsonl" "claude $CLAUDE_DIR $SID" "dir $CH/sessions" > $OUT/running/$ID
    $AGENT -p "$PROMPT" --session-id $SID --model opus --effort medium \
      --setting-sources project,local --settings $HOMES/settings.json $KIT_INSTRUCTIONS \
      --dangerously-skip-permissions --strict-mcp-config --output-format stream-json --verbose \
      --forward-subagent-text --max-budget-usd 60 < /dev/null > $LOG/claude.stream.jsonl 2> $LOG/claude.stderr &
  else
    print -l "file $LOG/codex.events.jsonl" "dir $CH/sessions" > $OUT/running/$ID
    PROFILE=(); [[ -d $KIT ]] && PROFILE=(-p ${CODEX_LAUNCH:-workforce-standard})
    $AGENT exec --json $PROFILE ${CODEX_ARGS:-} -C $WT \
      --dangerously-bypass-approvals-and-sandbox -o $LOG/codex.last.md "$PROMPT" < /dev/null > $LOG/codex.events.jsonl 2> $LOG/codex.stderr &
  fi
  PID=$!
  # The guard counts the memory of everything this cell started, stops the cell at its limit, after
  # three hours, or when the bench is gone, and ends what the agent left running (a watcher, a dev
  # server), which would keep writing for the next cells.
  node $BENCH/guard.mjs start --pid $PID --owner $$ --cell $ID --log $LOG
  wait $PID; echo $? > $LOG/exit.txt
  date -u +%FT%TZ > $LOG/end.txt
  node $BENCH/guard.mjs done --log $LOG
  cd $CELL

  if [[ $MODEL == opus ]]; then
    TRANSCRIPT=$(find $CLAUDE_DIR/projects -maxdepth 2 -name "$SID.jsonl" | head -1)
    mkdir -p $LOG/transcripts
    if [[ -n $TRANSCRIPT ]]; then
      cp $TRANSCRIPT $LOG/transcripts/main.jsonl
      [[ -d ${TRANSCRIPT:h}/$SID/subagents ]] && cp ${TRANSCRIPT:h}/$SID/subagents/* $LOG/transcripts/
    fi
  fi
  # Codex threads: the Sol cooperator and its agents, or a Claude cell's Codex runs.
  mkdir -p $LOG/rollouts
  find $CH/sessions -name '*.jsonl' -exec cp {} $LOG/rollouts/ \; 2>/dev/null
  [[ -f $WORK/tmp-rewrites.log ]] && cp $WORK/tmp-rewrites.log $LOG/
  # The Claude workers of a Codex cell: their transcripts, and the runner's result files, which
  # name each session's effort.
  if [[ -n $CODEX_MODEL && -d $STALE ]]; then
    mkdir -p $LOG/claude-runs
    cp $STALE/*.jsonl $LOG/claude-runs/
    n=0; find $WORK -name node_modules -prune -o -name '*.result.json' -print 2>/dev/null | while read -r f; do n=$((n + 1)); cp $f $LOG/claude-runs/$n-${f:t}; done
  fi
  rm -f $OUT/running/$ID
  # The host's /tmp is shared: remove what this cell wrote there, unless a running cell uses it.
  node $BENCH/tmpclean.mjs $CELL $OUT/running > $CELL/tmp-cleaned.json 2> $CELL/tmp-cleaned.stderr
  # What the agent left: commits on top of the base and uncommitted files, before the check builds.
  printf '{"Коммитов":%d,"Незакоммичено файлов":%d}\n' $(git -C $WT rev-list --count $BASE..HEAD) $(git -C $WT status --porcelain | wc -l) > $CELL/git.json
  # When each file of the result was last written (seconds since the epoch, then the path), before
  # the check builds: the metrics count the files written after the last review turn began.
  { git -C $WT diff --name-only $BASE; git -C $WT ls-files --others --exclude-standard; } | sort -u | while read -r f; do
    [[ -f $WT/$f ]] && print -r -- "$(stat -f %Fm $WT/$f) $f"
  done > $CELL/result-mtimes.txt
  printf '{"base":"%s","head":"%s","claude":"%s","codex":"%s","tmpJail":true,"kitDelivery":"%s","taskAsFile":%s,"codexLaunch":"%s","policySets":"%s","setup":"%s"}\n' $BASE $(git -C $WT rev-parse HEAD) \
    "$(${CLAUDE_BIN:-claude} --version 2>/dev/null)" "$(${CODEX_BIN:-codex} --version 2>/dev/null)" $KIT_DELIVERY \
    $([[ $MODEL == opus && -d $KIT ]] && echo true || echo false) "$([[ -n $CODEX_MODEL && -d $KIT ]] && echo ${CODEX_LAUNCH:-workforce-standard})" "${(j:,:)${(@)SETS:#--set}}" \
    "$(tail -n 1 $LOG/setup.log | tr -d '"\\')" > $CELL/provenance.json
  # Each CI attempt of the check keeps its own log with the cell.
  mkdir -p $LOG/check
  (cd $WT && CI_LOG_DIR=$CELL/check-logs exec zsh $SUITE/checks/$TASK.sh $REPO $BASE) > $CELL/check.json 2> $CELL/check.stderr &
  PID=$!
  node $BENCH/guard.mjs start --pid $PID --owner $$ --log $LOG/check
  wait $PID
  node $BENCH/guard.mjs done --log $LOG/check
  git -C $WT diff --stat $BASE HEAD > $CELL/diffstat.txt
  git -C $WT diff $BASE HEAD > $CELL/diff.patch
  # The result also stays on a branch of the target repository (local; nothing is pushed elsewhere).
  git -C $WT push -q $REPO +HEAD:refs/heads/$BRANCH
fi

rm -f $HOMES/codex/auth.json
rm -rf $WORK
# A cell the guard stopped is not data. 255 makes xargs start no further cell.
for f in $LOG/killed.txt $LOG/check/killed.txt; do [[ -f $f ]] && { echo "cell $ID STOPPED: $(<$f)"; exit 255; }; done
echo "cell $ID done${DRY:-$(node -p 'const m=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); ", peak "+m.peakGb+" GB"' $LOG/memory.json 2>/dev/null)}"
