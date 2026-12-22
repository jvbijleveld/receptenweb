import { apiClient } from './client';
import type { LastMade, MadeSummary, Recipe } from '../types/recipe';

export function getRecipes(): Promise<Recipe[]> {
  return apiClient.get<Recipe[]>('/recipe');
}

export function getRecipe(recipeId: string): Promise<Recipe> {
  return apiClient.get<Recipe>(`/recipe/${recipeId}`);
}

export function createRecipe(recipe: Recipe): Promise<Recipe> {
  return apiClient.put<Recipe>('/recipe', recipe);
}

export function updateRecipe(recipeId: string, recipe: Recipe): Promise<Recipe> {
  return apiClient.post<Recipe>(`/recipe/${recipeId}`, recipe);
}

export function markRecipeAsMade(recipeId: string): Promise<void> {
  return apiClient.post<void>(`/recipe/${recipeId}/made`, undefined);
}

export function deleteRecipe(recipeId: string): Promise<void> {
  return apiClient.delete<void>(`/recipe/${recipeId}`);
}

export function getMadeSummary(recipeId: string): Promise<MadeSummary> {
  return apiClient.get<MadeSummary>(`/recipe/${recipeId}/made`);
}

/** Recepten die nog nooit gekookt zijn, staan hier niet in. */
export function getLastMade(): Promise<LastMade[]> {
  return apiClient.get<LastMade[]>('/recipe/last-made');
}
