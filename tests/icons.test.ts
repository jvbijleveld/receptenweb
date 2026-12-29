/// <reference lib="dom" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readPng } from './readPng.ts';

interface ManifestIcon {
  src: string;
  type: string;
  sizes: string;
  purpose?: string;
}

const PAPER = '#f4f1ea';
const MARKER = '#17699b';
const BINDING = '#161616';

const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
const favicon = readFileSync('public/favicon.svg', 'utf8');
const manifest = JSON.parse(readFileSync('public/manifest.json', 'utf8'));
const icons: ManifestIcon[] = manifest.icons;

const readIcon = (path: string) => readPng(readFileSync(`public${path}`));

/** Afstand van het midden tot de verste pixel met deze kleur, als deel van de breedte. */
function furthestDistance(path: string, color: string): number {
  const { width, height, pixels } = readIcon(path);
  const wanted = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
  let furthest = -1;
  for (let i = 0; i < width * height; i++) {
    // Ruime marge, zodat ook de verzachte randen meetellen.
    if (wanted.every((value, channel) => Math.abs(pixels[i * 3 + channel] - value) <= 24)) {
      const x = (i % width) + 0.5 - width / 2;
      const y = Math.floor(i / width) + 0.5 - height / 2;
      furthest = Math.max(furthest, Math.hypot(x, y) / width);
    }
  }
  return furthest;
}

describe('favicon', () => {
  it('uses only the three colours of the notebook', () => {
    expect(page.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe('/favicon.svg');
    const colors = favicon.match(/#[0-9a-f]{3,8}\b/gi);
    expect(new Set(colors)).toEqual(new Set([PAPER, MARKER, BINDING]));
  });

  it('loads no fonts or other files', () => {
    const svg = new DOMParser().parseFromString(favicon, 'image/svg+xml');
    expect(svg.documentElement.localName).toBe('svg');
    expect(svg.querySelector('text, style, image, use, script, foreignObject')).toBeNull();
    expect(favicon).not.toMatch(/href|url\(|@import/);
  });
});

describe('home screen icons', () => {
  it('offers iOS an opaque icon of 180 by 180 and the short name', () => {
    const link = page.querySelector('link[rel="apple-touch-icon"]');
    expect(link?.getAttribute('sizes')).toBe('180x180');
    // readPng weigert een afbeelding met doorzichtige delen.
    expect(readIcon(link?.getAttribute('href') ?? '')).toMatchObject({ width: 180, height: 180 });
    expect(page.querySelector('meta[name="apple-mobile-web-app-title"]')?.getAttribute('content')).toBe('Recepten');
  });

  it('links to a manifest with the names and icon sizes', () => {
    expect(page.querySelector('link[rel="manifest"]')?.getAttribute('href')).toBe('/manifest.json');
    expect(manifest).toMatchObject({ name: 'Receptenbeheer', short_name: 'Recepten', display: 'browser' });
    expect(icons.filter((icon) => !icon.purpose).map((icon) => icon.sizes)).toEqual(['192x192', '512x512']);
    expect(icons.filter((icon) => icon.purpose === 'maskable')).toHaveLength(1);
  });

  it.each(icons)('$src has the size the manifest promises', ({ src, sizes, type }) => {
    const { width, height } = readIcon(src);
    expect(`${width}x${height}`).toBe(sizes);
    expect(type).toBe('image/png');
  });

  it.each([
    ['pan', MARKER],
    ['ring binding', BINDING],
  ])('keeps the %s of the maskable icon inside the safe zone', (_part, color) => {
    const maskable = icons.find((icon) => icon.purpose === 'maskable');
    const distance = furthestDistance(maskable?.src ?? '', color);
    expect(distance).toBeGreaterThan(0);
    expect(distance).toBeLessThanOrEqual(0.4);
  });
});
