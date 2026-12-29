import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { fillPrecache } from '../build/serviceWorkerPlugin.ts';

let outDir: string;

function write(path: string, content: string) {
  writeFileSync(join(outDir, path), content);
}

function build(): { version: string; paths: string[] } {
  write('sw.js', '__PRECACHE__');
  fillPrecache(outDir);
  return JSON.parse(readFileSync(join(outDir, 'sw.js'), 'utf8'));
}

beforeEach(() => {
  outDir = mkdtempSync(join(tmpdir(), 'recepten-sw-'));
  mkdirSync(join(outDir, 'assets'));
  write('index.html', '<html>');
  write('manifest.json', '{}');
  write('assets/index-abc.js', 'app');
  write('assets/letters.woff2', 'letters');
  write('assets/letters.woff', 'letters');
});

afterEach(() => rmSync(outDir, { recursive: true }));

it('lists the app files, without the service worker and unused fonts', () => {
  expect(build().paths).toEqual(['/assets/index-abc.js', '/assets/letters.woff2', '/', '/manifest.json']);
});

it('changes the version only when a file changes', () => {
  const { version } = build();
  expect(build().version).toBe(version);
  write('manifest.json', '{"name":"Recepten"}');
  expect(build().version).not.toBe(version);
});

it('fails the build when the service worker has no placeholder', () => {
  write('sw.js', 'leeg');
  expect(() => fillPrecache(outDir)).toThrow('__PRECACHE__');
});
