import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { ACTIONS, ACTION_LABELS } from '../types/recipe';
import { emptyIngredient, type RecipeFormValues } from '../pages/recipeFormSchema';
import { IngredientRow } from './IngredientRow';

interface InstructionAccordionItemProps {
  instructionIndex: number;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}

export function InstructionAccordionItem({
  instructionIndex,
  isExpanded,
  onToggle,
  onRemove,
}: InstructionAccordionItemProps) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<RecipeFormValues>();

  const { fields: ingredientFields, append, remove } = useFieldArray({
    control,
    name: `instructions.${instructionIndex}.ingredients`,
  });

  const description = useWatch({ control, name: `instructions.${instructionIndex}.description` });
  const instructionErrors = errors.instructions?.[instructionIndex];

  return (
    <div className="rounded-xl border border-stone-200 bg-white">
      <div className="flex items-center gap-2 p-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex min-h-11 flex-1 items-center gap-2 text-left"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-semibold text-orange-700">
            {instructionIndex + 1}
          </span>
          <span className="truncate text-sm font-medium text-stone-800">
            {description || 'Nieuwe instructie'}
          </span>
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="flex min-h-11 items-center px-2 text-sm text-stone-400 hover:text-red-600"
          aria-label="Instructie verwijderen"
        >
          ✕
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-3 border-t border-stone-200 p-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-500">Beschrijving</label>
            <textarea
              {...register(`instructions.${instructionIndex}.description`)}
              rows={2}
              className="min-h-11 w-full rounded-md border border-stone-300 px-2 py-2 text-sm focus:border-orange-400 focus:outline-none"
            />
            {instructionErrors?.description && (
              <p className="mt-1 text-xs text-red-600">{instructionErrors.description.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-500">Actie</label>
              <select
                {...register(`instructions.${instructionIndex}.action`)}
                className="min-h-11 w-full rounded-md border border-stone-300 px-2 text-sm focus:border-orange-400 focus:outline-none"
              >
                {ACTIONS.map((action) => (
                  <option key={action} value={action}>
                    {ACTION_LABELS[action]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-500">Duur (min)</label>
              <input
                type="number"
                {...register(`instructions.${instructionIndex}.duration`)}
                className="min-h-11 w-full rounded-md border border-stone-300 px-2 text-sm focus:border-orange-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-500">Apparaat</label>
            <input
              {...register(`instructions.${instructionIndex}.appliance`)}
              placeholder="bijv. oven, pan"
              className="min-h-11 w-full rounded-md border border-stone-300 px-2 text-sm focus:border-orange-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-500">Ingrediënten</label>
            <div className="space-y-2">
              {ingredientFields.map((field, ingredientIndex) => (
                <IngredientRow
                  key={field.id}
                  instructionIndex={instructionIndex}
                  ingredientIndex={ingredientIndex}
                  onRemove={() => remove(ingredientIndex)}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => append(emptyIngredient())}
              className="mt-2 min-h-11 rounded-md border border-dashed border-stone-300 px-3 text-sm text-stone-600 hover:border-orange-400 hover:text-orange-700"
            >
              + Ingrediënt toevoegen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
