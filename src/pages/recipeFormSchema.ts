import { z } from 'zod';
import { ACTIONS, UNITS } from '../types/recipe';

export const ingredientFormSchema = z.object({
  id: z.number().optional(),
  ingredientName: z.string().min(1, 'Required'),
  amount: z.coerce.number().int('Whole numbers only').min(0, 'Must be 0 or more'),
  unit: z.enum(UNITS),
});

export const instructionFormSchema = z.object({
  id: z.number().optional(),
  step: z.coerce.number().int().min(1),
  action: z.enum(ACTIONS),
  description: z.string().min(1, 'Required'),
  duration: z.coerce.number().int('Whole numbers only').min(0, 'Must be 0 or more'),
  appliance: z.string(),
  ingredients: z.array(ingredientFormSchema),
});

export const recipeFormSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1, 'Required'),
  description: z.string(),
  serves: z.coerce.number().int('Whole numbers only').min(1, 'Must be at least 1'),
  instructions: z.array(instructionFormSchema).min(1, 'Add at least one instruction'),
});

export type RecipeFormValues = z.input<typeof recipeFormSchema>;
export type RecipeFormOutput = z.output<typeof recipeFormSchema>;

export function emptyIngredient(): RecipeFormValues['instructions'][number]['ingredients'][number] {
  return { ingredientName: '', amount: 0, unit: 'GRAMS' };
}

export function emptyInstruction(step: number): RecipeFormValues['instructions'][number] {
  return { step, action: 'ADD_INGREDIENT', description: '', duration: 0, appliance: '', ingredients: [] };
}
