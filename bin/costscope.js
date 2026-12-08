#!/usr/bin/env node
// costscope — local-only AI coding cost microscope.

import { parseArgs } from 'node:util';
import { writeFileSync, existsSync } from 'node:fs';

import { SOURCES, detectSources } from '../src/adapters.js';
import { loadPricingFile } from '../src/node/pricing-load.js';
import { scanSources } from '../src/node/scan.js';
import { DEFAULT_PRICING } from '../src/pricing.js';
import { analyze } from '../src/analyze.js';
import { render } from '../src/report.js';
import { shareCard } from '../src/share.js';
import { shareSvg } from '../src/share-svg.js';
import { updatePrices, PRICES_URL, CACHE_PATH } from '../src/pricing-update.js';
import { convertUsd, localeOptions, resolveLocale, t } from '../src/locale.js';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    source: { type: 'string' },
    adapter: { type: 'string', default: 'auto' },
    locale: { type: 'string', default: 'zh-CN' },
    prices: { type: 'string' },
    since: { type: 'string' },
    json: { type: 'boolean', default: false },
    share: { type: 'boolean', default: false },
    svg: { type: 'boolean', default: false },
    out: { type: 'string' },
    'no-color': { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h' },
  },
});

const loc = resolveLocale(values.locale);
const s = (key, vars) => t(loc, key, vars);
const cmd = positionals[0] ?? 'run';

if (cmd === 'sources') {
  const detected = detectSources();
  console.log('Detected sources on this machine:');
  for (const s of detected) console.log(`  ${s.key.padEnd(12)} ${s.label}`);
  console.log(`\nNot detected: ${Object.keys(SOURCES).filter((k) => !detected.some((d) => d.key === k)).join(', ') || 'none'}`);
  process.exit(0);
}

if (values.help || cmd === 'help') {
  console.log(`costscope — see what your AI coding agents cost

Usage:
  costscope [options]           auto-detect all local sources (default)
  costscope sources             list detected agent sources
  costscope update-prices       fetch latest pricing (requires network, opt-in)

Options:
  --adapter <name>  auto | ${Object.keys(SOURCES).join(' | ')}  (default auto)
  --locale <name>   ${localeOptions().map((o) => `${o.code} (${o.currency})`).join(', ')}  (default zh-CN)
  --source <dir>    override transcript root (single adapter only)
  --prices <file>   custom pricing JSON (USD per 1M tokens)
  --since <date>    ISO date, e.g. 2026-12-01
  --share           print a privacy-safe share card (no paths / projects)
  --svg             with --share: emit an SVG image instead of text
  --out <file>      with --share --svg: write the image to a file
  --json            machine-readable output
  --no-color        disable ANSI colors
  -h, --help        show this help

Scanning is local-only. Network is used ONLY by update-prices.
Locale selects the display language and currency; analysis stays canonical in USD.
FX rates are fixed offline references; see README for the rate table.`);
  process.exit(0);
}

if (cmd === 'update-prices') {
  try {
    const r = await updatePrices({ url: values.source || PRICES_URL, out: values.prices || CACHE_PATH });
    console.log(`Updated ${r.count} models → ${r.out}`);
    console.log('Use with: costscope --prices ' + r.out);
    process.exit(0);
  } catch (e) {
    console.error(`price update failed: ${e.message}`);
    process.exit(2);
  }
}

if (cmd !== 'run') {
  console.error(`unknown command: ${cmd}`);
  process.exit(2);
}

let pricing = { ...DEFAULT_PRICING };
let pricingIssues = [];
const priceFile = values.prices ?? (existsSync(CACHE_PATH) ? CACHE_PATH : null);
if (priceFile) {
  try {
    const loaded = loadPricingFile(priceFile, { strict: true });
    pricing = loaded.pricing;
    pricingIssues = loaded.issues;
  } catch (e) {
    console.error(`failed to load prices: ${e.message}`);
    process.exit(2);
  }
}
for (const issue of pricingIssues) {
  const missing = issue.missing.length ? ` (${s('missingPrice')}: ${issue.missing.join(', ')})` : '';
  console.error(`warning: ${issue.model} — ${issue.reason}: ${s('unestimable')}${missing}`);
}

let scan;
try {
  scan = scanSources({ adapter: values.adapter, source: values.source ?? null });
} catch (e) {
  console.error(e.message);
  process.exit(2);
}

const { files, records, sourceLabel, sourcePath, activeAdapters, warnings } = scan;
for (const w of warnings) console.error(`warning: ${w.file} — ${w.message}`);

if (!records.length) {
  console.error(`No billable requests found (adapter: ${values.adapter})`);
  process.exit(1);
}

const result = analyze(records, pricing, { since: values.since ?? null });
const useColor = !values['no-color'] && process.stdout.isTTY;

if (values.json) {
  console.log(JSON.stringify({
    adapter: values.adapter,
    sources: activeAdapters,
    source: sourcePath,
    ...result,
    pricingIssues,
    locale: loc.code,
    currency: loc.currency,
    fxRate: loc.rate,
    totalCostInCurrency: convertUsd(result.totalCost, loc),
  }, null, 2));
} else if (values.share) {
  if (values.svg) {
    const svg = shareSvg(result, { files: files.length, adapter: sourceLabel, locale: loc });
    if (values.out) {
      writeFileSync(values.out, svg, 'utf8');
      console.error(`wrote ${values.out}`);
    } else {
      process.stdout.write(svg);
    }
  } else {
    console.log(shareCard(result, { files: files.length, color: useColor, locale: loc }));
  }
} else {
  console.log(render(result, {
    color: useColor, files: files.length, source: sourceLabel + ' · ' + sourcePath,
    pricingIssues, locale: loc,
  }));
}
