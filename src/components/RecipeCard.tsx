import { Link } from 'react-router-dom';
import type { Recipe } from '../types/recipe';

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const initial = recipe.name.trim().charAt(0).toUpperCase() || '?';

  return (
    <Link
      to={`/recipes/${recipe.id}`}
      className="flex min-h-11 items-center gap-3 bg-white px-4 py-3 transition hover:bg-stone-50"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-sm font-semibold text-orange-700">
        {initial}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-base font-semibold text-stone-900">{recipe.name}</h2>
        <p className="truncate text-sm text-stone-500">
          Voor {recipe.serves} personen
          {recipe.description ? ` · ${recipe.description}` : ''}
        </p>
      </div>
      <span className="shrink-0 text-stone-300">›</span>
    </Link>
  );
}
