// Source adapters. Detection and file listing stay in the Node layer; actual
// parsing is delegated to the pure functions in ./core/parsers.js so the CLI
// and Electron main process share one implementation.
//
// Every adapter declares `detect()` — the app probes each source at runtime and
// auto-loads only those present. A missing source is silently skipped, never an error.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { homedir } from 'node:os';
import { listTranscriptFiles, projectNameFromPath } from './parser.js';
import { parseBySource } from './core/parsers.js';

/** List both plain .jsonl and rotated .jsonl.zst transcripts. */
function listAllTranscripts(root) {
  const out = [];
  const walk = (dir) => {
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.isFile() && (e.name.endsWith('.jsonl') || e.name.endsWith('.jsonl.zst'))) out.push(full);
    }
  };
  walk(root);
  return out;
}

const home = homedir();

function existsIn(rel) {
  try { return existsSync(join(home, rel)); } catch { return false; }
}

function sessionIdFromPath(file) {
  return basename(file).replace(/\.jsonl(\.zst)?$/, '');
}

/**
 * Read a transcript file, transparently decompressing .zst archives.
 * A missing/failed zstd binary is reported through `warnings` instead of being
 * silently treated as "no billable requests".
 */
export function readTranscriptText(file, { warnings = [] } = {}) {
  if (!file.endsWith('.zst')) {
    try { return readFileSync(file, 'utf8'); }
    catch {
      warnings.push({ file: basename(file), reason: 'read-failed', message: '文件读取失败，未纳入统计' });
      return '';
    }
  }
  try {
    // Codex rotates old sessions into zstd.
    return execFileSync('zstd', ['-dc', file], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    const unavailable = e?.code === 'ENOENT';
    warnings.push({
      file: basename(file),
      reason: unavailable ? 'zstd-unavailable' : 'zstd-failed',
      message: unavailable ? '缺少 zstd，归档未纳入统计' : 'zstd 解压失败，归档未纳入统计',
    });
    return '';
  }
}

/** Metadata the pure parsers need but cannot derive from log text alone. */
export function fileMeta(key, file, root) {
  const sessionId = sessionIdFromPath(file);
  if (key === 'claude') return { project: projectNameFromPath(file, root), sessionId };
  if (key === 'kimi') {
    const parts = file.split(/[\\/]/);
    return { sessionId: parts.slice(-4, -3)[0] ?? sessionId };
  }
  return { sessionId };
}

export const SOURCES = {
  claude: {
    label: 'Claude Code',
    defaultDir: '.claude/projects',
    detect: () => existsIn('.claude/projects'),
    files: (root) => listTranscriptFiles(root),
    parse: (file, root, options) => parseBySource('claude', readTranscriptText(file, options), fileMeta('claude', file, root)),
  },
  codex: {
    label: 'Codex',
    defaultDir: '.codex/sessions',
    detect: () => existsIn('.codex/sessions'),
    files: (root) => listAllTranscripts(root),
    parse: (file, root, options) => parseBySource('codex', readTranscriptText(file, options), fileMeta('codex', file, root)),
  },
  kimi: {
    label: 'Kimi Code',
    defaultDir: '.kimi-code/sessions',
    detect: () => existsIn('.kimi-code/sessions'),
    files: (root) => listTranscriptFiles(root).filter((f) => f.endsWith('wire.jsonl')),
    parse: (file, root, options) => parseBySource('kimi', readTranscriptText(file, options), fileMeta('kimi', file, root)),
  },
  workbuddy: {
    label: 'WorkBuddy',
    defaultDir: '.workbuddy/traces',
    detect: () => existsIn('.workbuddy/traces'),
    files: (root) => listTranscriptFiles(root).filter((f) => f.endsWith('.jsonl')),
    parse: (file, root, options) => parseBySource('workbuddy', readTranscriptText(file, options), fileMeta('workbuddy', file, root)),
  },
  antigravity: {
    label: 'Antigravity',
    defaultDir: '.antigravity',
    detect: () => existsIn('.antigravity') || existsIn('.config/antigravity'),
    files: (root) => listTranscriptFiles(root).filter((f) => f.endsWith('.jsonl')),
    parse: (file, root, options) => parseBySource('antigravity', readTranscriptText(file, options), fileMeta('antigravity', file, root)),
  },
  qwen: {
    label: 'Qwen',
    defaultDir: '.qwen',
    detect: () => existsIn('.qwen') || existsIn('.qwen-code') || existsIn('.config/qwen'),
    files: (root) => listTranscriptFiles(root).filter((f) => f.endsWith('.jsonl')),
    parse: (file, root, options) => parseBySource('qwen', readTranscriptText(file, options), fileMeta('qwen', file, root)),
  },
};

/** Probe all sources; return those with data available on this machine. */
export function detectSources() {
  return Object.entries(SOURCES).filter(([, s]) => s.detect()).map(([key, s]) => ({ key, label: s.label }));
}

export { parseBySource };
