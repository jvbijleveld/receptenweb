import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FormProvider, useFieldArray, useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRecipe } from '../hooks/useRecipe';
import { useCreateRecipe } from '../hooks/useCreateRecipe';
import { useDeleteRecipe } from '../hooks/useDeleteRecipe';
import { ApiError } from '../api/client';
import { useIsOwner } from '../auth/useIsOwner';
import { useUpdateRecipe } from '../hooks/useUpdateRecipe';
import { useIsOnline } from '../hooks/useIsOnline';
import { Notebook } from '../components/Notebook';
import { InstructionAccordionItem } from '../components/InstructionAccordionItem';
import { retryHint } from '../offline/OfflineError';
import {
  emptyInstruction,
  recipeFormSchema,
  toFormValues,
  type RecipeFormOutput,
  type RecipeFormValues,
} from './recipeFormSchema';
import type { Recipe } from '../types/recipe';

/** De API staat elke receptnaam maar één keer toe. */
function isDuplicateName(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409;
}

const DEFAULT_VALUES: RecipeFormValues = {
  name: '',
  description: '',
  serves: 4,
  instructions: [emptyInstruction(1)],
};

export function RecipeFormPage() {
  const { recipeId: editId } = useParams();
  const navigate = useNavigate();
  const isEditMode = editId !== undefined;

  const { data: recipe, dataUpdatedAt, isFetching } = useRecipe(editId);
  const isOnline = useIsOnline();
  // Een oudere versie, bewaard of nog in het geheugen, zou bij opslaan nieuwere wijzigingen overschrijven.
  const [openedAt] = useState(() => Date.now());
  const existingRecipe = dataUpdatedAt >= openedAt ? recipe : undefined;
  const createMutation = useCreateRecipe();
  const updateMutation = useUpdateRecipe(editId ?? '');
  const deleteMutation = useDeleteRecipe(editId ?? '');
  const isOwner = useIsOwner(existingRecipe);

  // Opslaan nummert de stappen op volgorde van het formulier, dus die moet kloppen met `step`.
  const existingValues = useMemo(
    () => existingRecipe && toFormValues(existingRecipe),
    [existingRecipe],
  );

  const methods = useForm<RecipeFormValues, unknown, RecipeFormOutput>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: DEFAULT_VALUES,
  });

  // Niet via `values`: dat zou bij verversen op de achtergrond ook ingevulde gegevens overschrijven.
  const { reset } = methods;
  const { isDirty } = methods.formState;
  useEffect(() => {
    if (existingValues && !isDirty) {
      reset(existingValues);
    }
  }, [existingValues, isDirty, reset]);

  const { fields, append, move, remove } = useFieldArray({
    control: methods.control,
    name: 'instructions',
  });

  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  // Zonder geladen recept zou opslaan het bestaande recept met een leeg formulier overschrijven.
  if (isEditMode && !existingRecipe) {
    return <RecipeNotLoaded recipeId={editId} isFetching={isFetching} />;
  }

  if (isEditMode && !isOwner) {
    return (
      <Notebook>
        <p className="text-redpen">Alleen de eigenaar kan dit recept bewerken.</p>
        <Link to={`/recipes/${editId}`} className="link">
          ← Terug naar recept
        </Link>
      </Notebook>
    );
  }

  // Een melding in een dichtgeklapte stap is niet te zien; klap de eerste foute stap open.
  function onInvalid({ instructions }: FieldErrors<RecipeFormValues>) {
    const firstInvalid = Array.isArray(instructions) ? instructions.findIndex(Boolean) : -1;
    if (firstInvalid >= 0) {
      setExpandedIndex(firstInvalid);
    }
  }

  function handleSaveError(error: unknown) {
    if (isDuplicateName(error)) {
      methods.setError(
        'name',
        { type: 'duplicate', message: 'Er bestaat al een recept met deze naam' },
        { shouldFocus: true },
      );
    }
  }

  function onSubmit(values: RecipeFormOutput) {
    const payload: Recipe = {
      ...values,
      instructions: values.instructions.map((instruction, index) => ({
        ...instruction,
        step: index + 1,
      })),
    };

    if (isEditMode) {
      updateMutation.mutate(payload, {
        onSuccess: () => navigate(`/recipes/${editId}/description`),
        onError: handleSaveError,
      });
    } else {
      createMutation.mutate(payload, {
        onSuccess: (created) => navigate(`/recipes/${created.id}/description`),
        onError: handleSaveError,
      });
    }
  }

  function handleAddInstruction() {
    append(emptyInstruction(fields.length + 1));
    setExpandedIndex(fields.length);
  }

  function handleMoveInstruction(from: number, to: number) {
    move(from, to);
    // De geopende stap blijft open, ook als die van plek wisselt.
    setExpandedIndex((current) => {
      if (current === from) return to;
      return current === to ? from : current;
    });
  }

  function handleRemoveInstruction(index: number) {
    remove(index);
    setExpandedIndex((current) => {
      if (current === null || current === index) return null;
      return current > index ? current - 1 : current;
    });
  }

  function handleDelete() {
    // Offline is er niets te bevestigen; dan volgt meteen de melding dat er internet nodig is.
    if (!isOnline || window.confirm(`Weet je het zeker? "${existingRecipe?.name}" wordt definitief verwijderd.`)) {
      deleteMutation.mutate(undefined, { onSuccess: () => navigate('/', { replace: true }) });
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const failure = createMutation.error ?? updateMutation.error;
  // Een dubbele naam staat al als melding bij het veld zelf.
  const saveError = failure && !isDuplicateName(failure) && (
    <p className="error" role="alert">
      Kon het recept niet opslaan. {retryHint(failure)}
    </p>
  );

  const deleteAction = isEditMode && (
    <>
      <button
        type="button"
        onClick={handleDelete}
        disabled={isSaving}
        className="btn btn-danger max-lg:w-full"
      >
        {deleteMutation.isPending ? 'Verwijderen…' : 'Recept verwijderen'}
      </button>
      {deleteMutation.isError && (
        <p className="error" role="alert">
          Kon het recept niet verwijderen. {retryHint(deleteMutation.error)}
        </p>
      )}
    </>
  );

  const { errors } = methods.formState;

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit, onInvalid)}>
        <Notebook
          right={
            <>
              <h2 className="text-2xl leading-(--line)">Instructies</h2>
              {errors.instructions?.message && <p className="error">{errors.instructions.message}</p>}
              <div className="mt-(--line)">
                {fields.map((field, index) => (
                  <InstructionAccordionItem
                    key={field.id}
                    instructionIndex={index}
                    isFirst={index === 0}
                    isLast={index === fields.length - 1}
                    isExpanded={expandedIndex === index}
                    onToggle={() => setExpandedIndex((current) => (current === index ? null : index))}
                    onMove={(offset) => handleMoveInstruction(index, index + offset)}
                    onRemove={() => handleRemoveInstruction(index)}
                  />
                ))}
              </div>
              <button type="button" onClick={handleAddInstruction} className="btn btn-secondary">
                + Instructie toevoegen
              </button>
              {/* Op smalle schermen hoort opslaan onderaan, na de instructies. */}
              <button type="submit" disabled={isSaving} className="btn btn-primary w-full lg:hidden">
                {isSaving && !deleteMutation.isPending ? 'Opslaan…' : 'Recept opslaan'}
              </button>
              <div className="lg:hidden">
                {saveError}
                {deleteAction}
              </div>
            </>
          }
        >
          <Link to={isEditMode ? `/recipes/${editId}` : '/'} className="link">
            ← {isEditMode ? 'Terug naar recept' : 'Recepten'}
          </Link>
          <h1 className="title my-(--line)">{isEditMode ? 'Recept bewerken' : 'Nieuw recept'}</h1>

          <label className="block">
            <span className="label">Naam</span>
            <input {...methods.register('name')} className="field" />
          </label>
          {errors.name && <p className="error" role="alert">{errors.name.message}</p>}

          <label className="mt-(--line) block w-40">
            <span className="label">Aantal personen</span>
            <input type="number" {...methods.register('serves')} className="field" />
          </label>
          {errors.serves && <p className="error">{errors.serves.message}</p>}

          <label className="my-(--line) block">
            <span className="label">Beschrijving</span>
            <textarea {...methods.register('description')} rows={3} className="field" />
          </label>

          <button type="submit" disabled={isSaving} className="btn btn-primary max-lg:hidden">
            {isSaving && !deleteMutation.isPending ? 'Opslaan…' : 'Recept opslaan'}
          </button>
          <div className="max-lg:hidden">
            {saveError}
            {deleteAction}
          </div>
        </Notebook>
      </form>
    </FormProvider>
  );
}

interface RecipeNotLoadedProps {
  recipeId: string;
  isFetching: boolean;
}

function RecipeNotLoaded({ recipeId, isFetching }: RecipeNotLoadedProps) {
  const isOnline = useIsOnline();

  if (!isOnline) {
    return (
      <Notebook>
        <p className="text-redpen">
          Bewerken kan alleen met internet, omdat de app eerst de laatste versie van het recept ophaalt.
        </p>
        <Link to={`/recipes/${recipeId}`} className="link">
          ← Terug naar recept
        </Link>
      </Notebook>
    );
  }

  if (isFetching) {
    return (
      <Notebook>
        <p className="text-pencil">Recept laden…</p>
      </Notebook>
    );
  }

  return (
    <Notebook>
      <p className="text-redpen">Kon dit recept niet laden.</p>
      <Link to="/" className="link">
        ← Recepten
      </Link>
    </Notebook>
  );
}
