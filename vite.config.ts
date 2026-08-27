/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const coopCoepHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

/** or-tools-wasm runtime_loader references every solver via `new URL`; keep only CP-SAT assets. */
function ortoolsCpSatOnlyPlugin() {
  return {
    name: 'ortools-cpsat-only',
    generateBundle(_options: unknown, bundle: Record<string, { type: string; fileName: string }>) {
      for (const fileName of Object.keys(bundle)) {
        const base = fileName.split('/').pop() ?? fileName;
        const looksLikeOrtRuntime =
          base.endsWith('.wasm') ||
          base.includes('_runtime');
        if (!looksLikeOrtRuntime) continue;
        if (base.includes('cp_sat')) continue;
        delete bundle[fileName];
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    ortoolsCpSatOnlyPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      workbox: {
        // OR-Tools WASM assets are large; load on demand, do not precache.
        globPatterns: ['**/*.{js,css,html,ico,svg,woff2,json}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      manifest: {
        name: 'Schedule Solver',
        short_name: 'ScheduleSolver',
        description: 'School timetable solver',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: '/',
        icons: [],
      },
    }),
  ],
  // Keep or-tools-wasm out of dep optimization so `new URL(..., import.meta.url)`
  // for WASM/runtime assets resolves through Vite's asset pipeline (not .vite cache).
  optimizeDeps: {
    include: ['protobufjs'],
    exclude: ['or-tools-wasm'],
  },
  assetsInclude: ['**/*.wasm'],
  worker: {
    format: 'es',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    headers: coopCoepHeaders,
    fs: {
      allow: [path.resolve(__dirname), path.resolve(__dirname, 'node_modules/or-tools-wasm')],
    },
  },
  preview: {
    headers: coopCoepHeaders,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
});
