import { Link, Outlet, useParams } from 'react-router-dom';
import { useRecipe } from '../hooks/useRecipe';
import { useMarkRecipeMade } from '../hooks/useMarkRecipeMade';
import { RecipeTabsNav } from '../components/RecipeTabsNav';
import type { Recipe } from '../types/recipe';

export interface RecipeOutletContext {
  recipe: Recipe;
}

export function RecipeDetailLayout() {
  const { recipeId } = useParams();
  const id = Number(recipeId);
  const { data: recipe, isLoading, isError } = useRecipe(id);
  const markAsMade = useMarkRecipeMade(id);

  function handleMarkAsMade() {
    if (window.confirm('Weet je zeker dat je dit recept als gekookt wilt markeren?')) {
      markAsMade.mutate();
    }
  }

  if (isLoading) {
    return <p className="mx-auto max-w-3xl px-4 py-6 text-stone-500">Recept laden…</p>;
  }

  if (isError || !recipe) {
    return <p className="mx-auto max-w-3xl px-4 py-6 text-red-600">Kon dit recept niet laden.</p>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <Link to="/" className="text-sm text-stone-500 hover:text-stone-700">
            ← Alle recepten
          </Link>
          <h1 className="truncate text-2xl font-semibold text-stone-900">{recipe.name}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleMarkAsMade}
            disabled={markAsMade.isPending}
            className="flex min-h-11 items-center rounded-lg bg-orange-600 px-4 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
          >
            Gekookt!
          </button>
          <Link
            to={`/recipes/${id}/edit`}
            className="flex min-h-11 items-center rounded-lg border border-stone-300 px-4 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            Bewerken
          </Link>
        </div>
      </div>

      <RecipeTabsNav />

      <div className="pt-4">
        <Outlet context={{ recipe } satisfies RecipeOutletContext} />
      </div>
    </div>
  );
}
