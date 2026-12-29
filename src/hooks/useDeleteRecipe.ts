import { useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/client';
import { deleteRecipe } from '../api/recipes';
import { forgetRecipe } from '../offline/forgetRecipe';
import { useOnlineMutation } from './useOnlineMutation';

export function useDeleteRecipe(recipeId: string) {
  const queryClient = useQueryClient();

  return useOnlineMutation({
    mutationFn: () => deleteRecipe(recipeId),
    onSuccess: () => {
      // Meteen vergeten, zodat het recept niet nog even zichtbaar is.
      forgetRecipe(queryClient, recipeId);
      // Wat nog in het geheugen staat, geldt voortaan als niet gevonden. Weghalen zou het open formulier legen.
      queryClient
        .getQueryCache()
        .find({ queryKey: ['recipe', recipeId] })
        ?.setState({ status: 'error', error: new ApiError('Recipe was deleted', 404) });
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    },
  });
}
