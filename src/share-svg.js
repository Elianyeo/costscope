// SVG share card. Aggregate numbers only — never project names, paths,
// session IDs, request IDs, or prompt text. Safe to publish anywhere.

import { formatMoney, resolveLocale, t } from './locale.js';

const W = 1200;
const H = 630;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[c]);
}

function tokens(n) {
  n = Number(n || 0);
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(Math.round(n));
}

function count(n) {
  n = Number(n || 0);
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(n);
}

export function shareSvg(result, {
  files = 0, adapter = 'Claude Code', locale = 'zh-CN',
} = {}) {
  const loc = resolveLocale(locale);
  const s = (key) => t(loc, key);
  const t0 = result.totals ?? {};
  const rows = [
    { label: s('input'), value: t0.input ?? 0, color: '#58a6ff' },
    { label: s('cacheWrite'), value: t0.cacheWrite ?? 0, color: '#d29922' },
    { label: s('cacheRead'), value: t0.cacheRead ?? 0, color: '#3fb950' },
    { label: s('output'), value: t0.output ?? 0, color: '#bc8cff' },
  ];
  const max = Math.max(1, ...rows.map((r) => r.value));
  const days = result.byDay?.length ?? 0;
  const topModel = result.byModel?.[0]?.key ?? '—';
  const hit = ((result.cacheHitRate ?? 0) * 100).toFixed(1) + '%';
  const spend = formatMoney(result.totalCost, loc);
  const req = count(result.requests);
  const sessions = count(files);

  const bars = rows.map((r, i) => {
    const y = 280 + i * 40;
    const filled = Math.max(4, Math.round((r.value / max) * 320));
    return `      <text x="40" y="${y}" fill="#8b949e">${esc(r.label)}</text>
      <text x="190" y="${y}" fill="#e6edf3">${tokens(r.value)} tok</text>
      <rect x="330" y="${y - 16}" width="320" height="16" rx="3" fill="#21262d"/>
      <rect x="330" y="${y - 16}" width="${filled}" height="16" rx="3" fill="${r.color}"/>`;
  }).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="costscope share card">
  <title>costscope — ${esc(s('title'))}</title>
  <desc>${esc(s('privateNote'))}</desc>
  <defs>
    <linearGradient id="csbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0d1117"/>
      <stop offset="1" stop-color="#161b22"/>
    </linearGradient>
    <linearGradient id="csaccent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#3fb950"/>
      <stop offset="1" stop-color="#58a6ff"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#csbg)"/>
  <g transform="translate(60,60)">
    <rect width="1080" height="510" rx="12" fill="#0b0f14" stroke="#30363d" stroke-width="1.5"/>
    <rect width="1080" height="44" rx="12" fill="#161b22"/>
    <rect y="32" width="1080" height="12" fill="#161b22"/>
    <circle cx="26" cy="22" r="7" fill="#ff5f57"/>
    <circle cx="50" cy="22" r="7" fill="#febc2e"/>
    <circle cx="74" cy="22" r="7" fill="#28c840"/>
    <text x="540" y="28" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="14" fill="#8b949e">costscope — ${esc(s('shareCard'))}</text>
    <g font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="20">
      <text x="40" y="92" fill="#58a6ff">${esc(loc.currency)}</text>
      <text x="120" y="92" fill="#e6edf3">costscope</text>
      <text x="250" y="92" fill="#8b949e">--share</text>
      <text x="360" y="92" fill="#3fb950">&#9608;</text>
      <text x="40" y="140" fill="#8b949e">${esc(s('scanned'))}</text>
      <text x="150" y="140" fill="#e6edf3">${esc(sessions)} ${esc(s('sessions'))} · ${esc(req)} ${esc(s('requests'))} · ${days} ${esc(s('days'))}</text>
      <rect x="40" y="170" width="1000" height="1" fill="#30363d"/>
      <text x="40" y="220" fill="#8b949e">${esc(s('totalSpend'))}</text>
      <text x="240" y="228" font-size="46" font-weight="700" fill="url(#csaccent)">${esc(spend)}</text>
${bars}
      <rect x="40" y="434" width="1000" height="1" fill="#30363d"/>
      <text x="40" y="472" fill="#8b949e">${esc(s('cacheHit'))}</text>
      <text x="190" y="472" font-weight="700" fill="#3fb950">${esc(hit)}</text>
      <text x="330" y="472" fill="#8b949e">${esc(s('topModel'))}</text>
      <text x="500" y="472" fill="#e6edf3">${esc(String(topModel).slice(0, 24))}</text>
      <text x="40" y="502" fill="#6e7681" font-size="15">${esc(s('privateNote'))} · ${esc(s('estimated'))}</text>
    </g>
  </g>
  <g transform="translate(60,592)">
    <text font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="15" fill="#6e7681">costscope · local-only · ${esc(adapter)}</text>
    <text x="1020" text-anchor="end" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="15" fill="#6e7681">npx costscope</text>
  </g>
</svg>
`;
}
