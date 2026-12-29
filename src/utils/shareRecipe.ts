import type { Instruction, Recipe } from '../types/recipe';
import { formatIngredient } from './formatIngredient';
import { formatInstructionDetails } from './formatInstruction';
import { aggregateIngredients } from './shoppingList';

const LINE_BREAK = /\r?\n/;

/** Het hele recept als platte tekst. De API kan bijna elk veld leeg laten; dat valt dan weg. */
export function formatRecipeText(recipe: Recipe): string {
  const ingredients = aggregateIngredients(recipe).map((item) => `- ${formatIngredient(item)}`);
  const steps = [...recipe.instructions].sort((a, b) => a.step - b.step).map(formatStep);

  return [
    joinFilled([recipe.name, formatServes(recipe.serves)], '\n'),
    recipe.description?.trim(),
    formatSection('Ingrediënten', ingredients),
    formatSection('Bereiding', steps),
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** Opent WhatsApp met de tekst ingevuld; de gebruiker kiest daar zelf de ontvanger. */
export function whatsAppUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Een nieuw bericht zonder ontvanger. Een mailto-link schrijft CRLF voor als regeleinde (RFC 6068). */
export function mailUrl(subject: string, text: string): string {
  const body = text.split(LINE_BREAK).join('\r\n');
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function formatServes(serves: number | null): string {
  if (!serves) return '';
  return `Voor ${serves} ${serves === 1 ? 'persoon' : 'personen'}`;
}

function formatSection(heading: string, lines: string[]): string {
  return lines.length > 0 ? [heading, ...lines].join('\n') : '';
}

function formatStep(instruction: Instruction): string {
  const prefix = `${instruction.step}. `;
  const ingredients = instruction.ingredients.map(formatIngredient).join(', ');
  const details = joinFilled([formatInstructionDetails(instruction), ingredients], ' — ');
  const lines = joinFilled([instruction.description?.trim(), details], '\n').split(LINE_BREAK);
  // Vervolgregels springen in tot onder de tekst van de eerste regel.
  const indent = ' '.repeat(prefix.length);
  return `${prefix}${lines.map((line) => line && indent + line).join('\n').trimStart()}`.trimEnd();
}

function joinFilled(parts: string[], separator: string): string {
  return parts.filter(Boolean).join(separator);
}
