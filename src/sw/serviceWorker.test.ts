import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ORIGIN = 'https://recepten.example';
const SCRIPT = '/assets/index-abc.js';
// Via glob, omdat de service worker andere types heeft dan de rest van de app (zie tsconfig.sw.json).
const [loadServiceWorker] = Object.values(import.meta.glob('./serviceWorker.ts'));

type Handler = (event: object) => void;

let handlers: Record<string, Handler>;
/** Per cache de bewaarde paden. */
let stores: Map<string, Map<string, Response>>;
const fetchMock = vi.fn<(request: { url: string }) => Promise<Response>>();
const addAll = vi.fn<(paths: string[]) => Promise<void>>();

beforeEach(async () => {
  vi.resetModules();
  handlers = {};
  stores = new Map([
    ['recepten-app-v1', new Map([['/', new Response('oude app')]])],
    ['van-een-andere-app', new Map()],
  ]);
  addAll.mockReset().mockImplementation(async (paths) => {
    stores.set('recepten-app-v2', new Map(paths.map((path) => [path, new Response(`bewaard ${path}`)])));
  });
  fetchMock.mockReset().mockImplementation(async ({ url }) => new Response(`netwerk ${url}`));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('self', {
    location: { origin: ORIGIN },
    addEventListener: (type: string, handler: Handler) => {
      handlers[type] = handler;
    },
  });
  vi.stubGlobal('caches', {
    open: async (name: string) => ({ addAll, match: async (path: string) => stores.get(name)?.get(path) }),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  });
  vi.stubGlobal('__PRECACHE__', { version: 'v2', paths: ['/', '/favicon.svg', SCRIPT] });
  await loadServiceWorker();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function dispatchLifecycle(type: 'install' | 'activate') {
  let work: Promise<unknown> | undefined;
  handlers[type]({ waitUntil: (promise: Promise<unknown>) => (work = promise) });
  await work;
}

/** Geeft het antwoord van de service worker, of undefined als die het verzoek aan de browser overlaat. */
function request(path: string, { method = 'GET', mode = 'no-cors' } = {}) {
  let response: Promise<Response> | undefined;
  handlers.fetch({
    request: { url: new URL(path, ORIGIN).href, method, mode },
    respondWith: (answer: Promise<Response>) => (response = answer),
  });
  return response;
}

const openPage = (path: string) => request(path, { mode: 'navigate' });
const textOf = async (response?: Promise<Response>) => (await response)?.text();

describe('installeren en bijwerken', () => {
  it('bewaart alle bestanden van de app en houdt de oude versie tot die niet meer gebruikt wordt', async () => {
    await dispatchLifecycle('install');
    expect(addAll).toHaveBeenCalledExactlyOnceWith(['/', '/favicon.svg', SCRIPT]);
    expect([...stores.keys()]).toContain('recepten-app-v1');

    await dispatchLifecycle('activate');
    expect([...stores.keys()]).toEqual(['van-een-andere-app', 'recepten-app-v2']);
  });

  it('installeert niet half als een bestand ontbreekt', async () => {
    addAll.mockRejectedValue(new TypeError('404'));
    await expect(dispatchLifecycle('install')).rejects.toThrow('404');
  });
});

describe('verzoeken', () => {
  beforeEach(() => dispatchLifecycle('install'));

  it.each(['/', '/recipes/abc/description'])('geeft op %s met internet de nieuwste app', async (path) => {
    expect(await textOf(openPage(path))).toBe(`netwerk ${ORIGIN}${path}`);
  });

  it('start zonder internet de bewaarde app op elke route', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await textOf(openPage('/recipes/abc/description'))).toBe('bewaard /');
    expect(await textOf(request('/favicon.svg'))).toBe('bewaard /favicon.svg');
  });

  it('start de bewaarde app als het netwerk niet binnen drie seconden antwoordt', async () => {
    vi.useFakeTimers();
    fetchMock.mockReturnValue(new Promise(() => {}));
    const text = textOf(openPage('/'));
    await vi.advanceTimersByTimeAsync(3000);
    expect(await text).toBe('bewaard /');
  });

  it.each([404, 502])('start de bewaarde app als de proxy %i geeft', async (status) => {
    fetchMock.mockResolvedValue(new Response('stuk', { status }));
    expect(await textOf(openPage('/'))).toBe('bewaard /');
  });

  it('haalt bestanden met een hash uit de bewaarde app, zonder netwerk', async () => {
    expect(await textOf(request(SCRIPT))).toBe(`bewaard ${SCRIPT}`);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('gebruikt het netwerk als de browser de bewaarde bestanden heeft opgeruimd', async () => {
    stores.clear();
    expect(await textOf(request(SCRIPT))).toBe(`netwerk ${ORIGIN}${SCRIPT}`);
    expect(await textOf(openPage('/'))).toBe(`netwerk ${ORIGIN}/`);
  });

  it.each(['/api', '/api/recipe', '/api/swagger-ui.html'])('blijft van %s af', (path) => {
    expect(openPage(path)).toBeUndefined();
    expect(request(path)).toBeUndefined();
  });

  it('blijft af van andere domeinen, andere methoden en bestanden van een nieuwere versie', () => {
    expect(request('https://accounts.google.com/gsi/client')).toBeUndefined();
    expect(request('/', { method: 'POST', mode: 'navigate' })).toBeUndefined();
    expect(request('/assets/index-nieuw.js')).toBeUndefined();
  });
});
