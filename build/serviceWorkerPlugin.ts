import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { Plugin } from 'vite';

const FILE_NAME = 'sw.js';
const PLACEHOLDER = '__PRECACHE__';

/** Browsers met een service worker kennen allemaal woff2 en vragen de woff-variant dus nooit op. */
const isUnused = (path: string) => path === FILE_NAME || path.endsWith('.woff');

/** Vult in de gebouwde service worker in welke bestanden hij bewaart, met een versie op basis van hun inhoud. */
export function fillPrecache(outDir: string): void {
  const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(outDir.length + 1).split(sep).join('/'))
    .filter((path) => !isUnused(path))
    .sort();

  const hash = createHash('sha256');
  files.forEach((path) => hash.update(path).update(readFileSync(join(outDir, path))));
  const precache = {
    version: hash.digest('hex').slice(0, 16),
    paths: files.map((path) => (path === 'index.html' ? '/' : `/${path}`)),
  };

  const workerPath = join(outDir, FILE_NAME);
  const worker = readFileSync(workerPath, 'utf8');
  if (!worker.includes(PLACEHOLDER)) {
    throw new Error(`${PLACEHOLDER} ontbreekt in ${FILE_NAME}`);
  }
  writeFileSync(workerPath, worker.replaceAll(PLACEHOLDER, () => JSON.stringify(precache)));
}

/** Bouwt src/sw/serviceWorker.ts als /sw.js; de vaste naam houdt de registratie bij elke versie gelijk. */
export function serviceWorkerPlugin(): Plugin {
  return {
    name: 'recepten-service-worker',
    apply: 'build',
    buildStart() {
      this.emitFile({ type: 'chunk', id: 'src/sw/serviceWorker.ts', fileName: FILE_NAME });
    },
    writeBundle({ dir }) {
      if (dir) fillPrecache(dir);
    },
  };
}
