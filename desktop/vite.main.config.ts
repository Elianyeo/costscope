import { defineConfig } from 'vite';
import { builtinModules } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const nodeExternals = [...builtinModules, ...builtinModules.map((m) => `node:${m}`)];

// Bundle Electron main + preload (and the shared src/ ESM) into two ESM files.
// React stays in the renderer bundle; electron and Node builtins stay external.
export default defineConfig({
  root,
  build: {
    outDir: 'dist/main',
    emptyOutDir: true,
    target: 'node20',
    rollupOptions: {
      input: {
        main: resolve(root, 'main/main.ts'),
        preload: resolve(root, 'preload/preload.ts'),
        'scan-worker': resolve(root, 'main/scan-worker.ts'),
      },
      output: {
        // Electron 45 exposes its API via CJS; keep main/preload/worker in CJS.
        format: 'cjs',
        entryFileNames: '[name].cjs',
        chunkFileNames: 'chunks/[name]-[hash].cjs',
      },
      external: ['electron', ...nodeExternals],
    },
  },
});
