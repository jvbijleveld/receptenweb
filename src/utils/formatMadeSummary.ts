import type { MadeSummary } from '../types/recipe';

const dateFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });

/** Bijvoorbeeld "3 keer gekookt, laatst op 22 dec 2026". */
export function formatMadeSummary({ count, lastMadeAt }: MadeSummary): string {
  if (count === 0 || !lastMadeAt) {
    return 'Nog niet gekookt';
  }
  return `${count} keer gekookt, laatst op ${dateFormat.format(new Date(lastMadeAt))}`;
}
