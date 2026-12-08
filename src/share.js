// Share card: aggregate numbers only, no project names / session IDs / paths.
// Safe to paste anywhere.

import { formatMoney, resolveLocale, t } from './locale.js';

export function shareCard(result, { files = 0, color = true, locale = 'zh-CN' } = {}) {
  const loc = resolveLocale(locale);
  const s = (key) => t(loc, key);
  const p = color
    ? { dim: '\x1b[2m', bold: '\x1b[1m', cyan: '\x1b[36m', green: '\x1b[32m', reset: '\x1b[0m' }
    : nullify();
  const money = (n) => formatMoney(n, loc);
  const days = result.byDay.length;
  const topModel = result.byModel[0]?.key ?? '—';
  const topShare = result.byModel[0] && result.totalCost > 0
    ? Math.round((result.byModel[0].cost / result.totalCost) * 100) : 0;

  if (!color) {
    const W = 42;
    const row = (text) => {
      const width = [...text].reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e80 ? 2 : 1), 0);
      return '│' + text + ' '.repeat(Math.max(0, W - width)) + '│';
    };
    const line = (ch) => ch.repeat(W + 2);
    return [
      '',
      '┌' + line('─') + '┐',
      row(`  ${s('title')} · costscope`),
      '├' + line('─') + '┤',
      row(''),
      row(`   ${s('totalSpend')}   ${money(result.totalCost).padStart(14)}`),
      row(`   ${s('requests')}   ${String(result.requests).padStart(14)}`),
      row(`   ${s('sessions')}   ${String(files).padStart(14)}`),
      row(`   ${s('days')}   ${String(days).padStart(14)}`),
      row(`   ${s('cacheHit')}   ${((result.cacheHitRate * 100).toFixed(1) + '%').padStart(14)}`),
      row(''),
      row(`   ${s('topModel')}: ${topModel.slice(0, 18)}`),
      row(`   ${s('topShare')}: ${topShare + '%'}`),
      row(''),
      '└' + line('─') + '┘',
      '',
      `  ${s('footer')} · npx costscope`,
      '',
    ].join('\n');
  }

  const lines = [
    '',
    `${p.bold}${p.cyan}┌──────────────────────────────────────────┐${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}  ${p.bold}${s('title')}${p.reset}${p.dim} · costscope${p.reset}                  ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}├──────────────────────────────────────────┤${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}                                          ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}   ${s('totalSpend')}  ${p.bold}${p.green}${money(result.totalCost).padStart(14)}${p.reset}             ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}   ${s('requests')}  ${String(result.requests).padStart(14)}             ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}   ${s('sessions')}  ${String(files).padStart(14)}             ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}   ${s('days')}  ${String(days).padStart(14)}             ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}   ${s('cacheHit')}  ${((result.cacheHitRate * 100).toFixed(1) + '%').padStart(10)}             ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}                                          ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}   ${p.dim}${s('topModel')}: ${topModel.slice(0, 18).padEnd(18)}${p.reset}  ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}   ${p.dim}${s('topShare')}: ${(topShare + '%').padStart(20)}${p.reset}  ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}│${p.reset}                                          ${p.bold}${p.cyan}│${p.reset}`,
    `${p.bold}${p.cyan}└──────────────────────────────────────────┘${p.reset}`,
    '',
    `${p.dim}  ${s('footer')} · npx costscope${p.reset}`,
    '',
  ];
  return lines.join('\n');
}

function nullify(obj = {}) {
  const out = {};
  for (const k of Object.keys(obj)) out[k] = '';
  return out;
}
