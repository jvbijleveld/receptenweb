const MAX_NOTE_LENGTH = 140;

/** Korte beschrijvingen staan als stiftnotitie schuin op het blad; lange blijven gewoon leesbaar. */
export function RecipeNote({ description }: { description: string }) {
  if (!description) {
    return <p className="text-pencil">Nog geen beschrijving.</p>;
  }
  if (description.length > MAX_NOTE_LENGTH) {
    return <p className="whitespace-pre-line wrap-break-word">{description}</p>;
  }
  return <p className="marker-note -rotate-4">{description}</p>;
}
