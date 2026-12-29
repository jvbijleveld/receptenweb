import { afterEach, expect, it, vi } from 'vitest';
import { registerServiceWorker } from './registerServiceWorker';

/** jsdom kent geen service workers. */
function stubServiceWorker(register: () => Promise<unknown>) {
  Object.defineProperty(navigator, 'serviceWorker', { value: { register }, configurable: true });
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'serviceWorker');
  vi.restoreAllMocks();
});

it('registreert de service worker voor de hele app', async () => {
  const register = vi.fn().mockResolvedValue({});
  stubServiceWorker(register);
  await registerServiceWorker();
  expect(register).toHaveBeenCalledExactlyOnceWith('/sw.js');
});

it('laat de app doorgaan als registreren mislukt of niet kan', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  await expect(registerServiceWorker()).resolves.toBeUndefined();
  expect(warn).not.toHaveBeenCalled();

  stubServiceWorker(() => Promise.reject(new Error('geweigerd')));
  await expect(registerServiceWorker()).resolves.toBeUndefined();
  expect(warn).toHaveBeenCalledOnce();
});
