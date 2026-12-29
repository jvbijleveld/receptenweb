import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { useMarkRecipeMade } from '../hooks/useMarkRecipeMade';
import { retryHint } from '../offline/OfflineError';
import { ACTION_LABELS, type Ingredient, type Recipe } from '../types/recipe';
import { formatIngredient } from '../utils/formatIngredient';

const MIN_SWIPE_DISTANCE = 60;

interface CookingWizardProps {
  recipe: Recipe;
  recipeId: string;
  onClose: () => void;
}

export function CookingWizard({ recipe, recipeId, onClose }: CookingWizardProps) {
  const steps = [...recipe.instructions].sort((a, b) => a.step - b.step);
  const [index, setIndex] = useState(0);
  const markAsMade = useMarkRecipeMade(recipeId);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  // Na de laatste stap volgt nog de vraag of het recept gekookt is.
  const isFinished = index >= steps.length;
  const current = steps[index];
  const next = steps[index + 1];

  useEffect(() => {
    if (!dialogRef.current?.open) {
      dialogRef.current?.showModal();
    }
  }, []);

  // Zo leest een schermlezer elke nieuwe stap voor.
  useEffect(() => {
    headingRef.current?.focus();
  }, [index]);

  function goTo(newIndex: number) {
    setIndex(Math.min(Math.max(newIndex, 0), steps.length));
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowRight') goTo(index + 1);
    if (event.key === 'ArrowLeft') goTo(index - 1);
  }

  function handleTouchStart(event: TouchEvent) {
    const { clientX, clientY } = event.touches[0];
    // Met twee vingers zoomt iemand in; dat is geen veeg.
    touchStart.current = event.touches.length === 1 ? { x: clientX, y: clientY } : null;
  }

  function handleTouchEnd(event: TouchEvent) {
    if (!touchStart.current) return;
    const dx = event.changedTouches[0].clientX - touchStart.current.x;
    const dy = event.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) >= MIN_SWIPE_DISTANCE && Math.abs(dx) > 2 * Math.abs(dy)) {
      goTo(dx < 0 ? index + 1 : index - 1);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="wizard"
      aria-labelledby="wizard-heading"
      onClose={onClose}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <header className="wizard-bar justify-between">
        <span className="truncate text-pencil">{recipe.name}</span>
        <button type="button" onClick={onClose} className="remove" aria-label="Stoppen met koken">
          ✕
        </button>
      </header>
      <progress
        className="wizard-progress"
        value={Math.min(index + 1, steps.length)}
        max={steps.length}
        aria-label="Voortgang"
      />

      {/* De key zorgt dat elke stap weer bovenaan begint. */}
      <div key={index} className="wizard-page">
        <h2 ref={headingRef} id="wizard-heading" tabIndex={-1} className="title outline-none">
          {isFinished ? 'Klaar!' : `Stap ${index + 1} van ${steps.length}`}
        </h2>

        {isFinished ? (
          <FinishedStep mutation={markAsMade} onClose={onClose} />
        ) : (
          <>
            <p className="mt-(--line) text-[1.7rem] wrap-break-word">
              {current.description || ACTION_LABELS[current.action]}
            </p>
            <p className="text-marker">
              {ACTION_LABELS[current.action]}
              {current.duration > 0 && ` · ${current.duration} min`}
            </p>
            {current.appliance && <p>– {current.appliance}</p>}
            <IngredientList ingredients={current.ingredients} />

            <section className="mt-(--line)">
              <h3 className="marker-note">
                {next ? 'Leg klaar voor de volgende stap' : 'Dit is de laatste stap'}
              </h3>
              {next &&
                (next.ingredients.length > 0 ? (
                  <IngredientList ingredients={next.ingredients} />
                ) : (
                  <p className="text-pencil">Geen ingrediënten nodig.</p>
                ))}
            </section>
          </>
        )}
      </div>

      <footer className="wizard-bar">
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
          className="btn btn-secondary flex-1"
        >
          ← Vorige
        </button>
        {!isFinished && (
          <button type="button" onClick={() => goTo(index + 1)} className="btn btn-primary flex-1">
            {next ? 'Volgende →' : 'Afronden →'}
          </button>
        )}
      </footer>
    </dialog>
  );
}

function IngredientList({ ingredients }: { ingredients: Ingredient[] }) {
  return (
    <ul>
      {ingredients.map((ingredient, index) => (
        <li key={ingredient.id ?? index} className="wrap-break-word">
          – {formatIngredient(ingredient)}
        </li>
      ))}
    </ul>
  );
}

interface FinishedStepProps {
  mutation: ReturnType<typeof useMarkRecipeMade>;
  onClose: () => void;
}

function FinishedStep({ mutation, onClose }: FinishedStepProps) {
  if (mutation.isSuccess) {
    return (
      <div role="status" className="mt-(--line)">
        <p className="marker-note">Genoteerd. Eet smakelijk!</p>
        <button type="button" onClick={onClose} className="btn btn-primary">
          Sluiten
        </button>
      </div>
    );
  }

  return (
    <div className="mt-(--line)">
      <p className="text-[1.7rem]">Wil je dit recept als gekookt markeren?</p>
      <div className="flex flex-wrap gap-x-3">
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="btn btn-primary"
        >
          Ja, gekookt!
        </button>
        <button type="button" onClick={onClose} className="btn btn-secondary">
          Nee, sluiten
        </button>
      </div>
      {mutation.isError && (
        <p className="error" role="alert">
          Kon het recept niet als gekookt markeren. {retryHint(mutation.error)}
        </p>
      )}
    </div>
  );
}
