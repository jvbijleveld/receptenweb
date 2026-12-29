import { useSyncExternalStore } from 'react';

/** Alleen Chrome en verwante browsers kennen deze gebeurtenis; hij staat niet in de types van TypeScript. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

let installEvent: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setInstallEvent(event: BeforeInstallPromptEvent | null) {
  installEvent = event;
  listeners.forEach((listener) => listener());
}

// Meteen luisteren: de browser kan installeren al aanbieden voordat de receptenlijst er staat.
window.addEventListener('beforeinstallprompt', (event) => {
  // Anders toont Chrome op Android ook nog een eigen balk.
  event.preventDefault();
  if (!window.matchMedia('(display-mode: standalone)').matches) {
    setInstallEvent(event as BeforeInstallPromptEvent);
  }
});
window.addEventListener('appinstalled', () => setInstallEvent(null));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function showInstallPrompt() {
  const event = installEvent;
  // De vraag kan maar één keer gesteld worden. Wijst de gebruiker die af, dan kan de browser later opnieuw aanbieden.
  setInstallEvent(null);
  try {
    await event?.prompt();
  } catch (error) {
    console.warn('De installatievraag kon niet worden getoond.', error);
  }
}

/** Geeft een functie die de installatievraag opent, of null als de browser installeren niet aanbiedt. */
export function useInstallPrompt(): (() => Promise<void>) | null {
  const event = useSyncExternalStore(subscribe, () => installEvent);
  return event && showInstallPrompt;
}
