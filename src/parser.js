// Claude Code file discovery (Node layer) plus a compatible wrapper around the
// pure parser. Keep `parseTranscript(file, root)` for existing callers/tests;
// new shared code should use `parseClaudeText` from ./core/parsers.js.

import { readdirSync, readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parseClaudeText } from './core/parsers.js';

export function listTranscriptFiles(root) {
  const out = [];
  let entries;
  try { entries = readdirSync(root, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const full = join(root, e.name);
    if (e.isDirectory()) out.push(...listTranscriptFiles(full));
    else if (e.isFile() && e.name.endsWith('.jsonl')) out.push(full);
  }
  return out;
}

export function projectNameFromPath(file, root) {
  const rel = file.slice(root.length).replace(/^[\\/]/, '').replace(/\\/g, '/');
  const first = rel.split('/')[0] ?? '';
  return first
    .replace(/^-Users-[^-]+-?/, '')
    .replace(/-/g, '/')
    .replace(/\/$/, '') || 'unknown';
}

export function parseTranscript(file, root) {
  let text;
  try { text = readFileSync(file, 'utf8'); } catch { return []; }
  return parseClaudeText(text, {
    project: projectNameFromPath(file, root),
    sessionId: basename(file, '.jsonl'),
  });
}

export function parseAll(root) {
  const files = listTranscriptFiles(root);
  const records = [];
  for (const file of files) records.push(...parseTranscript(file, root));
  return { files: files.length, records };
}

export { parseClaudeText };
