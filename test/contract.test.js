import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { analyze } from '../src/analyze.js';
import { scanSources } from '../src/node/scan.js';
import { parseBySource } from '../src/core/parsers.js';
import { costOf, matchPricing, mergePricing } from '../src/pricing.js';
import { buildSafeReport, serializeSafeReport } from '../src/export.js';

const here = dirname(fileURLToPath(import.meta.url));
const fixtures = join(here, 'fixtures');
const cli = join(here, '..', 'bin', 'costscope.js');
const pricesFile = join(fixtures, 'prices.json');
const claudeRoot = join(fixtures, 'claude');
const codexRoot = join(fixtures, 'codex');

function makeHome() {
  const home = mkdtempSync(join(tmpdir(), 'cs-home-'));
  mkdirSync(join(home, '.claude', 'projects', 'project-a'), { recursive: true });
  for (const name of ['s1.jsonl', 's2.jsonl']) {
    copyFileSync(
      join(claudeRoot, 'sessions', 'project-a', name),
      join(home, '.claude', 'projects', 'project-a', name),
    );
  }
  mkdirSync(join(home, '.codex', 'sessions', 'project-b'), { recursive: true });
  copyFileSync(
    join(codexRoot, 'sessions', 'project-b', 's1.jsonl'),
    join(home, '.codex', 'sessions', 'project-b', 's1.jsonl'),
  );
  return home;
}

function cliEnv(home) {
  return { ...process.env, HOME: home, USERPROFILE: home };
}

test('default directories work for Claude Code and Codex (P0-1)', () => {
  const home = makeHome();
  for (const [adapter, suffix, expected] of [
    ['claude', '.claude/projects', 2],
    ['codex', '.codex/sessions', 1],
  ]) {
    const scan = scanSources({ adapter, home });
    assert.equal(scan.sourcePath, join(home, suffix));
    assert.equal(scan.records.length, expected);
    const run = spawnSync(process.execPath, [cli, '--adapter', adapter, '--json'], {
      encoding: 'utf8', env: cliEnv(home),
    });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(JSON.parse(run.stdout).requests, expected);
  }
});

test('manual directory scans every source once and reports status (P0-2)', () => {
  const scan = scanSources({ adapter: 'auto', source: codexRoot });
  assert.equal(scan.records.length, 1, 'generic parsers must not re-count Codex logs');
  assert.equal(scan.files.length, 1);
  const byKey = Object.fromEntries(scan.sourceStatus.map((s) => [s.key, s.state]));
  assert.equal(byKey.codex, 'ok');
  assert.equal(byKey.kimi, 'no-files', 'wrong source must be distinguishable');
  assert.equal(byKey.claude, 'empty', 'empty log must be distinguishable');

  const dir = mkdtempSync(join(tmpdir(), 'cs-empty-'));
  writeFileSync(join(dir, 'session.jsonl'), JSON.stringify({ message: { role: 'user' } }));
  const empty = scanSources({ adapter: 'auto', source: dir });
  assert.equal(empty.records.length, 0);
  assert.equal(empty.sourceStatus.find((s) => s.key === 'claude').state, 'empty');

  const broken = mkdtempSync(join(tmpdir(), 'cs-broken-'));
  writeFileSync(join(broken, 'bad.jsonl.zst'), 'not a zstd stream');
  const failed = scanSources({ adapter: 'codex', source: broken });
  assert.equal(failed.sourceStatus[0].state, 'read-error');
});

test('legal JSON null lines are skipped without dropping valid records (P0-3)', () => {
  const claudeLine = JSON.stringify({ message: { role: 'assistant', model: 'claude-opus-5', usage: { input_tokens: 7 } } });
  const codexLine = JSON.stringify({ type: 'token_usage_record', payload: { usage: { input_tokens: 9 } } });
  assert.equal(parseBySource('claude', `null\n${claudeLine}`, {}).length, 1);
  assert.equal(parseBySource('codex', `null\n${codexLine}`, {}).length, 1);
  for (const key of ['kimi', 'workbuddy', 'antigravity', 'qwen']) {
    assert.doesNotThrow(() => parseBySource(key, 'null\n', {}));
  }
});

test('150k records are collected without stack overflow (P1-2)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cs-large-'));
  const line = JSON.stringify({ message: { role: 'assistant', model: 'claude-opus-5', usage: { input_tokens: 1 } } });
  writeFileSync(join(dir, 'big.jsonl'), Array.from({ length: 150000 }, () => line).join('\n'));
  const scan = scanSources({ adapter: 'claude', source: dir });
  assert.equal(scan.records.length, 150000);
});

test('partial price overrides never produce NaN and are reported (P1-1)', () => {
  const partial = mkdtempSync(join(tmpdir(), 'cs-prices-'));
  const prices = join(partial, 'prices.json');
  writeFileSync(prices, JSON.stringify({ 'claude-opus-5': { input: 5 } }));

  const merged = mergePricing({}, { 'custom-model': { input: 1 } });
  assert.deepEqual(merged.issues[0].missing, ['cacheWrite', 'cacheRead', 'output']);
  assert.equal(matchPricing('custom-model', merged.pricing), null);
  assert.equal(costOf({ input: 1e6 }, merged.pricing['custom-model']), null);

  const run = spawnSync(process.execPath, [
    cli, '--adapter', 'claude', '--source', claudeRoot, '--prices', prices, '--json',
  ], { encoding: 'utf8', env: cliEnv(makeHome()) });
  assert.equal(run.status, 0, run.stderr);
  const result = JSON.parse(run.stdout);
  assert.equal(typeof result.totalCost, 'number');
  assert.ok(Number.isFinite(result.totalCost));
  assert.equal(JSON.stringify(result).includes('null'), false);
  assert.deepEqual(result.pricingIssues, [{
    model: 'claude-opus-5', reason: 'incomplete-rates',
    missing: ['cacheWrite', 'cacheRead', 'output'],
  }]);
  assert.match(run.stderr, /不可估算/);
});

test('CLI --json schema and exit codes are locked', () => {
  const run = spawnSync(process.execPath, [
    cli, '--adapter', 'claude', '--source', claudeRoot, '--prices', pricesFile, '--json',
  ], { encoding: 'utf8', env: cliEnv(makeHome()) });
  assert.equal(run.status, 0, run.stderr);
  const result = JSON.parse(run.stdout);
  assert.deepEqual(Object.keys(result).sort(), [
    'adapter', 'sources', 'source', 'requests', 'totalCost', 'totals', 'cacheHitRate',
    'byModel', 'byProject', 'byDay', 'topRequests', 'unpricedModels', 'pricingIssues',
    'locale', 'currency', 'fxRate', 'totalCostInCurrency',
  ].sort());
  assert.equal(result.adapter, 'claude');
  assert.equal(result.requests, 2);
  assert.deepEqual(result.totals, { input: 150, cacheWrite: 200, cacheRead: 1500, output: 75, thinking: 5 });
  assert.deepEqual(result.pricingIssues, []);

  const unknown = spawnSync(process.execPath, [cli, '--adapter', 'nope', '--json'], { encoding: 'utf8' });
  assert.equal(unknown.status, 2);

  const invalidPrices = mkdtempSync(join(tmpdir(), 'cs-bad-price-'));
  const badFile = join(invalidPrices, 'prices.json');
  writeFileSync(badFile, '{not json');
  const invalid = spawnSync(process.execPath, [
    cli, '--adapter', 'claude', '--source', claudeRoot, '--prices', badFile, '--json',
  ], { encoding: 'utf8' });
  assert.equal(invalid.status, 2);

  const emptyDir = mkdtempSync(join(tmpdir(), 'cs-empty-adapter-'));
  const noRecords = spawnSync(process.execPath, [
    cli, '--adapter', 'kimi', '--source', emptyDir, '--json',
  ], { encoding: 'utf8' });
  assert.equal(noRecords.status, 1);
});

test('safe report stays aggregate-only with pricing issues included', () => {
  const scan = scanSources({ adapter: 'claude', source: claudeRoot });
  const result = analyze(scan.records, JSON.parse(readFileSync(pricesFile, 'utf8')));
  const meta = {
    files: 2,
    sources: 'Claude Code',
    since: null,
    pricingIssues: [{ model: 'custom-model', reason: 'incomplete-rates', missing: ['output'] }],
  };
  const report = buildSafeReport(result, meta);
  assert.equal('byProject' in report, false);
  assert.equal('topRequests' in report, false);
  assert.deepEqual(report.pricingIssues, meta.pricingIssues);
  const json = serializeSafeReport(result, meta, 'json');
  for (const secret of ['fixture-req-1', 'fixture-req-2', 'project-a', claudeRoot]) {
    assert.equal(json.includes(secret), false, `leaked ${secret}`);
  }
});
