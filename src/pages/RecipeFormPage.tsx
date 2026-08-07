import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FormProvider, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRecipe } from '../hooks/useRecipe';
import { useCreateRecipe } from '../hooks/useCreateRecipe';
import { useUpdateRecipe } from '../hooks/useUpdateRecipe';
import { InstructionAccordionItem } from '../components/InstructionAccordionItem';
import {
  emptyInstruction,
  recipeFormSchema,
  type RecipeFormOutput,
  type RecipeFormValues,
} from './recipeFormSchema';
import type { Recipe } from '../types/recipe';

const DEFAULT_VALUES: RecipeFormValues = {
  name: '',
  description: '',
  serves: 4,
  instructions: [emptyInstruction(1)],
};

export function RecipeFormPage() {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const isEditMode = recipeId !== undefined;
  const editId = isEditMode ? Number(recipeId) : undefined;

  const { data: existingRecipe, isLoading } = useRecipe(editId ?? Number.NaN);
  const createMutation = useCreateRecipe();
  const updateMutation = useUpdateRecipe(editId ?? -1);

  const methods = useForm<RecipeFormValues, unknown, RecipeFormOutput>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: DEFAULT_VALUES,
    values: existingRecipe ? (existingRecipe as RecipeFormValues) : undefined,
  });

  const { fields, append, remove } = useFieldArray({
    control: methods.control,
    name: 'instructions',
  });

  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  if (isEditMode && isLoading) {
    return <p className="mx-auto max-w-3xl px-4 py-6 text-stone-500">Recept laden…</p>;
  }

  async function onSubmit(values: RecipeFormOutput) {
    const payload: Recipe = {
      ...values,
      instructions: values.instructions.map((instruction, index) => ({
        ...instruction,
        step: index + 1,
      })),
    };

    if (isEditMode && editId !== undefined) {
      await updateMutation.mutateAsync(payload);
      navigate(`/recipes/${editId}/description`);
    } else {
      const created = await createMutation.mutateAsync(payload);
      navigate(`/recipes/${created.id}/description`);
    }
  }

  function handleAddInstruction() {
    append(emptyInstruction(fields.length + 1));
    setExpandedIndex(fields.length);
  }

  function handleRemoveInstruction(index: number) {
    remove(index);
    setExpandedIndex((current) => (current === index ? null : current));
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-semibold text-stone-900">
        {isEditMode ? 'Recept bewerken' : 'Nieuw recept'}
      </h1>

      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-500">Naam</label>
            <input
              {...methods.register('name')}
              className="min-h-11 w-full rounded-md border border-stone-300 px-3 text-sm focus:border-orange-400 focus:outline-none"
            />
            {methods.formState.errors.name && (
              <p className="mt-1 text-xs text-red-600">{methods.formState.errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-500">Aantal personen</label>
              <input
                type="number"
                {...methods.register('serves')}
                className="min-h-11 w-full rounded-md border border-stone-300 px-3 text-sm focus:border-orange-400 focus:outline-none"
              />
              {methods.formState.errors.serves && (
                <p className="mt-1 text-xs text-red-600">{methods.formState.errors.serves.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-500">Beschrijving</label>
            <textarea
              {...methods.register('description')}
              rows={3}
              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-orange-400 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-medium text-stone-500">Instructies</label>
              {methods.formState.errors.instructions?.message && (
                <p className="text-xs text-red-600">
                  {methods.formState.errors.instructions.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              {fields.map((field, index) => (
                <InstructionAccordionItem
                  key={field.id}
                  instructionIndex={index}
                  isExpanded={expandedIndex === index}
                  onToggle={() => setExpandedIndex((current) => (current === index ? null : index))}
                  onRemove={() => handleRemoveInstruction(index)}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleAddInstruction}
              className="mt-2 min-h-11 rounded-md border border-dashed border-stone-300 px-3 text-sm text-stone-600 hover:border-orange-400 hover:text-orange-700"
            >
              + Instructie toevoegen
            </button>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="min-h-11 w-full rounded-lg bg-orange-600 px-4 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
          >
            {isSaving ? 'Opslaan…' : 'Recept opslaan'}
          </button>
        </form>
      </FormProvider>
    </div>
  );
}
