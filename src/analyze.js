// Aggregate usage records into the views that make a good "bill" dashboard.

import { matchPricing, costOf } from './pricing.js';

/**
 * @param {object[]} records
 * @param {Record<string, object>} pricing
 * @param {{since?: string | null}} [options]
 */
export function analyze(records, pricing, { since = null } = {}) {
  const filtered = since ? records.filter((r) => r.timestamp && r.timestamp >= since) : records;

  let totalCost = 0;
  const totals = { input: 0, cacheWrite: 0, cacheRead: 0, output: 0, thinking: 0 };
  const byModel = new Map();
  const byProject = new Map();
  const byDay = new Map();
  const priced = [];

  for (const r of filtered) {
    const rates = matchPricing(r.model, pricing);
    const cost = costOf(r, rates);
    if (cost != null) totalCost += cost;

    totals.input += r.input;
    totals.cacheWrite += r.cacheWrite;
    totals.cacheRead += r.cacheRead;
    totals.output += r.output;
    totals.thinking += r.thinking;

    bump(byModel, r.model, r, cost);
    bump(byProject, r.project, r, cost);

    if (r.timestamp) {
      const day = r.timestamp.slice(0, 10);
      bump(byDay, day, r, cost);
    }
    priced.push({ ...r, cost });
  }

  return {
    requests: filtered.length,
    totalCost,
    totals,
    // Fresh input = non-cached input + cache writes. Cache hit = cached / all input.
    cacheHitRate: totals.cacheRead + totals.input + totals.cacheWrite > 0
      ? totals.cacheRead / (totals.cacheRead + totals.input + totals.cacheWrite) : 0,
    byModel: rank(byModel),
    byProject: rank(byProject),
    byDay: [...byDay.entries()].map(([day, v]) => ({ day, ...v })).sort((a, b) => a.day.localeCompare(b.day)),
    topRequests: priced.filter((r) => r.cost != null).sort((a, b) => b.cost - a.cost).slice(0, 5),
    unpricedModels: [...new Set(priced.filter((r) => r.cost == null).map((r) => r.model))],
  };
}

function bump(map, key, r, cost) {
  if (!map.has(key)) map.set(key, { key, requests: 0, cost: 0, input: 0, cacheWrite: 0, cacheRead: 0, output: 0 });
  const e = map.get(key);
  e.requests += 1;
  e.cost += cost ?? 0;
  e.input += r.input;
  e.cacheWrite += r.cacheWrite;
  e.cacheRead += r.cacheRead;
  e.output += r.output;
}

function rank(map) {
  return [...map.values()].sort((a, b) => b.cost - a.cost);
}
