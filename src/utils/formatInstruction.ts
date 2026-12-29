import { ACTION_LABELS, type Instruction } from '../types/recipe';

/** Bijvoorbeeld "Bakken · 10 min · pan". Laat weg wat niet is ingevuld. */
export function formatInstructionDetails({ action, duration, appliance }: Instruction): string {
  return [ACTION_LABELS[action], duration > 0 && `${duration} min`, appliance?.trim()]
    .filter(Boolean)
    .join(' · ');
}
