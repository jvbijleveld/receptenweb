import type { Recipe } from '../types/recipe';
import { formatIngredient } from '../utils/formatIngredient';
import { formatInstructionDetails } from '../utils/formatInstruction';

export function InstructionList({ recipe }: { recipe: Recipe }) {
  const steps = [...recipe.instructions].sort((a, b) => a.step - b.step);

  if (steps.length === 0) {
    return <p className="text-pencil">Nog geen instructies.</p>;
  }

  return (
    <ol>
      {steps.map((instruction, index) => (
        <li key={instruction.id ?? index} className="relative">
          <span className="in-margin">{instruction.step}</span>
          {instruction.description && <p className="wrap-break-word">{instruction.description}</p>}
          <p className="text-lg leading-(--line) text-pencil">
            <span className="text-marker">{formatInstructionDetails(instruction)}</span>
            {instruction.ingredients.length > 0 &&
              ` — ${instruction.ingredients.map(formatIngredient).join(', ')}`}
          </p>
        </li>
      ))}
    </ol>
  );
}
