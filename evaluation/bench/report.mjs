#!/usr/bin/env node
// Writes METRICS.md (every metric, every variant) and COMPARISON.md (no kit | previous | new, and
// any further kit variant of the run beside the new one, with deltas) for a bench run, and prints
// the comparison. Values come from the cells with a clean isolation status; a group without one
// shows its cells marked with *, as spend only, and its deltas stay empty. Both files name the data
// files they were built from, with their SHA-256.
// usage: report.mjs <run-dir>
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { loadRun, isClean, contractMet } from './load.mjs';

const out = process.argv[2];
// The run's cells with their isolation status, and the cells it takes from earlier runs.
const data = loadRun(out);
const names = data.variants.map((v) => v.split('=')[0]);
const prevNames = data.prev.flatMap((p) => p.variants.map((v) => v.split('=')[0]));
const runKitSpecs = data.runVariants.filter((v) => v.split('=')[0] !== 'nokit');
const runKits = runKitSpecs.map((v) => v.split('=')[0]);
const taskScoped = (spec) => spec.slice(spec.indexOf('=') + 1).split('+', 1)[0].includes('@');
// A full batch is the leading nokit plus two unscoped kit specs: previous, then new.
// Task-scoped first or second kit specs keep candidate-plus-ablation ordering.
const fullBatch = data.prev.length === 0 && runKits.length >= 2
  && data.runVariants[0]?.split('=')[0] === 'nokit'
  && !runKitSpecs.slice(0, 2).some(taskScoped);
const prev = fullBatch ? runKits[0] : prevNames.filter((n) => n !== 'nokit').at(-1) ?? null;
const next = fullBatch ? runKits[1] : runKits[0];
const extras = fullBatch ? runKits.slice(2) : runKits.slice(1);
const label = (n) => (n === 'nokit' ? 'Без кита' : n);
const k = (n) => (n == null || Number.isNaN(n) ? '—' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : Number.isInteger(n) || n >= 100 ? String(Math.round(n)) : n.toFixed(1));
const usd = (n) => (n == null || Number.isNaN(n) ? '—' : `$${n.toFixed(2)}`);
const tm = (s) => (s == null || Number.isNaN(s) ? '—' : `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`);
const role = (r) => (c) => c.totals.usdByRole?.[r] ?? null;
const ROWS = [
  ['Время', (c) => c.wallSeconds, tm], ['Агентов', (c) => c.totals.agents, k],
  ['Цена, $', (c) => c.totals.usd ?? null, usd], ['Цена с холодным стартом кэша, $', (c) => c.totals.usdCold ?? c.totals.usd ?? null, usd],
  ['Цена, верхняя оценка, $', (c) => c.totals.usdHigh ?? null, usd],
  ['Цена: кооператор, $', role('cooperator'), usd], ['Цена: воркеры, $', role('worker'), usd],
  ['Цена: аудиторы, $', role('auditor'), usd], ['Цена: ревьюер, $', role('reviewer'), usd],
  ['Цена: свои fork-агенты сессии, $', role('other'), usd],
  ['Надбавка за длинный промпт, $', (c) => c.totals.tierPremium ?? null, usd],
  ['Запросы кооператора', (c) => c.totals.cooperatorRequests ?? null, k],
  // Only a Codex cooperator waits with wait_agent; a Claude one is notified.
  ['Ожиданий кооператора, кончившихся таймаутом', (c) => (c.model === 'opus' ? null : c.waits.timedOut ?? null), k],
  ['Цена запросов после таймаута ожидания, $', (c) => (c.model === 'opus' ? null : c.waits.wakeUsd ?? null), usd],
  ['Условий accepted_if закрыто без ревьюера', (c) => c.accept?.closed ?? null, k],
  ['Ходов воркеров', (c) => c.totals.workerTurns ?? null, k], ['Продолжений воркеров', (c) => c.totals.workerContinuations ?? null, k],
  ['Наибольший промпт воркера', (c) => c.totals.workerMaxPrompt || null, k],
  ['Запросов воркеров выше тарифного порога', (c) => c.totals.workerOverTier ?? null, k],
  ['Ходов аудиторов', (c) => c.totals.auditorTurns ?? null, k], ['Ходов ревьюера', (c) => c.totals.reviewerTurns ?? null, k],
  ['Вызовы инструментов: кооператор', (c) => c.totals.toolCallsCooperator, k], ['Вызовы инструментов: агенты', (c) => c.totals.toolCallsAgents, k],
  ['Вызовы инструментов', (c) => c.totals.toolCalls, k], ['Запросы к модели', (c) => c.totals.requests, k],
  ['Секунд на запрос: кооператор', (c) => c.totals.secPerRequest?.cooperator ?? null, k],
  ['Секунд на запрос: воркеры', (c) => c.totals.secPerRequest?.worker ?? null, k],
  ['Секунд на запрос: ревьюер', (c) => c.totals.secPerRequest?.reviewer ?? null, k],
  ['Вход без кэша', (c) => c.totals.input, k], ['Запись в кэш', (c) => c.totals.cacheWrite, k], ['Чтение кэша', (c) => c.totals.cacheRead, k],
  ['Вход всего', (c) => c.totals.inputTotal, k], ['Вход на запрос', (c) => (c.totals.requests ? c.totals.inputTotal / c.totals.requests : null), k],
  ['Выход', (c) => c.totals.output, k], ['Мышление', (c) => c.totals.thinking, k],
  ['Handoff', (c) => c.handoffs, k], ['Сообщения агентам', (c) => c.messagesToAgents, k], ['Сообщения от агентов', (c) => c.messagesFromAgents, k],
  ['sleep / wait_agent', null, null], ['Чтений файлов кита', (c) => Object.values(c.kitFiles).reduce((a, b) => a + b, 0), k],
  ['Текст кита у кооператора, символов', (c) => c.kitChars ?? null, k],
];
// Text rows shown per cell.
const TEXT = [
  ['REVIEW в отчёте: находок / настоящих', (c) => (c.review ? `${c.review.findings} / ${c.review.realMissing ? '?' : c.review.real}` : '—')],
  ['Брифы: с CONSTRAINTS / с CONTRACT / всего (Claude)', (c) => (c.briefs?.total ? `${c.briefs.withConstraints} / ${c.briefs.withContract} / ${c.briefs.total}` : '—')],
  ['После таймаута: статус / подглядывание / своя работа (Codex)', (c) => (c.waits?.timedOut ? `${c.waits.afterTimeout?.status ?? 0} / ${c.waits.afterTimeout?.peek ?? 0} / ${c.waits.afterTimeout?.work ?? 0}` : '—')],
  ['Маршрут', (c) => route(c)],
  ['Тип маршрута', (c) => ROUTE[c.route] ?? '—'],
  ['Режим ревью (MODE ревьюера)', (c) => (c.reviewModes?.length ? c.reviewModes.join(', ') : '—')],
  ['accept.mjs: закрытий / закрыто / открыто / не разобрано', (c) => (c.accept?.closes ? `${c.accept.closes} / ${c.accept.closed} / ${c.accept.open} / ${c.accept.unknown ?? 0}` : '—')],
  ['Кэш промпта на старте (Claude)', (c) => (c.warmStart ? `прогрет, ${k(c.warmStart.tokens)}` : c.warmStart === false ? 'холодный' : '—')],
  ['Файлов результата записано после начала последнего ревью', (c) => (c.postReview ? `${c.postReview.files} из ${c.postReview.total}` : '—')],
];
const ROUTE = { solo: 'сам', worker: 'воркер без ревью', 'worker+review': 'воркер + ревью', 'solo+review': 'сам + ревью', fork: 'сам + свои fork', 'fork+review': 'сам + свои fork + ревью' };
// A text row whose every cell is empty says nothing for these cells.
const emptyText = (v) => /^—( · —)*$/.test(v);
const route = (c) => {
  const agents = c.actors.filter((a) => a.role !== 'cooperator');
  if (!agents.length) return 'сам';
  const counts = {};
  for (const a of agents) { const key = `${a.role} ${a.model ?? ''}`.trim(); counts[key] = (counts[key] ?? 0) + 1; }
  return Object.entries(counts).map(([r, n]) => (n > 1 ? `${n}× ${r}` : r)).join(', ');
};
const rootModel = (c) => c.rootModel ?? (c.model === 'opus' ? (/opus-5-6/.test(c.actors.find((a) => a.role === 'cooperator')?.model ?? '') ? 'claude-opus-5-6' : 'opus') : c.actors.find((a) => a.role === 'cooperator')?.model ?? c.provenance?.rootModel ?? c.model);
const cellsOf = (task, model, name) => data.cells.filter((c) => c.task === task && rootModel(c) === model && c.variant === name);
const mean = (vals) => (vals.length && vals.every((v) => v != null) ? vals.reduce((a, b) => a + b, 0) / vals.length : null);
const admitted = (cs) => { const clean = cs.filter(isClean); return clean.length ? clean : null; };
const show = (cs, get, fmt) => {
  if (!cs.length) return '—';
  const use = admitted(cs) ?? cs;
  const vals = use.map(get);
  const m = mean(vals);
  if (m == null) return '—';
  const [lo, hi] = [Math.min(...vals), Math.max(...vals)];
  return (vals.length > 1 && lo !== hi ? `${fmt(m)} (${fmt(lo)}–${fmt(hi)})` : fmt(m)) + (admitted(cs) ? '' : ' *');
};
const cleanMean = (cs, get) => { const a = admitted(cs); return a ? mean(a.map(get)) : null; };
const delta = (a, b) => {
  if (a == null || b == null) return '—';
  if (b === 0) return a === 0 ? 'без изм.' : `+${k(a)}`;
  const p = Math.round(((a - b) / b) * 100);
  return Math.abs(p) < 5 ? 'без изм.' : `${p > 0 ? '+' : ''}${p}%`;
};
const perCell = (cs, get) => cs.map((c) => String(get(c) ?? '—')).join(' · ') || '—';
const qualityRows = (cs) => [...new Set(cs.flatMap((c) => Object.keys(c.quality ?? {})))];
const esc = (v) => String(v).replace(/\|/g, '\\|');
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(esc).join(' | ')} |`)].join('\n');
// Rows that say nothing for these cells (all empty, or the upper price equal to the price) are left out.
const useful = (title, get, cs) => {
  const vals = cs.map(get);
  if (vals.every((v) => v == null)) return false;
  if (title === 'Цена, верхняя оценка, $') return cs.some((c) => Math.abs((c.totals.usdHigh ?? 0) - (c.totals.usd ?? 0)) > 0.005);
  if (title === 'Цена с холодным стартом кэша, $') return cs.some((c) => c.warmStart);
  if (title === 'Цена: свои fork-агенты сессии, $' || title === 'Надбавка за длинный промпт, $') return cs.some((c) => (get(c) ?? 0) > 0.005);
  return true;
};
// Group rows. The spend of all the group's cells per cell that kept the contract: what one correct
// result cost in this series, not a forecast. And the mean price of each route the group took.
const perCorrect = (get) => (cs) => {
  const use = admitted(cs) ?? cs; const ok = use.filter(contractMet).length;
  return use.length && ok ? use.reduce((a, c) => a + (get(c) ?? 0), 0) / ok : null;
};
const GROUP = [
  ['Цена корректного результата, $', perCorrect((c) => c.totals.usd)],
  ['Цена корректного результата с холодным стартом, $', perCorrect((c) => c.totals.usdCold ?? c.totals.usd)],
];
const groupUseful = (title, cs) => title !== 'Цена корректного результата с холодным стартом, $' || cs.some((c) => c.warmStart);
const showGroup = (cs, get) => {
  if (!cs.length) return '—';
  const v = get(cs);
  return (v == null ? 'нет корректных' : usd(v)) + (admitted(cs) ? '' : ' *');
};
const byRoute = (cs) => {
  const use = admitted(cs) ?? cs; const groups = {};
  for (const c of use) (groups[c.route] ??= []).push(c.totals.usdCold ?? c.totals.usd);
  return Object.entries(groups).map(([r, v]) => `${ROUTE[r] ?? r} ${usd(mean(v))}${v.length > 1 ? ` (${v.length})` : ''}`).join(' · ') || '—';
};
// The data files the tables come from, so a copy of the report can be matched to its data.
const sources = () => ['metrics.json', ...fs.readdirSync(out).filter((f) => /^prev-metrics.*\.json$/.test(f)).sort()]
  .map((f) => `${f} sha256:${crypto.createHash('sha256').update(fs.readFileSync(path.join(out, f))).digest('hex').slice(0, 16)}`).join(', ');
// Tasks in the suite's order, as bench.sh recorded it.
const order = fs.existsSync(path.join(out, 'tasks.txt')) ? fs.readFileSync(path.join(out, 'tasks.txt'), 'utf8').split('\n').filter(Boolean) : [];
const tasks = [...new Set(data.cells.map((c) => c.task))].sort((a, b) => (order.indexOf(a) + 1 || 1e9) - (order.indexOf(b) + 1 || 1e9));
const models = [...new Set(data.cells.map(rootModel))];
const modelName = (m) => ({ opus: 'Opus 5.5', 'claude-opus-5-6': 'Opus 5.6', sol: 'GPT-6.2 Sol', astra: 'GPT-6.3 Astra', 'gpt-6.3-astra': 'GPT-6.3 Astra', 'gpt-6.2-sol': 'GPT-6.2 Sol', 'gpt-6.1-sol': 'GPT-6.1 Sol' }[m] ?? m);

const legend = 'Значения — по ячейкам с чистой изоляцией; группа без таких ячеек помечена * (фактический расход), её разницы не считаются. Разница в процентах; в пределах ±5% — «без изм.». При нескольких повторах — среднее (мин–макс). Цена — по API-прайсу (prices.mjs); у Codex нижняя оценка, верхняя — отдельной строкой, если отличается. Цена с холодным стартом кэша — без чужого прогрева: если первый запрос кооператора Claude нашёл весь свой префикс уже в кэше (его записала более ранняя сессия с тем же префиксом, например прерванный запуск тех же путей), часть префикса сверх общей для всех ячеек прогона (определения инструментов) оценена как запись в кэш; общая часть остаётся чтением; строка есть, только когда такие ячейки были. Цена корректного результата — расход всех ячеек группы, делённый на число ячеек с выполненным контрактом. Надбавка за длинный промпт — что добавили запросы выше тарифного порога (Haiku выше 100k, OpenAI выше 272k) против тех же токенов по базовому тарифу. Секунд на запрос — время ответа модели на один запрос без работы инструментов и ожидания агентов: скорость API в день прогона. Продолжения воркеров — ходы воркеров сверх первого задания: исправления, уточнения и продолжения вместе. Файлов результата записано после начала последнего ревью — файлы итогового диффа, время последней записи которых позже начала последнего хода ревьюера.';
const metrics = [`# Метрики: ${data.run}`, '', `Варианты: ${data.variants.join(', ')}. Полные данные — metrics.json. ${legend}`, '', `Источники: ${sources()}.`, ''];
const comparison = [`# Сравнение: ${data.run}`, '', `Без кита | ${prev ?? '—'} | ${next}${extras.length ? ` | ${extras.join(' | ')}` : ''}. ${legend}`, '', `Источники: ${sources()}.`, ''];
// Cells taken from earlier runs ran on another day and under those runs' conditions.
for (const p of data.prev) {
  const sameDay = /^\d{4}-\d{2}-\d{2}/.exec(data.run)?.[0];
  const timing = sameDay && p.run.startsWith(sameDay) ? 'тот же день' : 'другой день';
  const line = `Колонки ${p.variants.map((v) => label(v.split('=')[0])).join(' и ')} — из прогона ${p.run}, не перезапускались: ${timing}, условия того прогона, своя пометка изоляции.`;
  metrics.push(line); comparison.push(line);
}
if (data.prev.length) { metrics.push(''); comparison.push(''); }
for (const task of tasks) for (const model of models) {
  const groups = names.map((n) => cellsOf(task, model, n));
  const all = groups.flat();
  if (!all.length) continue;
  const qkeys = qualityRows(all);
  const rowsAll = [['Чистых ячеек', ...groups.map((cs) => (cs.length ? `${cs.filter(isClean).length}/${cs.length}` : '—'))]];
  for (const [title, get, fmt] of ROWS) {
    if (!get) { rowsAll.push([title, ...groups.map((cs) => cs.map((c) => `${c.waits.sleep}/${c.waits.wait_agent}`).join(' · ') || '—')]); continue; }
    if (useful(title, get, all)) rowsAll.push([title, ...groups.map((cs) => show(cs, get, fmt))]);
  }
  for (const [title, get] of GROUP) if (groupUseful(title, all)) rowsAll.push([title, ...groups.map((cs) => showGroup(cs, get))]);
  rowsAll.push(['Цена по типу маршрута, холодный старт, $', ...groups.map((cs) => (cs.length ? byRoute(cs) : '—'))]);
  for (const [title, get] of TEXT) { const vals = groups.map((cs) => perCell(cs, get)); if (!vals.every(emptyText)) rowsAll.push([title, ...vals]); }
  for (const q of qkeys) rowsAll.push([q, ...groups.map((cs) => perCell(cs, (c) => c.quality?.[q]))]);
  metrics.push(`## ${task} — ${modelName(model)}`, '', table(['Метрика', ...names.map(label)], rowsAll), '');

  if (!next) continue;
  const base = cellsOf(task, model, 'nokit'); const p = prev ? cellsOf(task, model, prev) : []; const n = cellsOf(task, model, next);
  const ex = extras.filter((e) => cellsOf(task, model, e).length);
  const cols = [['Без кита', base], ...(prev ? [[prev, p]] : []), [next, n], ...ex.map((e) => [label(e), cellsOf(task, model, e)])];
  const head = ['Метрика', ...cols.map(([t]) => t), ...(prev ? [`${prev} к без кита`] : []), `${next} к без кита`, ...(prev ? [`${next} к ${prev}`] : []), ...ex.map((e) => `${e} к ${next}`)];
  const rows = [['Чистых ячеек', ...cols.map(([, cs]) => (cs.length ? `${cs.filter(isClean).length}/${cs.length}` : '—')), ...(prev ? [''] : []), '', ...(prev ? [''] : []), ...ex.map(() => '')]];
  for (const [title, get, fmt] of ROWS.filter(([, get]) => get)) {
    if (!useful(title, get, cols.flatMap(([, cs]) => cs))) continue;
    const [b, a, c] = [cleanMean(base, get), cleanMean(p, get), cleanMean(n, get)];
    rows.push([title, ...cols.map(([, cs]) => show(cs, get, fmt)), ...(prev ? [delta(a, b)] : []), delta(c, b), ...(prev ? [delta(c, a)] : []), ...ex.map((e) => delta(cleanMean(cellsOf(task, model, e), get), c))]);
  }
  const gval = (get) => (cs) => (admitted(cs) ? get(cs) : null);
  for (const [title, get] of GROUP) {
    if (!groupUseful(title, cols.flatMap(([, cs]) => cs))) continue;
    const g = gval(get);
    rows.push([title, ...cols.map(([, cs]) => showGroup(cs, get)), ...(prev ? [delta(g(p), g(base))] : []), delta(g(n), g(base)), ...(prev ? [delta(g(n), g(p))] : []), ...ex.map((e) => delta(g(cellsOf(task, model, e)), g(n)))]);
  }
  const blanks = [...(prev ? [''] : []), '', ...(prev ? [''] : []), ...ex.map(() => '')];
  rows.push(['Цена по типу маршрута, холодный старт, $', ...cols.map(([, cs]) => (cs.length ? byRoute(cs) : '—')), ...blanks]);
  for (const [title, get] of TEXT) { const vals = cols.map(([, cs]) => perCell(cs, get)); if (!vals.every(emptyText)) rows.push([title, ...vals, ...blanks]); }
  for (const q of qkeys) rows.push([q, ...cols.map(([, cs]) => perCell(cs, (c) => c.quality?.[q])), ...blanks]);
  comparison.push(`## ${task} — ${modelName(model)}`, '', table(head, rows), '');
}
fs.writeFileSync(path.join(out, 'METRICS.md'), metrics.join('\n'));
fs.writeFileSync(path.join(out, 'COMPARISON.md'), comparison.join('\n'));
console.log(comparison.join('\n'));
console.log(`\nФайлы: ${path.join(out, 'COMPARISON.md')}, ${path.join(out, 'METRICS.md')}, ${path.join(out, 'metrics.json')}`);
