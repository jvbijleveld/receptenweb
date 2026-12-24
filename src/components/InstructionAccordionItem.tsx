import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { ACTIONS, ACTION_LABELS } from '../types/recipe';
import { emptyIngredient, type RecipeFormValues } from '../pages/recipeFormSchema';
import { IngredientRow } from './IngredientRow';

interface InstructionAccordionItemProps {
  instructionIndex: number;
  isFirst: boolean;
  isLast: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
}

export function InstructionAccordionItem({
  instructionIndex,
  isFirst,
  isLast,
  isExpanded,
  onToggle,
  onMove,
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
    <div className="relative">
      <div className="flex">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          className="flex min-w-0 flex-1 cursor-pointer text-left"
        >
          <span className="in-margin">{instructionIndex + 1}</span>
          <span className={`truncate ${instructionErrors ? 'text-redpen' : ''}`}>
            {description || 'Nieuwe instructie'}
          </span>
        </button>
        {/* aria-disabled in plaats van disabled: anders raakt de knop de focus kwijt bij de eerste of laatste plek. */}
        <button
          type="button"
          onClick={() => !isFirst && onMove(-1)}
          aria-disabled={isFirst}
          className="move"
          aria-label="Instructie omhoog verplaatsen"
        >
          ↑
        </button>
        <button
          type="button"
          onClick={() => !isLast && onMove(1)}
          aria-disabled={isLast}
          className="move"
          aria-label="Instructie omlaag verplaatsen"
        >
          ↓
        </button>
        <button type="button" onClick={onRemove} className="remove" aria-label="Instructie verwijderen">
          ✕
        </button>
      </div>

      {isExpanded && (
        <div className="mb-(--line)">
          <label className="block">
            <span className="label">Beschrijving</span>
            <textarea
              {...register(`instructions.${instructionIndex}.description`)}
              rows={2}
              className="field"
            />
          </label>
          {instructionErrors?.description && (
            <p className="error">{instructionErrors.description.message}</p>
          )}

          <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-[2fr_1fr_2fr]">
            <label className="block max-sm:col-span-2">
              <span className="label">Actie</span>
              <select {...register(`instructions.${instructionIndex}.action`)} className="field">
                {ACTIONS.map((action) => (
                  <option key={action} value={action}>
                    {ACTION_LABELS[action]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">Duur (min)</span>
              <input
                type="number"
                {...register(`instructions.${instructionIndex}.duration`)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Apparaat</span>
              <input
                {...register(`instructions.${instructionIndex}.appliance`)}
                placeholder="bijv. oven, pan"
                className="field"
              />
            </label>
          </div>
          {instructionErrors?.duration && (
            <p className="error">{instructionErrors.duration.message}</p>
          )}
          {instructionErrors?.appliance && (
            <p className="error">{instructionErrors.appliance.message}</p>
          )}

          <p className="label">Ingrediënten</p>
          {ingredientFields.map((field, ingredientIndex) => (
            <IngredientRow
              key={field.id}
              instructionIndex={instructionIndex}
              ingredientIndex={ingredientIndex}
              onRemove={() => remove(ingredientIndex)}
            />
          ))}
          <button type="button" onClick={() => append(emptyIngredient())} className="btn btn-secondary">
            + Ingrediënt toevoegen
          </button>
        </div>
      )}
    </div>
  );
}
