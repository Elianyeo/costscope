// Explicit, opt-in price update. Never called automatically.
// Fetches a public pricing dataset and maps it to costscope's format.

import { writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const PRICES_URL = 'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json';
export const CACHE_PATH = join(homedir(), '.costscope', 'prices.json');

export async function updatePrices({ url = PRICES_URL, out = CACHE_PATH, signal } = {}) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`pricing fetch failed: HTTP ${res.status}`);
  const raw = await res.json();

  const mapped = {};
  for (const [key, entry] of Object.entries(raw)) {
    const model = key.toLowerCase();
    // Only keep entries with usable per-token pricing.
    const input = num(entry.input_cost_per_token);
    const output = num(entry.output_cost_per_token);
    if (!input && !output) continue;
    const cacheRead = num(entry.cached_input_cost_per_token) || input * 0.1;
    mapped[model] = {
      input: round(input * 1e6),
      output: round(output * 1e6),
      cacheRead: round(cacheRead * 1e6),
      cacheWrite: round((num(entry.cache_creation_input_token_cost) || input * 1.25) * 1e6),
    };
  }

  if (!Object.keys(mapped).length) throw new Error('no usable pricing rows found');
  writeFileSync(out, JSON.stringify(mapped, null, 2) + '\n', 'utf8');
  return { count: Object.keys(mapped).length, out };
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function round(n) {
  return Math.round(n * 1e4) / 1e4;
}
