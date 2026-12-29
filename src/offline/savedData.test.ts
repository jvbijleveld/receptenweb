import { afterEach, describe, expect, it, vi } from 'vitest';
import { setStoredToken } from '../auth/tokenStorage';
import { clearSavedData, readSavedData, removeSavedData, saveData } from './savedData';

const KOK = 'kok@example.com';
const GAST = 'gast@example.com';
const KEY = ['recipe', 'abc'];

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('savedData', () => {
  it('geeft gegevens alleen terug aan de gebruiker van wie ze zijn', () => {
    saveData(KOK, KEY, { name: 'Risotto' });

    expect(readSavedData(KOK, KEY)).toEqual({ name: 'Risotto' });
    expect(readSavedData(GAST, KEY)).toBeUndefined();
    expect(readSavedData(KOK, ['recipe', 'def'])).toBeUndefined();
  });

  it('verwijdert één onderdeel', () => {
    saveData(KOK, KEY, 1);
    saveData(KOK, ['recipes'], 2);
    removeSavedData(KOK, KEY);

    expect(readSavedData(KOK, KEY)).toBeUndefined();
    expect(readSavedData(KOK, ['recipes'])).toBe(2);
  });

  it('wist alles van anderen, ook van iemand met een adres dat hetzelfde begint', () => {
    saveData(KOK, KEY, 1);
    saveData(`${KOK}.nl`, KEY, 2);
    clearSavedData(KOK);

    expect(readSavedData(KOK, KEY)).toBe(1);
    expect(readSavedData(`${KOK}.nl`, KEY)).toBeUndefined();
  });

  it('wist alles van iedereen, maar niet het token', () => {
    setStoredToken('token');
    saveData(KOK, KEY, 1);
    saveData(GAST, KEY, 2);
    clearSavedData();

    expect(Object.keys(localStorage)).toHaveLength(1);
    expect(Object.values(localStorage)).toEqual(['token']);
  });

  it('behandelt onleesbare gegevens als niet bewaard', () => {
    saveData(KOK, KEY, 1);
    localStorage.setItem(Object.keys(localStorage)[0], '{kapot');

    expect(readSavedData(KOK, KEY)).toBeUndefined();
  });

  it('houdt de oude versie en gaat door als de opslag vol is', () => {
    saveData(KOK, KEY, 'oud');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('vol', 'QuotaExceededError');
    });
    saveData(KOK, KEY, 'nieuw');

    expect(warn).toHaveBeenCalledOnce();
    expect(readSavedData(KOK, KEY)).toBe('oud');
  });
});
