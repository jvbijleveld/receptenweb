import { useState } from 'react';
import type { Recipe } from '../types/recipe';
import { formatRecipeText, mailUrl, whatsAppUrl } from '../utils/shareRecipe';

type CopyStatus = 'idle' | 'copied' | 'failed';

/** De keuzes voor als de browser geen deelmenu heeft. */
export function ShareOptions({ recipe }: { recipe: Recipe }) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle');
  const text = formatRecipeText(recipe);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
  }

  return (
    <div role="group" aria-label="Delen via" className="basis-full">
      <div className="flex flex-wrap gap-x-2">
        <a
          href={whatsAppUrl(text)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary"
        >
          WhatsApp
        </a>
        <a href={mailUrl(recipe.name, text)} className="btn btn-secondary">
          E-mail
        </a>
        <button type="button" onClick={handleCopy} className="btn btn-secondary">
          Kopiëren
        </button>
      </div>
      {/* Staat er altijd, zodat een schermlezer de melding voorleest zodra die verschijnt. */}
      <p role="status" className="text-lg leading-(--line) text-pencil">
        {copyStatus === 'copied' && 'Gekopieerd'}
      </p>
      {copyStatus === 'failed' && (
        <p className="error" role="alert">
          Kon het recept niet kopiëren. Probeer het opnieuw.
        </p>
      )}
    </div>
  );
}
