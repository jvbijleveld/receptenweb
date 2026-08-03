import { Link, Outlet, useParams } from 'react-router-dom';
import { useRecipe } from '../hooks/useRecipe';
import { RecipeTabsNav } from '../components/RecipeTabsNav';
import type { Recipe } from '../types/recipe';

export interface RecipeOutletContext {
  recipe: Recipe;
}

export function RecipeDetailLayout() {
  const { recipeId } = useParams();
  const id = Number(recipeId);
  const { data: recipe, isLoading, isError } = useRecipe(id);

  if (isLoading) {
    return <p className="mx-auto max-w-3xl px-4 py-6 text-stone-500">Loading recipe…</p>;
  }

  if (isError || !recipe) {
    return <p className="mx-auto max-w-3xl px-4 py-6 text-red-600">Could not load this recipe.</p>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <Link to="/" className="text-sm text-stone-500 hover:text-stone-700">
            ← All recipes
          </Link>
          <h1 className="truncate text-2xl font-semibold text-stone-900">{recipe.name}</h1>
        </div>
        <Link
          to={`/recipes/${id}/edit`}
          className="flex min-h-11 shrink-0 items-center rounded-lg border border-stone-300 px-4 text-sm font-medium text-stone-700 hover:bg-stone-100"
        >
          Edit
        </Link>
      </div>

      <RecipeTabsNav />

      <div className="pt-4">
        <Outlet context={{ recipe } satisfies RecipeOutletContext} />
      </div>
    </div>
  );
}
