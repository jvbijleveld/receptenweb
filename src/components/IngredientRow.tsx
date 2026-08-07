import { useFormContext } from 'react-hook-form';
import { UNITS, UNIT_LABELS } from '../types/recipe';
import type { RecipeFormValues } from '../pages/recipeFormSchema';

interface IngredientRowProps {
  instructionIndex: number;
  ingredientIndex: number;
  onRemove: () => void;
}

export function IngredientRow({
  instructionIndex,
  ingredientIndex,
  onRemove,
}: IngredientRowProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<RecipeFormValues>();
  const namePrefix = `instructions.${instructionIndex}.ingredients.${ingredientIndex}` as const;
  const ingredientErrors =
    errors.instructions?.[instructionIndex]?.ingredients?.[ingredientIndex];

  return (
    <div className="flex flex-wrap items-start gap-2 rounded-lg bg-stone-50 p-2">
      <div className="min-w-0 flex-1">
        <input
          {...register(`${namePrefix}.ingredientName`)}
          placeholder="Ingrediënt"
          className="min-h-11 w-full rounded-md border border-stone-300 px-2 text-sm focus:border-orange-400 focus:outline-none"
        />
        {ingredientErrors?.ingredientName && (
          <p className="mt-1 text-xs text-red-600">{ingredientErrors.ingredientName.message}</p>
        )}
      </div>
      <input
        type="number"
        {...register(`${namePrefix}.amount`)}
        placeholder="Hvh"
        className="min-h-11 w-20 rounded-md border border-stone-300 px-2 text-sm focus:border-orange-400 focus:outline-none"
      />
      <select
        {...register(`${namePrefix}.unit`)}
        className="min-h-11 rounded-md border border-stone-300 px-2 text-sm focus:border-orange-400 focus:outline-none"
      >
        {UNITS.map((unit) => (
          <option key={unit} value={unit}>
            {UNIT_LABELS[unit]}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={onRemove}
        className="flex min-h-11 items-center px-2 text-sm text-stone-400 hover:text-red-600"
        aria-label="Ingrediënt verwijderen"
      >
        ✕
      </button>
    </div>
  );
}
