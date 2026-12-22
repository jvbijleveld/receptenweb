import { useSyncExternalStore } from 'react';

/** Zelfde breekpunt als het opengeslagen schrift in index.css. */
const SPREAD_QUERY = '(min-width: 64rem)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(SPREAD_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Of er ruimte is voor twee pagina's naast elkaar. */
export function useIsSpread(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(SPREAD_QUERY).matches);
}
