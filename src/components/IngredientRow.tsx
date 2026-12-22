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
    <div className="mb-(--line) flex flex-wrap gap-x-2 sm:mb-0">
      <input
        {...register(`${namePrefix}.ingredientName`)}
        placeholder="Ingrediënt"
        aria-label="Ingrediënt"
        className="field basis-full sm:flex-1 sm:basis-0"
      />
      <input
        type="number"
        {...register(`${namePrefix}.amount`)}
        aria-label="Hoeveelheid"
        className="field w-18"
      />
      <select
        {...register(`${namePrefix}.unit`)}
        aria-label="Eenheid"
        className="field w-auto flex-1 sm:w-30 sm:flex-none"
      >
        {UNITS.map((unit) => (
          <option key={unit} value={unit}>
            {UNIT_LABELS[unit]}
          </option>
        ))}
      </select>
      <button type="button" onClick={onRemove} className="remove" aria-label="Ingrediënt verwijderen">
        ✕
      </button>
      {ingredientErrors?.ingredientName && (
        <p className="error basis-full">{ingredientErrors.ingredientName.message}</p>
      )}
      {ingredientErrors?.amount && (
        <p className="error basis-full">{ingredientErrors.amount.message}</p>
      )}
    </div>
  );
}
