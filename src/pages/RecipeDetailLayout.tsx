import { useState } from 'react';
import { Link, Outlet, useParams } from 'react-router-dom';
import { isNotFound } from '../api/client';
import { useIsOwner } from '../auth/useIsOwner';
import { useRecipe } from '../hooks/useRecipe';
import { useMadeSummary } from '../hooks/useMadeSummary';
import { useMarkRecipeMade } from '../hooks/useMarkRecipeMade';
import { useIsOnline } from '../hooks/useIsOnline';
import { useIsSpread } from '../hooks/useIsSpread';
import { CookingWizard } from '../components/CookingWizard';
import { InstructionList } from '../components/InstructionList';
import { Notebook } from '../components/Notebook';
import { RecipeNote } from '../components/RecipeNote';
import { ShareButton } from '../components/ShareButton';
import { ShareOptions } from '../components/ShareOptions';
import { ShoppingList } from '../components/ShoppingList';
import { RecipeTabsNav } from '../components/RecipeTabsNav';
import { retryHint } from '../offline/OfflineError';
import { formatMadeSummary } from '../utils/formatMadeSummary';
import type { Recipe } from '../types/recipe';

export interface RecipeOutletContext {
  recipe: Recipe;
}

export function RecipeDetailLayout() {
  const { recipeId: id = '' } = useParams();
  const { data: recipe, isLoading, error } = useRecipe(id);
  const isOnline = useIsOnline();
  const isOwner = useIsOwner(recipe);
  const isSpread = useIsSpread();
  const [isCooking, setIsCooking] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const markAsMade = useMarkRecipeMade(id);
  const { data: madeSummary } = useMadeSummary(id);

  function handleMarkAsMade() {
    // Offline is er niets te bevestigen; dan volgt meteen de melding dat er internet nodig is.
    if (!isOnline || window.confirm('Weet je zeker dat je dit recept als gekookt wilt markeren?')) {
      markAsMade.mutate();
    }
  }

  if (isLoading) {
    return (
      <Notebook>
        <p className="text-pencil">Recept laden…</p>
      </Notebook>
    );
  }

  // Mislukt alleen het verversen, dan blijft het recept (en de kookwizard) gewoon staan.
  // Bestaat het recept niet meer, dan alleen zolang iemand aan het koken is.
  if (!recipe || (isNotFound(error) && !isCooking)) {
    return <RecipeUnavailable />;
  }

  const header = (
    <>
      <div className="mb-(--line) flex items-start justify-between gap-3">
        <Link to="/" className="link">
          ← Recepten
        </Link>
        <span className="circled">{recipe.serves} pers</span>
      </div>
      <h1 className="title">{recipe.name}</h1>
      {/* Houdt de regel vast tijdens het laden, zodat de knoppen niet verspringen. */}
      <p className="min-h-(--line) text-lg leading-(--line) text-pencil" aria-live="polite">
        {madeSummary && formatMadeSummary(madeSummary)}
      </p>
      <div className="mb-(--line) flex flex-wrap gap-x-2 lg:mb-0">
        {recipe.instructions.length > 0 && (
          <button type="button" onClick={() => setIsCooking(true)} className="btn btn-primary">
            Koken
          </button>
        )}
        <button
          type="button"
          onClick={handleMarkAsMade}
          disabled={markAsMade.isPending}
          className="btn btn-secondary"
        >
          Gekookt!
        </button>
        <ShareButton recipe={recipe} isOpen={isShareOpen} onOpenChange={setIsShareOpen} />
        {isOwner && (
          <Link to={`/recipes/${id}/edit`} className="btn btn-secondary">
            Bewerken
          </Link>
        )}
        {isShareOpen && <ShareOptions recipe={recipe} />}
      </div>
      {markAsMade.isError && (
        <p className="error" role="alert">
          Kon het recept niet als gekookt markeren. {retryHint(markAsMade.error)}
        </p>
      )}
      {isCooking && (
        <CookingWizard recipe={recipe} recipeId={id} onClose={() => setIsCooking(false)} />
      )}
    </>
  );

  if (isSpread) {
    return (
      <Notebook
        right={
          <>
            <h2 className="mb-(--line) text-2xl leading-(--line)">Instructies</h2>
            <InstructionList recipe={recipe} />
          </>
        }
      >
        {header}
        <div className="mt-(--line)">
          <RecipeNote description={recipe.description} />
        </div>
        <h2 className="mt-(--line) text-2xl leading-(--line)">Ingrediënten</h2>
        <ShoppingList recipe={recipe} />
      </Notebook>
    );
  }

  return (
    <Notebook>
      {header}
      <RecipeTabsNav />
      <Outlet context={{ recipe } satisfies RecipeOutletContext} />
    </Notebook>
  );
}

function RecipeUnavailable() {
  const isOnline = useIsOnline();

  return (
    <Notebook>
      <p className="text-redpen">
        {isOnline ? 'Kon dit recept niet laden.' : 'Dit recept is niet offline beschikbaar.'}
      </p>
      <Link to="/" className="link">
        ← Recepten
      </Link>
    </Notebook>
  );
}
