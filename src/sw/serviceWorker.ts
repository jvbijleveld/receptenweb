/**
 * Bewaart de app zelf, zodat die zonder internet start. Recepten staan hier niet in: die bewaart de app per
 * gebruiker (src/offline). De build vult __PRECACHE__ in, zie build/serviceWorkerPlugin.ts.
 */
declare const self: ServiceWorkerGlobalScope;
declare const __PRECACHE__: {
  /** Verandert bij elke wijziging in de app. */
  version: string;
  paths: string[];
};

const CACHE_PREFIX = 'recepten-app-';
const APP_PATH = '/';
const ASSETS_PATH = '/assets/';
/** Met slecht bereik kan een verzoek lang blijven hangen; dan start liever de bewaarde app. */
const NETWORK_TIMEOUT_MS = 3000;

const { version, paths } = __PRECACHE__;
const cacheName = CACHE_PREFIX + version;
const cachedPaths = new Set(paths);

// Bewust zonder skipWaiting: de oude versie, met haar bestanden, blijft werken tot al haar pagina's gesloten zijn.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(paths)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(deleteOldCaches());
});

self.addEventListener('fetch', (event) => {
  const path = findCachedPath(event.request);
  // Zonder respondWith handelt de browser het verzoek zelf af.
  if (path === null) return;
  // Bestanden in /assets hebben een hash in hun naam en veranderen dus nooit.
  event.respondWith(
    path.startsWith(ASSETS_PATH) ? cacheFirst(event.request, path) : networkFirst(event.request, path),
  );
});

async function deleteOldCaches(): Promise<void> {
  const names = await caches.keys();
  const oldNames = names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== cacheName);
  await Promise.all(oldNames.map((name) => caches.delete(name)));
}

/** Het bewaarde bestand dat bij dit verzoek hoort, of null als de service worker er niets mee te maken heeft. */
function findCachedPath(request: Request): string | null {
  const { origin, pathname } = new URL(request.url);
  const isApi = pathname === '/api' || pathname.startsWith('/api/');
  if (request.method !== 'GET' || origin !== self.location.origin || isApi) return null;
  if (cachedPaths.has(pathname)) return pathname;
  // Elke andere pagina is een route van de app.
  return request.mode === 'navigate' ? APP_PATH : null;
}

async function findInCache(path: string): Promise<Response | undefined> {
  const cache = await caches.open(cacheName);
  return cache.match(path, { ignoreVary: true });
}

async function cacheFirst(request: Request, path: string): Promise<Response> {
  return (await findInCache(path)) ?? fetch(request);
}

/** Zo krijgt wie internet heeft meteen de nieuwste versie van de app. */
async function networkFirst(request: Request, path: string): Promise<Response> {
  const cached = await findInCache(path);
  if (!cached) return fetch(request);
  try {
    const response = await Promise.race([fetch(request), rejectAfterTimeout()]);
    return isUnavailable(response) ? cached : response;
  } catch {
    // Geen verbinding, of te traag.
    return cached;
  }
}

function rejectAfterTimeout(): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Network timeout')), NETWORK_TIMEOUT_MS);
  });
}

/** Tijdens het uitrollen antwoordt de proxy met 404 of een 5xx, terwijl nginx voor elke route de app geeft. */
function isUnavailable(response: Response): boolean {
  return response.status === 404 || response.status >= 500;
}

export {};
