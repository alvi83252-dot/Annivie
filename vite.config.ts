/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Writes `dist/sw.js` from `sw-template.js`, listing every built file so the
 * installed app can open and play imported videos with no internet.
 */
function offlineServiceWorker(base: string): Plugin {
  let outDir = 'dist';
  return {
    name: 'annivie-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const walk = (dir: string): string[] =>
        readdirSync(dir).flatMap((name) => {
          const full = join(dir, name);
          return statSync(full).isDirectory() ? walk(full) : [full];
        });

      const files = walk(outDir)
        .map((full) => relative(outDir, full).split(sep).join('/'))
        .filter(
          (name) =>
            name !== 'sw.js' &&
            !name.endsWith('.map') &&
            !name.startsWith('videos/') &&
            !name.toLowerCase().endsWith('.mp4'),
        )
        .sort();
      const prefix = base.endsWith('/') ? base : `${base}/`;
      const urls = files.map((name) => `${prefix}${name}`);

      const hash = createHash('sha256');
      for (const name of files) {
        hash.update(name);
        hash.update(readFileSync(join(outDir, name)));
      }
      const version = hash.digest('hex').slice(0, 12);

      const template = readFileSync(resolve(import.meta.dirname, 'sw-template.js'), 'utf8');
      const output = template
        .replace("const VERSION = '__VERSION__';", `const VERSION = '${version}';`)
        .replace('const PRECACHE = __PRECACHE__;', () => `const PRECACHE = ${JSON.stringify(urls)};`);
      writeFileSync(join(outDir, 'sw.js'), output);
    },
  };
}

export default defineConfig({
  // GitHub Pages project sites are served from /<repo>/ — override with VITE_BASE.
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss(), offlineServiceWorker(process.env.VITE_BASE || '/')],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
