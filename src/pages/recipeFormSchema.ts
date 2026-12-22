import { z } from 'zod';
import { ACTIONS, UNITS, type Recipe } from '../types/recipe';

/** Dezelfde grenzen als de API; zie docs/api/openapi.json. */
const MAX_SHORT_TEXT = 128;
const MAX_INSTRUCTION_DESCRIPTION = 512;

function maxText(max: number) {
  return z.string().max(max, `Maximaal ${max} tekens`);
}

export const ingredientFormSchema = z.object({
  id: z.string().optional(),
  ingredientName: maxText(MAX_SHORT_TEXT).min(1, 'Verplicht'),
  amount: z.coerce.number().int('Alleen hele getallen').min(0, 'Moet 0 of meer zijn'),
  unit: z.enum(UNITS),
});

export const instructionFormSchema = z.object({
  id: z.string().optional(),
  step: z.coerce.number().int().min(1),
  action: z.enum(ACTIONS),
  description: maxText(MAX_INSTRUCTION_DESCRIPTION).min(1, 'Verplicht'),
  duration: z.coerce.number().int('Alleen hele getallen').min(0, 'Moet 0 of meer zijn'),
  appliance: maxText(MAX_SHORT_TEXT),
  ingredients: z.array(ingredientFormSchema),
});

export const recipeFormSchema = z.object({
  id: z.string().optional(),
  name: maxText(MAX_SHORT_TEXT).min(1, 'Verplicht'),
  description: z.string(),
  serves: z.coerce.number().int('Alleen hele getallen').min(1, 'Moet minstens 1 zijn'),
  instructions: z.array(instructionFormSchema).min(1, 'Voeg minstens één instructie toe'),
});

export type RecipeFormValues = z.input<typeof recipeFormSchema>;
export type RecipeFormOutput = z.output<typeof recipeFormSchema>;

export function emptyIngredient(): RecipeFormValues['instructions'][number]['ingredients'][number] {
  return { ingredientName: '', amount: 0, unit: 'GRAMS' };
}

export function emptyInstruction(step: number): RecipeFormValues['instructions'][number] {
  return { step, action: 'ADD_INGREDIENT', description: '', duration: 0, appliance: '', ingredients: [] };
}

/**
 * Zet een recept uit de API om naar formulierwaarden, met de stappen op volgorde.
 * De API staat null toe in bijna alle velden; het formulier niet, en zou dan niet op te slaan zijn.
 */
export function toFormValues(recipe: Recipe): RecipeFormValues {
  return {
    ...recipe,
    description: recipe.description ?? '',
    serves: recipe.serves ?? '',
    instructions: [...recipe.instructions]
      .sort((a, b) => a.step - b.step)
      .map((instruction) => ({
        ...instruction,
        action: instruction.action ?? 'ADD_INGREDIENT',
        description: instruction.description ?? '',
        duration: instruction.duration ?? 0,
        appliance: instruction.appliance ?? '',
        ingredients: instruction.ingredients.map((ingredient) => ({
          ...ingredient,
          amount: ingredient.amount ?? 0,
          unit: ingredient.unit ?? 'PIECE',
        })),
      })),
  };
}
