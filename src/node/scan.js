// Shared Node-layer scan. Both bin/costscope.js and the Electron main process
// call this function; file discovery and reading never cross into the renderer.

import { homedir } from 'node:os';
import { join } from 'node:path';
import { SOURCES } from '../adapters.js';

function collect(key, files, root, warnings) {
  const records = [];
  for (const file of files) {
    const parsed = SOURCES[key].parse(file, root, { warnings });
    // Avoid `records.push(...parsed)`: a 150k-record transcript overflows the call stack.
    for (const record of parsed) records.push(record);
  }
  return records;
}

function addAll(target, items) {
  for (const item of items) target.push(item);
}

function statusFor(key, entry, files, records, warnings) {
  let state = 'ok';
  if (!files.length) state = 'no-files';
  else if (!records.length) state = warnings.length ? 'read-error' : 'empty';
  else if (warnings.length) state = 'partial';
  return { key, label: entry.label, files: files.length, records: records.length, state };
}

/**
 * @param {{adapter?: string, source?: string | null, home?: string}} [options]
 * @returns {{files:string[], records:object[], sourceLabel:string, sourcePath:string,
 *            activeAdapters:string[],
 *            sourceStatus:{key:string, label:string, files:number, records:number,
 *              state:'ok'|'empty'|'no-files'|'read-error'|'partial'}[],
 *            warnings:{file:string, reason:string, message:string}[]}}
 */
export function scanSources({ adapter = 'auto', source = null, home = homedir() } = {}) {
  const warnings = [];
  const files = [];
  const records = [];
  const activeAdapters = [];
  const sourceStatus = [];
  const claimedFiles = new Set();
  let sourceLabel = '';
  let sourcePath = '';

  if (adapter === 'auto') {
    // With an explicit directory, probe every adapter against that directory.
    // Without one, keep the original home-based auto-detection behaviour.
    const manual = Boolean(source);
    for (const [key, entry] of Object.entries(SOURCES)) {
      if (!manual && !entry.detect()) continue;
      const root = manual ? source : join(home, entry.defaultDir);
      // A generic adapter must not re-count a file already parsed by a
      // source-specific adapter (e.g. Codex logs also match the generic shape).
      const adapterFiles = entry.files(root).filter((f) => !claimedFiles.has(f));
      const before = warnings.length;
      const adapterRecords = collect(key, adapterFiles, root, warnings);
      const adapterWarnings = warnings.slice(before);
      sourceStatus.push(statusFor(key, entry, adapterFiles, adapterRecords, adapterWarnings));
      if (!adapterRecords.length) continue;
      for (const file of adapterFiles) claimedFiles.add(file);
      addAll(files, adapterFiles);
      addAll(records, adapterRecords);
      activeAdapters.push(`${entry.label} (${adapterRecords.length})`);
    }
    sourceLabel = activeAdapters.length
      ? activeAdapters.join(' · ')
      : (manual ? 'no sources detected in selected directory' : 'no sources detected');
    sourcePath = manual ? source : 'auto-detected local sources';
  } else {
    const entry = SOURCES[adapter];
    if (!entry) {
      const error = new Error(`unknown adapter '${adapter}'. available: auto, ${Object.keys(SOURCES).join(', ')}`);
      error.code = 'UNKNOWN_ADAPTER';
      throw error;
    }
    const root = source ?? join(home, entry.defaultDir);
    const adapterFiles = entry.files(root);
    const before = warnings.length;
    const adapterRecords = collect(adapter, adapterFiles, root, warnings);
    const adapterWarnings = warnings.slice(before);
    sourceStatus.push(statusFor(adapter, entry, adapterFiles, adapterRecords, adapterWarnings));
    addAll(files, adapterFiles);
    addAll(records, adapterRecords);
    sourceLabel = entry.label;
    sourcePath = root;
  }

  return { files, records, sourceLabel, sourcePath, activeAdapters, sourceStatus, warnings };
}
