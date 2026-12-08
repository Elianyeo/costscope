import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { convertUsd, formatMoney, localeOptions, resolveLocale, t } from '../src/locale.js';
import { render } from '../src/report.js';
import { shareCard } from '../src/share.js';
import { buildSafeReport, serializeSafeReport } from '../src/export.js';

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, '..', 'bin', 'costscope.js');
const claudeRoot = join(here, 'fixtures', 'claude');
const prices = join(here, 'fixtures', 'prices.json');

const result = {
  requests: 42,
  totalCost: 100.5,
  cacheHitRate: 0.95,
  totals: { input: 100, cacheWrite: 20, cacheRead: 900, output: 50, thinking: 5 },
  byModel: [{ key: 'claude-opus-5', requests: 42, cost: 100.5, input: 100, cacheWrite: 20, cacheRead: 900, output: 50 }],
  byProject: [],
  byDay: [{ day: '2026-12-01' }],
  topRequests: [],
  unpricedModels: [],
};

test('locale maps one-to-one to currency', () => {
  assert.equal(resolveLocale('zh-CN').currency, 'CNY');
  assert.equal(resolveLocale('en-US').currency, 'USD');
  assert.equal(resolveLocale('ja-JP').currency, 'JPY');
  assert.equal(resolveLocale('zh-TW').currency, 'TWD');
  assert.equal(resolveLocale('ko-KR').currency, 'KRW');
  assert.equal(resolveLocale('fr-FR').currency, 'EUR');
  assert.equal(resolveLocale('vi-VN').currency, 'VND');
  assert.equal(resolveLocale('id-ID').currency, 'IDR');
  assert.equal(resolveLocale('unknown').code, 'zh-CN');
  assert.deepEqual(localeOptions().map((o) => o.currency), [
    'CNY', 'TWD', 'USD', 'JPY', 'KRW', 'EUR', 'EUR', 'EUR', 'EUR', 'EUR', 'VND', 'IDR',
  ]);
});

test('money formatting uses the paired currency and fixed offline FX', () => {
  assert.equal(formatMoney(100, 'en-US'), '$100.00');
  assert.equal(formatMoney(100, 'zh-CN'), '¥720.00');
  assert.match(formatMoney(100, 'ja-JP'), /15,000/);
  assert.doesNotMatch(formatMoney(100.5, 'ko-KR'), /\./);
  assert.match(formatMoney(100.5, 'vi-VN'), /2\.512\.500/);
  assert.equal(convertUsd(10, 'zh-CN'), 72);
  assert.equal(convertUsd(10, 'id-ID'), 160000);
  assert.equal(convertUsd(10, 'en-US'), 10);
  assert.equal(t('en-US', 'totalSpend'), 'TOTAL SPEND');
  assert.equal(t('zh-CN', 'totalSpend'), '总花费');
});

test('terminal dashboard and share card render in the selected language', () => {
  const zh = render(result, { color: false, locale: 'zh-CN' });
  assert.match(zh, /总花费/);
  assert.match(zh, /¥723\.60/);
  assert.match(zh, /估算/);
  const en = render(result, { color: false, locale: 'en-US' });
  assert.match(en, /TOTAL SPEND/);
  assert.match(en, /\$100\.50/);
  assert.match(en, /estimated/);
  const card = shareCard(result, { color: false, locale: 'ja-JP' });
  assert.match(card, /合計費用/);
  assert.match(card, /15,075/);
});

test('CLI --locale controls language and currency while USD stays canonical', () => {
  for (const [locale, currency, rate] of [
    ['zh-CN', 'CNY', 7.2], ['zh-TW', 'TWD', 32.5], ['en-US', 'USD', 1],
    ['ko-KR', 'KRW', 1350], ['fr-FR', 'EUR', 0.92], ['id-ID', 'IDR', 16000],
  ]) {
    const run = spawnSync(process.execPath, [
      cli, '--adapter', 'claude', '--source', claudeRoot, '--prices', prices,
      '--locale', locale, '--json',
    ], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const r = JSON.parse(run.stdout);
    assert.equal(r.locale, locale);
    assert.equal(r.currency, currency);
    assert.equal(r.fxRate, rate);
    assert.ok(Math.abs(r.totalCostInCurrency - r.totalCost * rate) < 1e-9);
    assert.equal(typeof r.totalCost, 'number');
  }
  const help = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' });
  assert.match(help.stdout, /--locale <name>/);
});

test('safe report carries locale without leaking source paths', () => {
  const meta = { files: 2, sources: 'Claude Code', locale: 'zh-CN' };
  const report = buildSafeReport(result, meta);
  assert.equal(report.locale, 'zh-CN');
  assert.equal(report.currency, 'CNY');
  assert.ok(Math.abs(report.totalCost - 100.5 * 7.2) < 1e-9);
  assert.ok(Math.abs(report.totalCostUsd - 100.5) < 1e-9);
  const svg = serializeSafeReport(result, meta, 'svg');
  assert.match(svg, /合計|我的 AI|TOTAL/);
  assert.equal(svg.includes(claudeRoot), false);
});
