// Pricing table (USD per million tokens). Editable via --prices JSON.
// Defaults reflect published Anthropic pricing; override for accuracy/other vendors.

export const DEFAULT_PRICING = {
  // modelPrefix: { input, cacheWrite, cacheRead, output }
  'claude-opus-5': { input: 5, cacheWrite: 6.25, cacheRead: 0.5, output: 25 },
  'claude-opus-4': { input: 15, cacheWrite: 18.75, cacheRead: 1.5, output: 75 },
  'claude-sonnet-4': { input: 3, cacheWrite: 3.75, cacheRead: 0.3, output: 15 },
  'claude-sonnet': { input: 3, cacheWrite: 3.75, cacheRead: 0.3, output: 15 },
  'claude-haiku': { input: 0.8, cacheWrite: 1, cacheRead: 0.08, output: 4 },
  'gpt-6': { input: 2.5, cacheWrite: 3, cacheRead: 0.25, output: 15 },
  'gpt-5': { input: 1.25, cacheWrite: 1.5, cacheRead: 0.125, output: 10 },
  'gpt-4': { input: 2.5, cacheWrite: 3, cacheRead: 0.25, output: 10 },
  'gemini': { input: 1.25, cacheWrite: 1.5, cacheRead: 0.125, output: 10 },
  // Kimi Code (published API rates, USD per 1M tokens)
  'kimi-code/k3': { input: 0.6, cacheWrite: 1, cacheRead: 0.1, output: 2.5 },
  'kimi-code/kimi-for-coding': { input: 0.6, cacheWrite: 1, cacheRead: 0.1, output: 2.5 },
};

export const RATE_FIELDS = ['input', 'cacheWrite', 'cacheRead', 'output'];

function validRate(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0;
}

export function ratesValid(rates) {
  return Boolean(rates) && typeof rates === 'object' && RATE_FIELDS.every((f) => validRate(rates[f]));
}

/**
 * Validate custom price overrides once, for both CLI and desktop.
 * An incomplete entry is skipped (never partially merged) and reported so the
 * model is treated as unestimable instead of producing NaN.
 */
export function mergePricing(base = DEFAULT_PRICING, overrides = {}) {
  const pricing = { ...base };
  const issues = [];
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
    return { pricing, issues: [{ model: 'prices.json', reason: 'invalid-root', missing: [...RATE_FIELDS] }] };
  }
  for (const [model, raw] of Object.entries(overrides)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      issues.push({ model, reason: 'invalid-shape', missing: [...RATE_FIELDS] });
      continue;
    }
    const missing = RATE_FIELDS.filter((f) => !validRate(raw[f]));
    if (missing.length) {
      issues.push({ model, reason: 'incomplete-rates', missing });
      continue;
    }
    pricing[model] = Object.fromEntries(RATE_FIELDS.map((f) => [f, Number(raw[f])]));
  }
  return { pricing, issues };
}

export function matchPricing(model, pricing = DEFAULT_PRICING) {
  if (!model) return null;
  const lower = String(model).toLowerCase();
  if (ratesValid(pricing[lower])) return pricing[lower];
  const keys = Object.keys(pricing).filter((k) => ratesValid(pricing[k])).sort((a, b) => b.length - a.length);
  const hit = keys.find((k) => lower.startsWith(k.toLowerCase()));
  return hit ? pricing[hit] : null;
}

export function costOf(usage, rates) {
  if (!ratesValid(rates)) return null;
  // Accept both raw Anthropic usage shape and normalized record shape.
  const input = Number(usage.input ?? usage.input_tokens ?? 0);
  const cacheWrite = Number(usage.cacheWrite ?? usage.cache_creation_input_tokens ?? 0);
  const cacheRead = Number(usage.cacheRead ?? usage.cache_read_input_tokens ?? 0);
  const output = Number(usage.output ?? usage.output_tokens ?? 0);
  return (
    (input / 1e6) * rates.input +
    (cacheWrite / 1e6) * rates.cacheWrite +
    (cacheRead / 1e6) * rates.cacheRead +
    (output / 1e6) * rates.output
  );
}
