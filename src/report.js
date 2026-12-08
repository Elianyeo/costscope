// Terminal dashboard. No external deps; ANSI colors auto-disabled when piped.

import { formatMoney, resolveLocale, t } from './locale.js';

const C = {
  reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
  cyan: '\x1b[36m', green: '\x1b[32m', yellow: '\x1b[33m',
  red: '\x1b[31m', magenta: '\x1b[35m', blue: '\x1b[34m',
};

export function render(result, {
  color = true, files = 0, source = '', pricingIssues = [], locale = 'zh-CN',
} = {}) {
  const p = color ? C : nullify(C);
  const loc = resolveLocale(locale);
  const s = (key, vars) => t(loc, key, vars);
  const money = (n) => formatMoney(n, loc);
  const lines = [];
  const pct = (n) => `${(n * 100).toFixed(1)}%`;
  const fmt = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n);

  lines.push('');
  lines.push(`${p.bold}${p.cyan}  costscope${p.reset}  ${p.dim}${s('subtitle')}${p.reset}`);
  lines.push(`${p.dim}  ${'─'.repeat(58)}${p.reset}`);
  lines.push(`  ${p.dim}${s('source')}${p.reset}   ${source || 'local transcripts'}`);
  lines.push(`  ${p.dim}${s('scanned')}${p.reset}  ${files} ${s('sessions')} · ${fmt(result.requests)} ${s('billableRequests')}`);
  lines.push('');

  const t0 = result.totals;
  const totalIn = t0.input + t0.cacheWrite + t0.cacheRead;
  lines.push(`  ${p.bold}${s('totalSpend')}${p.reset}  ${p.bold}${p.green}${money(result.totalCost)}${p.reset} ${p.dim}(${loc.currency} · ${s('estimated')})${p.reset}`);
  lines.push('');
  lines.push(`  ${p.dim}${s('input')}${p.reset}       ${fmt(t0.input).padStart(8)} tok   ${bar(t0.input, totalIn, p.dim)}`);
  lines.push(`  ${p.dim}${s('cacheWrite')}${p.reset} ${fmt(t0.cacheWrite).padStart(8)} tok   ${bar(t0.cacheWrite, totalIn, p.yellow)}`);
  lines.push(`  ${p.dim}${s('cacheRead')}${p.reset}  ${fmt(t0.cacheRead).padStart(8)} tok   ${bar(t0.cacheRead, totalIn, p.cyan)}`);
  lines.push(`  ${p.dim}${s('output')}${p.reset}      ${fmt(t0.output).padStart(8)} tok   ${bar(t0.output, totalIn, p.magenta)}`);
  lines.push(`  ${p.dim}${s('cacheHit')}${p.reset}    ${pct(result.cacheHitRate).padStart(8)}         ${p.dim}(${s('higherCheaper')})${p.reset}`);
  lines.push('');

  if (result.byModel.length) {
    lines.push(`  ${p.bold}${s('byModel')}${p.reset}`);
    lines.push(`  ${p.dim}${s('model').padEnd(24)}${s('req').padStart(6)}${s('tokens').padStart(10)}${s('cost').padStart(11)}${p.reset}`);
    for (const m of result.byModel.slice(0, 8)) {
      const tok = m.input + m.cacheWrite + m.cacheRead + m.output;
      lines.push(`  ${m.key.slice(0, 23).padEnd(24)}${String(m.requests).padStart(6)}${fmt(tok).padStart(10)}${p.yellow}${money(m.cost).padStart(11)}${p.reset}`);
    }
    lines.push('');
  }

  if (result.byProject.length) {
    lines.push(`  ${p.bold}${s('byProject')}${p.reset}`);
    for (const proj of result.byProject.slice(0, 6)) {
      const max = result.byProject[0].cost || 1;
      lines.push(`  ${proj.key.slice(0, 28).padEnd(30)} ${p.cyan}${money(proj.cost).padStart(9)}${p.reset}  ${bar(proj.cost, max, p.blue, 12)}`);
    }
    lines.push('');
  }

  if (result.topRequests.length) {
    lines.push(`  ${p.bold}${s('mostExpensive')}${p.reset}`);
    for (const r of result.topRequests) {
      const date = r.timestamp ? r.timestamp.slice(5, 16).replace('T', ' ') : '?';
      lines.push(`  ${p.dim}${date}${p.reset}  ${r.model.padEnd(22)} ${fmt(r.input + r.cacheWrite + r.cacheRead + r.output).padStart(8)} tok  ${p.red}${money(r.cost).padStart(8)}${p.reset}`);
    }
    lines.push('');
  }

  if (pricingIssues.length) {
    for (const issue of pricingIssues) {
      const missing = issue.missing.length ? ` (${issue.missing.join(', ')})` : '';
      lines.push(`  ${p.yellow}!${p.reset} ${p.dim}${s('missingPrice')} ${issue.model}${missing} — ${s('unestimable')}${p.reset}`);
    }
    lines.push('');
  }

  if (result.unpricedModels.length) {
    lines.push(`  ${p.yellow}!${p.reset} ${p.dim}${s('unestimableList')}: ${result.unpricedModels.join(', ')} — ${s('noPriceHint')}${p.reset}`);
    lines.push('');
  }

  lines.push(`  ${p.dim}${s('footer')}${p.reset}`);
  lines.push('');
  return lines.join('\n');
}

function bar(value, max, color, width = 16) {
  if (!max) return '';
  const filled = Math.max(0, Math.round((value / max) * width));
  if (!color) return '█'.repeat(filled) + '░'.repeat(width - filled);
  return `${color}${'█'.repeat(filled)}\x1b[90m${'░'.repeat(width - filled)}\x1b[0m`;
}

function nullify(obj = {}) {
  const out = {};
  for (const k of Object.keys(obj)) out[k] = '';
  return out;
}
