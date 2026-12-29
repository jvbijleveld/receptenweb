/** Laat de browser de app zelf bewaren, zodat die ook zonder internet start. Zie src/sw/serviceWorker.ts. */
export async function registerServiceWorker(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('/sw.js');
  } catch (error) {
    console.warn('De app kan niet bewaard worden voor offline gebruik.', error);
  }
}
