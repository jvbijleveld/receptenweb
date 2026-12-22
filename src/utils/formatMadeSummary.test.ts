import { describe, expect, it } from 'vitest';
import { formatMadeSummary } from './formatMadeSummary';

describe('formatMadeSummary', () => {
  it('toont aantal en laatste datum', () => {
    expect(formatMadeSummary({ count: 3, lastMadeAt: '2026-12-22T23:30:00.123456' })).toBe(
      '3 keer gekookt, laatst op 22 dec 2026',
    );
  });

  it('meldt dat een recept nog niet gekookt is', () => {
    expect(formatMadeSummary({ count: 0, lastMadeAt: null })).toBe('Nog niet gekookt');
  });
});
