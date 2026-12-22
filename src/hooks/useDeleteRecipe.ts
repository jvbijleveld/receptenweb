import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteRecipe } from '../api/recipes';
import type { Recipe } from '../types/recipe';

export function useDeleteRecipe(recipeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteRecipe(recipeId),
    onSuccess: () => {
      // Meteen uit de lijst halen, zodat het recept niet nog even zichtbaar is.
      queryClient.setQueryData<Recipe[]>(['recipes'], (recipes) =>
        recipes?.filter((recipe) => recipe.id !== recipeId),
      );
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    },
  });
}
