import { parentPort, workerData } from 'node:worker_threads';

import { analyze } from '../../src/analyze.js';
import { CACHE_PATH } from '../../src/pricing-update.js';
import { resolveLocale } from '../../src/locale.js';
import { loadPricingFile } from '../../src/node/pricing-load.js';
import { scanSources } from '../../src/node/scan.js';
import type { ScanOptions, ScanResponse } from '../src/types.js';

try {
  const options = ((workerData as { options?: ScanOptions } | null)?.options ?? {}) as ScanOptions;
  const loc = resolveLocale(options.locale || 'zh-CN');
  const scan = scanSources({ adapter: options.adapter || 'auto', source: options.source || null });
  const { pricing, issues } = loadPricingFile(CACHE_PATH);
  const result = analyze(scan.records, pricing, { since: options.since || null });

  const response: ScanResponse = {
    result: result as unknown as ScanResponse['result'],
    meta: {
      files: scan.files.length,
      sources: scan.sourceLabel,
      adapter: options.adapter || 'auto',
      since: options.since || null,
      locale: loc.code,
      currency: loc.currency,
      fxRate: loc.rate,
      warnings: scan.warnings,
      sourceStatus: scan.sourceStatus,
      pricingIssues: issues,
    },
  };
  parentPort?.postMessage(response);
} catch (e) {
  parentPort?.postMessage({ error: e instanceof Error ? e.message : String(e) });
}
