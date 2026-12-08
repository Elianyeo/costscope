// Shared price-file loader. The CLI uses strict mode; the desktop falls back
// to built-in rates with a visible warning. Both use the same validation.

import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { DEFAULT_PRICING, mergePricing } from '../pricing.js';

/**
 * @param {string | null | undefined} file
 * @param {{strict?: boolean, base?: object}} [options]
 */
export function loadPricingFile(file, { strict = false, base = DEFAULT_PRICING } = {}) {
  if (!file || !existsSync(file)) return { pricing: { ...base }, issues: [] };
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8'));
    return mergePricing(base, raw);
  } catch (e) {
    if (strict) throw e;
    return {
      pricing: { ...base },
      issues: [{ model: basename(file), reason: 'invalid-json', missing: [] }],
    };
  }
}
