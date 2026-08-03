import { useOutletContext } from 'react-router-dom';
import type { RecipeOutletContext } from './RecipeDetailLayout';

export function RecipeDescriptionView() {
  const { recipe } = useOutletContext<RecipeOutletContext>();

  return (
    <div>
      <p className="mb-4 text-sm font-medium text-stone-500">Serves {recipe.serves}</p>
      {recipe.description ? (
        <p className="whitespace-pre-line text-stone-700">{recipe.description}</p>
      ) : (
        <p className="text-stone-400">No description yet.</p>
      )}
    </div>
  );
}
