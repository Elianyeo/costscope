import { useEffect, useState } from 'react';
import { formatMoney, localeOptions, resolveLocale, t } from '../../src/locale.js';
import type { ScanResponse, SourceInfo } from './types';

function compact(n: number) {
  const v = Number(n || 0);
  if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
  return String(Math.round(v));
}

export default function App() {
  const api = window.costscope;
  const [sources, setSources] = useState<SourceInfo[]>([]);
  const [adapter, setAdapter] = useState('auto');
  const [locale, setLocale] = useState(() => localStorage.getItem('costscope.locale') || 'zh-CN');
  const [directory, setDirectory] = useState('');
  const [since, setSince] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [data, setData] = useState<ScanResponse | null>(null);
  const [version, setVersion] = useState('');

  const loc = resolveLocale(locale);
  const s = (key: string, vars?: Record<string, unknown>) => t(loc, key, vars);
  const money = (n: number) => formatMoney(n, loc);

  useEffect(() => {
    localStorage.setItem('costscope.locale', locale);
  }, [locale]);

  useEffect(() => {
    api.sources().then(setSources).catch((e: unknown) => setError(String(e)));
    api.version().then(setVersion).catch(() => setVersion(''));
  }, [api]);

  async function scan(options: { adapter: string; source: string | null }) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setData(await api.scan({
        adapter: options.adapter, source: options.source, since: since || null, locale,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setData(null);
    } finally {
      setBusy(false);
    }
  }

  async function pickDirectory() {
    try {
      const picked = await api.selectDirectory();
      if (picked) {
        setDirectory(picked);
        setNotice(s('selectedDir'));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function exportReport(format: 'json' | 'svg') {
    setError('');
    try {
      const path = await api.exportReport(format);
      if (path) setNotice(`${s('exported')}${path}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  const result = data?.result;
  const meta = data?.meta;
  const tokenRows = [
    { label: s('input'), value: result?.totals.input ?? 0, color: 'var(--blue)' },
    { label: s('cacheWrite'), value: result?.totals.cacheWrite ?? 0, color: 'var(--yellow)' },
    { label: s('cacheRead'), value: result?.totals.cacheRead ?? 0, color: 'var(--green)' },
    { label: s('output'), value: result?.totals.output ?? 0, color: 'var(--purple)' },
  ];
  const tokenMax = Math.max(1, ...tokenRows.map((r) => r.value));

  return (
    <div className="shell">
      <div className="window">
        <div className="titlebar">
          <span className="dot r" /><span className="dot y" /><span className="dot g" />
          <span className="title">costscope — {s('subtitle')} {version && `v${version}`}</span>
        </div>

        <div className="body">
          <div className="command"><span className="cmd">$</span> costscope<span className="flag"> --desktop</span><span className="cursor" /></div>

          <div className="controls">
            <label>
              {s('language')}
              <select value={locale} onChange={(e) => setLocale(e.target.value)} disabled={busy}>
                {localeOptions().map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}
              </select>
            </label>
            <label>
              {s('source')}
              <select value={adapter} onChange={(e) => setAdapter(e.target.value)} disabled={busy}>
                <option value="auto">{s('auto')}</option>
                {sources.map((src) => <option key={src.key} value={src.key}>{src.label}</option>)}
              </select>
            </label>
            <label>
              {s('since')}
              <input type="date" value={since} onChange={(e) => setSince(e.target.value)} disabled={busy} />
            </label>
            <button onClick={() => scan({ adapter, source: null })} disabled={busy}>
              {busy ? s('scanning') : s('scanLocal')}
            </button>
            <button className="secondary" onClick={pickDirectory} disabled={busy}>{s('pickDirectory')}</button>
            <button className="secondary" onClick={() => scan({ adapter, source: directory || null })} disabled={busy || !directory}>
              {s('scanDirectory')}
            </button>
            <button className="secondary" onClick={() => exportReport('json')} disabled={!result}>{s('exportJson')}</button>
            <button className="secondary" onClick={() => exportReport('svg')} disabled={!result}>{s('exportSvg')}</button>
          </div>

          {directory && <div className="path">{s('directory')}：{directory}</div>}
          {error && <div className="alert error">{error}</div>}
          {notice && <div className="alert">{notice}</div>}

          {meta?.warnings.map((w, i) => (
            <div className="alert warn" key={`warning-${w.file}-${i}`}>{w.file} — {w.message}</div>
          ))}

          {meta?.sourceStatus
            .filter((st) => st.state === 'no-files' || st.state === 'empty' || st.state === 'read-error')
            .map((st) => (
              <div className="alert warn" key={`status-${st.key}`}>
                {st.label}：{st.state === 'no-files'
                  ? s('noFiles') : st.state === 'empty' ? s('empty') : s('readError')}
              </div>
            ))}

          {meta?.pricingIssues.map((issue, i) => (
            <div className="alert warn" key={`price-${i}`}>
              {issue.model} {s('missingPrice')}: {issue.missing.join('、')} — {s('unestimable')}
            </div>
          ))}

          {result && (
            <>
              <hr />
              <div className="scanned">
                {s('scanned')} {meta?.files ?? 0} {s('sessions')} · {result.requests} {s('billableRequests')}
              </div>
              <div className="total-label">{s('totalSpend')} · {meta?.currency ?? loc.currency} · {s('estimated')}</div>
              <div className="total">{money(result.totalCost)}</div>

              {tokenRows.map((row) => (
                <div className="metric" key={row.label}>
                  <span className="muted">{row.label}</span>
                  <span>{compact(row.value)} tok</span>
                  <div className="bar"><i style={{ width: `${Math.max(2, (row.value / tokenMax) * 100)}%`, background: row.color }} /></div>
                </div>
              ))}
              <div className="metric">
                <span className="muted">{s('cacheHit')}</span>
                <span className="green">{(result.cacheHitRate * 100).toFixed(1)}%</span>
                <span className="dim">{s('higherCheaper')}</span>
              </div>

              <div className="section-title">{s('byModel')}</div>
              <div className="table-row head">
                <span>{s('model')}</span><span>{s('req')}</span><span>{s('tokens')}</span><span>{s('cost')}</span>
              </div>
              {result.byModel.map((m) => (
                <div className="table-row" key={m.key}>
                  <span>{m.key}</span>
                  <span className="v">{m.requests}</span>
                  <span className="v">{compact(m.input + m.cacheWrite + m.cacheRead + m.output)}</span>
                  <span className="c">{result.unpricedModels.includes(m.key) ? 'n/a' : money(m.cost)}</span>
                </div>
              ))}

              {result.unpricedModels.length > 0 && (
                <div className="alert warn">
                  {s('unestimableList')}: {result.unpricedModels.join('、')}（{s('notIncluded')}）
                </div>
              )}
            </>
          )}

          <div className="foot">{s('footer')}</div>
        </div>
      </div>
    </div>
  );
}
