import type { Recipe } from '../types/recipe';
import { formatRecipeText } from '../utils/shareRecipe';

/**
 * AbortError: de gebruiker sloot het deelmenu zelf.
 * InvalidStateError: er is nog een keer geklikt terwijl het deelmenu al openstaat.
 */
const HARMLESS_ERRORS: ReadonlySet<string> = new Set(['AbortError', 'InvalidStateError']);

interface ShareButtonProps {
  recipe: Recipe;
  /** Of de rij met keuzes (ShareOptions) openstaat. */
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Opent het deelmenu van het toestel, of de rij met keuzes als dat er niet is of niet werkt. */
export function ShareButton({ recipe, isOpen, onOpenChange }: ShareButtonProps) {
  const canShare = 'share' in navigator;

  async function handleClick() {
    if (isOpen || !canShare) {
      onOpenChange(!isOpen);
      return;
    }
    try {
      await navigator.share({ title: recipe.name, text: formatRecipeText(recipe) });
    } catch (error) {
      if (!(error instanceof DOMException && HARMLESS_ERRORS.has(error.name))) {
        onOpenChange(true);
      }
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      // Met een deelmenu klapt er niets uit, tenzij dat menu mislukte.
      aria-expanded={canShare && !isOpen ? undefined : isOpen}
      className="btn btn-secondary"
    >
      Delen
    </button>
  );
}
