import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { parseTranscript, projectNameFromPath } from '../src/parser.js';
import { matchPricing, costOf, DEFAULT_PRICING } from '../src/pricing.js';
import { analyze } from '../src/analyze.js';
import { render } from '../src/report.js';

const usageRecord = (model, tokens, ts) => JSON.stringify({
  type: 'assistant',
  timestamp: ts,
  requestId: 'req-1',
  message: {
    role: 'assistant',
    model,
    usage: {
      input_tokens: tokens,
      cache_creation_input_tokens: tokens * 2,
      cache_read_input_tokens: tokens * 10,
      output_tokens: tokens / 2,
      output_tokens_details: { thinking_tokens: 5 },
    },
  },
});

test('parseTranscript extracts usage and normalizes fields', () => {
  const dir = mkdtempSync(join(tmpdir(), 'costscope-'));
  const file = join(dir, 'session.jsonl');
  writeFileSync(file, [
    JSON.stringify({ type: 'queue-operation' }),
    usageRecord('claude-opus-5-5', 100, '2026-12-01T10:00:00Z'),
    JSON.stringify({ message: { role: 'user' } }),
  ].join('\n'));
  const recs = parseTranscript(file, dir);
  assert.equal(recs.length, 1);
  assert.equal(recs[0].input, 100);
  assert.equal(recs[0].cacheWrite, 200);
  assert.equal(recs[0].cacheRead, 1000);
  assert.equal(recs[0].output, 50);
  assert.equal(recs[0].thinking, 5);
});

test('malformed lines are skipped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'costscope-'));
  const file = join(dir, 's.jsonl');
  writeFileSync(file, 'not json\n{bad\n' + usageRecord('claude-opus-5', 10, '2026-12-01T10:00:00Z'));
  assert.equal(parseTranscript(file, dir).length, 1);
});

test('projectNameFromPath decodes path-style project names', () => {
  assert.equal(projectNameFromPath('/root/-Users-ezaire-dev-myapp/s.jsonl', '/root'), 'dev/myapp');
});

test('pricing matches longest prefix and computes cost', () => {
  assert.equal(matchPricing('claude-opus-5-5', DEFAULT_PRICING).input, 5);
  assert.equal(matchPricing('claude-sonnet-5', DEFAULT_PRICING).input, 3);
  assert.equal(matchPricing('unknown-model', DEFAULT_PRICING), null);
  const cost = costOf({ input: 1e6, cacheWrite: 0, cacheRead: 0, output: 0 }, { input: 5, cacheWrite: 6, cacheRead: 0.5, output: 25 });
  assert.equal(cost, 5);
});

test('costOf accepts raw usage shape', () => {
  const cost = costOf({ input_tokens: 1e6 }, { input: 2, cacheWrite: 1, cacheRead: 0.1, output: 10 });
  assert.equal(cost, 2);
});

test('analyze aggregates by model/project/day and flags unpriced', () => {
  const recs = [
    { sessionId: 'a', project: 'p1', model: 'claude-opus-5', timestamp: '2026-12-01T10:00:00Z', input: 100, cacheWrite: 0, cacheRead: 900, output: 50, thinking: 0 },
    { sessionId: 'b', project: 'p2', model: 'mystery', timestamp: '2026-12-02T10:00:00Z', input: 10, cacheWrite: 0, cacheRead: 0, output: 5, thinking: 0 },
  ];
  const r = analyze(recs, DEFAULT_PRICING);
  assert.equal(r.requests, 2);
  assert.ok(r.totalCost > 0);
  assert.equal(r.byModel[0].key, 'claude-opus-5');
  assert.deepEqual(r.unpricedModels, ['mystery']);
  assert.equal(r.byDay.length, 2);
  assert.ok(r.cacheHitRate > 0.8);
});

test('analyze respects since filter', () => {
  const recs = [
    { project: 'p', model: 'claude-opus-5', timestamp: '2026-11-01T10:00:00Z', input: 10, cacheWrite: 0, cacheRead: 0, output: 1 },
    { project: 'p', model: 'claude-opus-5', timestamp: '2026-12-01T10:00:00Z', input: 10, cacheWrite: 0, cacheRead: 0, output: 1 },
  ];
  assert.equal(analyze(recs, DEFAULT_PRICING, { since: '2026-12-01' }).requests, 1);
});

test('render produces readable plain output', () => {
  const recs = [{ project: 'demo', model: 'claude-opus-5', timestamp: '2026-12-01T10:00:00Z', input: 100, cacheWrite: 50, cacheRead: 900, output: 30 }];
  const out = render(analyze(recs, DEFAULT_PRICING), { color: false, files: 1, source: 'test', locale: 'en-US' });
  assert.match(out, /TOTAL SPEND/);
  assert.match(out, /BY MODEL/);
  assert.match(out, /TOP PROJECTS/);
  assert.match(out, /no network, no upload/);
  assert.doesNotMatch(out, /\x1b\[/);
});

// --- new features ---

test('share card is privacy-safe and aligned', async () => {
  const { shareCard } = await import('../src/share.js');
  const r = {
    totalCost: 100.5, requests: 42, cacheHitRate: 0.95,
    byDay: [{ day: '2026-12-01' }],
    byModel: [{ key: 'claude-opus-5', cost: 60 }],
  };
  const card = shareCard(r, { files: 3, color: false });
  assert.match(card, /总花费/);
  assert.match(card, /¥723\.60/);
  assert.doesNotMatch(card, /claude-opus-5.*project|secret|token=/i);
  const rows = card.split('\n').filter((l) => l.startsWith('│'));
  const displayWidth = (l) => [...l].reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e80 ? 2 : 1), 0);
  const widths = new Set(rows.map(displayWidth));
  assert.equal(widths.size, 1, 'all box rows should have equal display width');
});

test('codex adapter parses token_usage_record and splits cached input', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const dir = mkdtempSync(join(tmpdir(), 'codex-'));
  const file = join(dir, 's.jsonl');
  writeFileSync(file, [
    JSON.stringify({ type: 'session_meta', timestamp: '2026-12-01T10:00:00Z', payload: { cwd: '/a/b/proj', model_provider: 'openai_http' } }),
    JSON.stringify({ type: 'turn_context', payload: { model: 'gpt-6.2-sol' } }),
    JSON.stringify({ type: 'token_usage_record', timestamp: '2026-12-01T10:01:00Z', payload: {
      session_id: 's1', response_id: 'r1',
      usage: { input_tokens: 1000, cached_input_tokens: 900, cache_write_input_tokens: 0, output_tokens: 50, reasoning_output_tokens: 5 },
    } }),
  ].join('\n'));
  const { SOURCES } = await import('../src/adapters.js');
  const recs = SOURCES.codex.parse(file, dir);
  assert.equal(recs.length, 1);
  assert.equal(recs[0].input, 100);
  assert.equal(recs[0].cacheRead, 900);
  assert.equal(recs[0].model, 'gpt-6.2-sol');
  assert.equal(recs[0].project, 'b/proj');
});

test('pricing exact match wins over prefix', async () => {
  const custom = { 'my-model': { input: 9, cacheWrite: 9, cacheRead: 9, output: 9 }, 'my': { input: 1, cacheWrite: 1, cacheRead: 1, output: 1 } };
  assert.equal(matchPricing('my-model', custom).input, 9);
});

test('svg share card is valid, aggregate-only and XML-escaped', async () => {
  const { shareSvg } = await import('../src/share-svg.js');
  const r = {
    totalCost: 1234.5, requests: 42000, cacheHitRate: 0.976,
    totals: { input: 1.3e6, cacheWrite: 1.78e8, cacheRead: 7.3e9, output: 3.1e7 },
    byDay: [{ day: '2026-12-01' }],
    byModel: [{ key: 'claude<opus>&"5"', cost: 700 }],
    byProject: [{ key: '/secret/private/project', cost: 700 }],
    topRequests: [{ sessionId: 'SESSION-SECRET', project: '/secret', requestId: 'REQ-SECRET' }],
  };
  const svg = shareSvg(r, { files: 260, adapter: 'Claude Code', locale: 'en-US' });
  assert.match(svg, /^<svg[\s\S]*<\/svg>\s*$/);
  assert.match(svg, /\$1,234\.50/);
  assert.match(svg, /42\.0K requests/);
  assert.match(svg, /97\.6%/);
  assert.match(svg, /7\.30B tok/);
  for (const secret of ['/secret', 'SESSION-SECRET', 'REQ-SECRET', 'private/project']) {
    assert.doesNotMatch(svg, new RegExp(secret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(svg, /claude&lt;opus&gt;&amp;&quot;5&quot;/);
});

// --- auto-detection ---

test('detectSources probes known agents without requiring them all present', async () => {
  const { detectSources, SOURCES } = await import('../src/adapters.js');
  const detected = detectSources();
  assert.ok(Array.isArray(detected));
  assert.ok(detected.length > 0, 'at least one source should be detected on this machine');
  for (const s of detected) {
    assert.ok(SOURCES[s.key], `detected key ${s.key} must be a registered source`);
    assert.equal(typeof s.label, 'string');
  }
  // Sources without local data are simply absent, never an error.
  const keys = detected.map((d) => d.key);
  for (const k of ['antigravity', 'qwen']) {
    assert.ok(!keys.includes(k) || SOURCES[k].detect(), 'absent sources must be skipped');
  }
});

test('Kimi adapter parses usage.record events with cache split', async () => {
  const { SOURCES } = await import('../src/adapters.js');
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const dir = mkdtempSync(join(tmpdir(), 'kimi-'));
  const file = join(dir, 'wire.jsonl');
  writeFileSync(file, [
    JSON.stringify({ type: 'usage.record', model: 'kimi-code/k3-256k', time: 1790600954428,
      usage: { inputOther: 100, output: 20, inputCacheRead: 900, inputCacheCreation: 0 } }),
    JSON.stringify({ type: 'text', content: 'ignored' }),
  ].join('\n'));
  const recs = SOURCES.kimi.parse(file, dir);
  assert.equal(recs.length, 1);
  assert.equal(recs[0].input, 100);
  assert.equal(recs[0].cacheRead, 900);
  assert.equal(recs[0].model, 'kimi-code/k3-256k');
  assert.match(recs[0].timestamp, /^2026/);
});

test('WorkBuddy adapter parses generation span toolOutput usage', async () => {
  const { SOURCES } = await import('../src/adapters.js');
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const dir = mkdtempSync(join(tmpdir(), 'wb-'));
  const file = join(dir, 'trace_x.jsonl');
  const toolOutput = JSON.stringify([{
    model: 'fast-model',
    usage: { prompt_tokens: 1000, completion_tokens: 100,
      prompt_tokens_details: { cached_tokens: 800 },
      completion_tokens_details: { reasoning_tokens: 20 } },
  }]);
  writeFileSync(file, JSON.stringify({
    type: 'span_end',
    span: { type: 'generation', spanId: 'span1', startedAt: '2026-12-01T10:00:00Z', toolOutput },
  }));
  const recs = SOURCES.workbuddy.parse(file, dir);
  assert.equal(recs.length, 1);
  assert.equal(recs[0].input, 200);
  assert.equal(recs[0].cacheRead, 800);
  assert.equal(recs[0].output, 80);
  assert.equal(recs[0].thinking, 20);
});

test('Codex adapter lists and reads rotated .jsonl.zst transcripts', async () => {
  const { SOURCES } = await import('../src/adapters.js');
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { execFileSync } = await import('node:child_process');
  const dir = mkdtempSync(join(tmpdir(), 'codex-zst-'));
  const plain = join(dir, 'a.jsonl');
  const compressed = join(dir, 'b.jsonl.zst');
  const record = { type: 'token_usage_record', timestamp: '2026-10-24T10:00:00Z', payload: {
    session_id: 's1', response_id: 'r1',
    usage: { input_tokens: 1000, cached_input_tokens: 0, output_tokens: 100 },
  } };
  writeFileSync(plain, JSON.stringify(record));
  const raw = JSON.stringify(record) + '\n';
  execFileSync('zstd', ['-q', '-f', '-o', compressed], { input: raw });

  const files = SOURCES.codex.files(dir);
  assert.equal(files.length, 2, 'both plain and compressed transcripts must be listed');
  const recs = files.flatMap((f) => SOURCES.codex.parse(f, dir));
  assert.equal(recs.length, 2, 'both transcripts must be parsed');
  assert.equal(recs.reduce((a, r) => a + r.input, 0), 2000);
});
