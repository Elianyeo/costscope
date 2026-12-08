// Pure log parsers. Every function takes log text plus file metadata and
// returns normalized usage records:
// { sessionId, project, model, timestamp, requestId, input, cacheWrite, cacheRead, output, thinking }
//
// No filesystem, network or platform APIs live here. The CLI and the Electron
// main process both read files in the Node layer and call these same functions,
// so both clients produce identical numbers for identical logs.

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? (v instanceof Date ? v.getTime() : n) : 0;
}

function projectFromCwd(cwd) {
  return String(cwd ?? '').split(/[\\/]/).filter(Boolean).slice(-2).join('/') || 'unknown';
}

/** Claude Code: assistant messages carrying message.usage. */
export function parseClaudeText(text, { project = 'unknown', sessionId = 'unknown' } = {}) {
  const records = [];
  for (const line of String(text ?? '').split('\n')) {
    if (!line.trim()) continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    if (!obj || typeof obj !== 'object') continue;
    const msg = obj.message;
    if (!msg || msg.role !== 'assistant') continue;
    const usage = msg.usage;
    if (!usage || typeof usage !== 'object') continue;

    const input = num(usage.input_tokens);
    const cacheWrite = num(usage.cache_creation_input_tokens);
    const cacheRead = num(usage.cache_read_input_tokens);
    const output = num(usage.output_tokens);
    if (!input && !cacheWrite && !cacheRead && !output) continue;

    records.push({
      sessionId,
      project,
      model: msg.model ?? 'unknown',
      timestamp: obj.timestamp ?? null,
      requestId: obj.requestId ?? null,
      input,
      cacheWrite,
      cacheRead,
      output,
      thinking: num(usage.output_tokens_details?.thinking_tokens),
    });
  }
  return records;
}

/** Codex: token_usage_record events; cached input is split out of input tokens. */
export function parseCodexText(text, { sessionId = 'unknown' } = {}) {
  const records = [];
  let project = 'unknown';
  let model = 'codex-unknown';

  for (const line of String(text ?? '').split('\n')) {
    if (!line.trim()) continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    if (!obj || typeof obj !== 'object') continue;

    if (obj.type === 'session_meta') {
      const p = obj.payload ?? {};
      if (p.cwd) project = projectFromCwd(p.cwd);
      if (p.model_provider) model = p.model_provider === 'openai_http' ? 'gpt-codex' : p.model_provider;
      continue;
    }
    if (obj.type === 'turn_context') {
      const m = obj.payload?.model ?? obj.payload?.model_slug;
      if (m) model = m;
      continue;
    }
    if (obj.type !== 'token_usage_record') continue;

    const p = obj.payload ?? {};
    const u = p.usage ?? {};
    const input = num(u.input_tokens);
    const cached = num(u.cached_input_tokens);
    const cacheWrite = num(u.cache_write_input_tokens);
    const output = num(u.output_tokens);
    if (!input && !cached && !cacheWrite && !output) continue;

    records.push({
      sessionId: p.session_id ?? sessionId,
      project,
      model,
      timestamp: obj.timestamp ?? null,
      requestId: p.response_id ?? null,
      input: Math.max(0, input - cached),
      cacheWrite,
      cacheRead: cached,
      output,
      thinking: num(u.reasoning_output_tokens),
    });
  }
  return records;
}

/** Kimi Code: usage.record events inside wire.jsonl. */
export function parseKimiText(text, { sessionId = 'unknown' } = {}) {
  const records = [];
  for (const line of String(text ?? '').split('\n')) {
    if (!line.trim()) continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    if (!obj || typeof obj !== 'object') continue;
    if (obj.type !== 'usage.record') continue;

    const u = obj.usage ?? {};
    const input = num(u.inputOther);
    const cacheWrite = num(u.inputCacheCreation);
    const cacheRead = num(u.inputCacheRead);
    const output = num(u.output);
    if (!input && !cacheWrite && !cacheRead && !output) continue;

    const ms = num(obj.time);
    records.push({
      sessionId,
      project: String(sessionId).replace(/^wd_/, '').split('_')[0] || 'kimi',
      model: obj.model ?? 'kimi-unknown',
      timestamp: ms ? new Date(ms).toISOString() : null,
      requestId: null,
      input, cacheWrite, cacheRead, output, thinking: 0,
    });
  }
  return records;
}

/** WorkBuddy: generation spans with JSON-encoded toolOutput usage. */
export function parseWorkBuddyText(text, { sessionId = 'unknown' } = {}) {
  const records = [];
  for (const line of String(text ?? '').split('\n')) {
    if (!line.trim()) continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    if (!obj || typeof obj !== 'object') continue;
    if (obj.type !== 'span_end') continue;
    const span = obj.span ?? {};
    if (span.type !== 'generation' || !span.toolOutput) continue;

    let arr;
    try { arr = JSON.parse(span.toolOutput); } catch { continue; }
    if (!Array.isArray(arr)) continue;

    for (const item of arr) {
      const u = item?.usage;
      if (!u) continue;
      const total = num(u.prompt_tokens);
      const cached = num(u.prompt_tokens_details?.cached_tokens);
      const output = num(u.completion_tokens);
      const reasoning = num(u.completion_tokens_details?.reasoning_tokens);
      if (!total && !output) continue;
      records.push({
        sessionId,
        project: 'workbuddy',
        model: item.model ?? 'wb-unknown',
        timestamp: span.startedAt ?? null,
        requestId: span.spanId ?? null,
        input: Math.max(0, total - cached),
        cacheWrite: 0,
        cacheRead: cached,
        output: Math.max(0, output - reasoning),
        thinking: reasoning,
      });
    }
  }
  return records;
}

/** Generic fallback for Antigravity / Qwen; never fabricates numbers. */
export function parseGenericText(text, { sessionId = 'unknown' } = {}) {
  const records = [];
  for (const line of String(text ?? '').split('\n')) {
    if (!line.trim()) continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    if (!obj || typeof obj !== 'object') continue;
    const u = obj.usage ?? obj.message?.usage ?? obj.payload?.usage;
    if (!u || typeof u !== 'object') continue;

    const input = num(u.input ?? u.input_tokens ?? u.prompt_tokens);
    const cacheWrite = num(u.cacheWrite ?? u.cache_creation_input_tokens ?? u.cache_creation_tokens);
    const cacheRead = num(u.cacheRead ?? u.cache_read_input_tokens ?? u.cached_tokens ?? u.cached_input_tokens);
    const output = num(u.output ?? u.output_tokens ?? u.completion_tokens);
    if (!input && !cacheWrite && !cacheRead && !output) continue;

    records.push({
      sessionId,
      project: obj.cwd ? projectFromCwd(obj.cwd) : 'unknown',
      model: obj.model ?? obj.message?.model ?? 'unknown',
      timestamp: obj.timestamp ?? obj.time ?? null,
      requestId: obj.requestId ?? obj.id ?? null,
      input: Math.max(0, input - cacheRead),
      cacheWrite,
      cacheRead,
      output,
      thinking: num(u.thinking ?? u.reasoning_tokens),
    });
  }
  return records;
}

const BY_SOURCE = {
  claude: parseClaudeText,
  codex: parseCodexText,
  kimi: parseKimiText,
  workbuddy: parseWorkBuddyText,
  antigravity: parseGenericText,
  qwen: parseGenericText,
};

/** Shared dispatcher used by both CLI and Electron after the Node layer reads a file. */
export function parseBySource(key, text, meta = {}) {
  const parser = BY_SOURCE[key];
  return parser ? parser(text, meta) : [];
}
