import { useOutletContext } from 'react-router-dom';
import type { RecipeOutletContext } from './RecipeDetailLayout';
import { ACTION_LABELS, UNIT_LABELS } from '../types/recipe';

export function RecipeInstructionsView() {
  const { recipe } = useOutletContext<RecipeOutletContext>();
  const steps = [...recipe.instructions].sort((a, b) => a.step - b.step);

  if (steps.length === 0) {
    return <p className="text-stone-400">Nog geen instructies.</p>;
  }

  return (
    <ol className="space-y-4">
      {steps.map((instruction, index) => (
        <li key={instruction.id ?? index} className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="mb-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-100 text-xs font-semibold text-orange-700">
              {instruction.step}
            </span>
            <span className="text-sm font-semibold text-stone-900">
              {ACTION_LABELS[instruction.action]}
            </span>
            {instruction.duration > 0 && (
              <span className="text-xs text-stone-500">· {instruction.duration} min</span>
            )}
            {instruction.appliance && (
              <span className="text-xs text-stone-500">· {instruction.appliance}</span>
            )}
          </div>

          {instruction.description && (
            <p className="mb-2 text-stone-700">{instruction.description}</p>
          )}

          {instruction.ingredients.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {instruction.ingredients.map((ingredient, ingredientIndex) => (
                <li
                  key={ingredient.id ?? ingredientIndex}
                  className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-600"
                >
                  {ingredient.ingredientName}
                  {ingredient.unit !== 'TO_TASTE' && ingredient.unit !== 'SNIF'
                    ? ` — ${ingredient.amount} ${UNIT_LABELS[ingredient.unit].toLowerCase()}`
                    : ` — ${UNIT_LABELS[ingredient.unit].toLowerCase()}`}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}
