/** Een opdracht is niet uitgevoerd, omdat er geen internet is. */
export class OfflineError extends Error {
  constructor() {
    super('No internet connection');
    this.name = 'OfflineError';
  }
}

/** Wat de gebruiker kan doen nadat een opdracht is mislukt. */
export function retryHint(error: unknown): string {
  return error instanceof OfflineError ? 'Hiervoor heb je internet nodig.' : 'Probeer het opnieuw.';
}
