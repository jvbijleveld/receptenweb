import { apiClient } from './client';
import type { Recipe } from '../types/recipe';

export function getRecipes(): Promise<Recipe[]> {
  return apiClient.get<Recipe[]>('/recipe');
}

export function getRecipe(recipeId: number): Promise<Recipe> {
  return apiClient.get<Recipe>(`/recipe/${recipeId}`);
}

export function createRecipe(recipe: Recipe): Promise<Recipe> {
  return apiClient.put<Recipe>('/recipe', recipe);
}

export function updateRecipe(recipeId: number, recipe: Recipe): Promise<Recipe> {
  return apiClient.post<Recipe>(`/recipe/${recipeId}`, recipe);
}

export function markRecipeAsMade(recipeId: number): Promise<void> {
  return apiClient.post<void>(`/recipe/${recipeId}/made`, undefined);
}
