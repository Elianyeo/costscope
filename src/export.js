// Privacy-safe report export shared by the desktop app and (optionally) CLI.
// Only aggregate fields are whitelisted: no project names, local paths,
// session IDs, request IDs or raw log lines. Money is converted for display
// from the canonical USD analysis.

import { convertUsd, resolveLocale } from './locale.js';
import { shareSvg } from './share-svg.js';

export const SAFE_REPORT_SCHEMA = 'costscope.report.v1';

export function buildSafeReport(result, {
  files = 0,
  sources = '',
  since = null,
  pricingIssues = [],
  locale = 'zh-CN',
  generatedAt = new Date().toISOString(),
} = {}) {
  const loc = resolveLocale(locale);
  return {
    schema: SAFE_REPORT_SCHEMA,
    generatedAt,
    locale: loc.code,
    currency: loc.currency,
    fxRate: loc.rate,
    sources: String(sources ?? ''),
    since: since ?? null,
    files: Number(files) || 0,
    requests: result.requests ?? 0,
    totalCostUsd: result.totalCost ?? 0,
    totalCost: convertUsd(result.totalCost, loc),
    totals: {
      input: result.totals?.input ?? 0,
      cacheWrite: result.totals?.cacheWrite ?? 0,
      cacheRead: result.totals?.cacheRead ?? 0,
      output: result.totals?.output ?? 0,
      thinking: result.totals?.thinking ?? 0,
    },
    cacheHitRate: result.cacheHitRate ?? 0,
    byModel: (result.byModel ?? []).map((m) => ({
      key: m.key,
      requests: m.requests ?? 0,
      costUsd: m.cost ?? 0,
      cost: convertUsd(m.cost, loc),
      input: m.input ?? 0,
      cacheWrite: m.cacheWrite ?? 0,
      cacheRead: m.cacheRead ?? 0,
      output: m.output ?? 0,
    })),
    byDay: (result.byDay ?? []).map((d) => ({
      day: d.day,
      requests: d.requests ?? 0,
      costUsd: d.cost ?? 0,
      cost: convertUsd(d.cost, loc),
      input: d.input ?? 0,
      cacheWrite: d.cacheWrite ?? 0,
      cacheRead: d.cacheRead ?? 0,
      output: d.output ?? 0,
    })),
    unpricedModels: [...(result.unpricedModels ?? [])],
    pricingIssues: pricingIssues.map((i) => ({
      model: i.model,
      reason: i.reason,
      missing: [...(i.missing ?? [])],
    })),
  };
}

export function serializeSafeReport(result, meta = {}, format = 'json') {
  if (format === 'json') return JSON.stringify(buildSafeReport(result, meta), null, 2) + '\n';
  if (format === 'svg') {
    return shareSvg(result, {
      files: meta.files ?? 0,
      adapter: meta.sources || 'costscope',
      locale: meta.locale ?? 'zh-CN',
    });
  }
  throw new Error(`unsupported report format: ${format}`);
}
