import { Link } from 'react-router-dom';
import type { Recipe } from '../types/recipe';

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const initial = recipe.name.trim().charAt(0).toUpperCase() || '?';

  return (
    <Link
      to={`/recipes/${recipe.id}`}
      className="flex gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-orange-300 hover:shadow-md"
    >
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-xl font-semibold text-orange-700">
        {initial}
      </div>
      <div className="min-w-0">
        <h2 className="truncate text-lg font-semibold text-stone-900">{recipe.name}</h2>
        <p className="text-sm text-stone-500">Serves {recipe.serves}</p>
        {recipe.description && (
          <p className="mt-1 line-clamp-2 text-sm text-stone-600">{recipe.description}</p>
        )}
      </div>
    </Link>
  );
}
