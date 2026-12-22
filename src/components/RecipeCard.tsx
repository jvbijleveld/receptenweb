import { Link } from 'react-router-dom';
import type { Recipe } from '../types/recipe';

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const initial = recipe.name.trim().charAt(0).toUpperCase() || '?';

  return (
    <li>
      <Link to={`/recipes/${recipe.id}`} className="group relative block">
        <span className="in-margin font-marker text-2xl leading-(--line) text-marker" aria-hidden="true">
          {initial}
        </span>
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-2xl leading-(--line) decoration-redpen decoration-2 underline-offset-4 group-hover:underline">
            {recipe.name}
          </span>
          <span className="shrink-0 text-marker">{recipe.serves} pers</span>
        </span>
        <span className="block h-(--line) truncate text-lg leading-(--line) text-pencil">
          {recipe.description}
        </span>
      </Link>
    </li>
  );
}
