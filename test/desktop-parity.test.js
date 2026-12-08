import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fileMeta, parseBySource } from '../src/adapters.js';
import { analyze } from '../src/analyze.js';
import { scanSources } from '../src/node/scan.js';
import { buildSafeReport, serializeSafeReport } from '../src/export.js';

const here = dirname(fileURLToPath(import.meta.url));
const fixtures = join(here, 'fixtures');
const pricesFile = join(fixtures, 'prices.json');
const pricing = JSON.parse(readFileSync(pricesFile, 'utf8'));
const claudeRoot = join(fixtures, 'claude');
const codexRoot = join(fixtures, 'codex');
const cli = join(here, '..', 'bin', 'costscope.js');

function fixtureRecords() {
  const claude = scanSources({ adapter: 'claude', source: claudeRoot });
  const codex = scanSources({ adapter: 'codex', source: codexRoot });
  return [...claude.records, ...codex.records];
}

test('shared core: Node scan and pure parsers produce identical records', () => {
  const claude = scanSources({ adapter: 'claude', source: claudeRoot });
  const codex = scanSources({ adapter: 'codex', source: codexRoot });
  const viaScan = [...claude.records, ...codex.records];
  const viaPureParsers = [
    ...claude.files.flatMap((f) => parseBySource('claude', readFileSync(f, 'utf8'), fileMeta('claude', f, claudeRoot))),
    ...codex.files.flatMap((f) => parseBySource('codex', readFileSync(f, 'utf8'), fileMeta('codex', f, codexRoot))),
  ];
  assert.deepEqual(viaScan, viaPureParsers);
});

test('fixed-price regression fixture yields the agreed numbers', () => {
  const result = analyze(fixtureRecords(), pricing);
  assert.equal(result.requests, 3);
  assert.deepEqual(result.totals, { input: 250, cacheWrite: 200, cacheRead: 2400, output: 175, thinking: 15 });
  assert.ok(Math.abs(result.totalCost - 0.0066) < 1e-9, `totalCost=${result.totalCost}`);
  assert.ok(Math.abs(result.cacheHitRate - 2400 / 2850) < 1e-9);
});

test('CLI --json matches the shared core for each acceptance source', () => {
  for (const [adapter, root] of [['claude', claudeRoot], ['codex', codexRoot]]) {
    const stdout = execFileSync(process.execPath, [
      cli, '--adapter', adapter, '--source', root, '--prices', pricesFile, '--json',
    ], { encoding: 'utf8' });
    const fromCli = JSON.parse(stdout);
    const expected = analyze(scanSources({ adapter, source: root }).records, pricing);
    assert.equal(fromCli.requests, expected.requests);
    assert.deepEqual(fromCli.totals, expected.totals);
    assert.ok(Math.abs(fromCli.totalCost - expected.totalCost) < 1e-12);
  }
});

test('unreadable .jsonl.zst archive is reported instead of silently skipped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'costscope-zst-warn-'));
  writeFileSync(join(dir, 'broken.jsonl.zst'), 'not a zstd stream');
  const scan = scanSources({ adapter: 'codex', source: dir });
  const warning = scan.warnings.find((w) => w.file === 'broken.jsonl.zst');
  assert.ok(warning, 'expected a warning for the skipped archive');
  assert.match(warning.reason, /^zstd-/);
  assert.match(warning.message, /未纳入统计/);
});

test('desktop export contains aggregate fields only', () => {
  const result = analyze(fixtureRecords(), pricing);
  const meta = { files: 3, sources: 'Claude Code · Codex', since: null };
  const report = buildSafeReport(result, meta);
  assert.equal(report.schema, 'costscope.report.v1');
  assert.equal('byProject' in report, false);
  assert.equal('topRequests' in report, false);
  assert.equal(report.requests, 3);

  const json = serializeSafeReport(result, meta, 'json');
  const svg = serializeSafeReport(result, meta, 'svg');
  for (const secret of ['fixture-req-1', 'fixture-req-2', 'fixture-req-c', 'fixture-session-c', '/fixture/project-b', 'project-a']) {
    assert.equal(json.includes(secret), false, `JSON leaked ${secret}`);
    assert.equal(svg.includes(secret), false, `SVG leaked ${secret}`);
  }
  assert.throws(() => serializeSafeReport(result, meta, 'pdf'), /unsupported report format/);
});
