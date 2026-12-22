import { useOutletContext } from 'react-router-dom';
import type { RecipeOutletContext } from './RecipeDetailLayout';
import { InstructionList } from '../components/InstructionList';

export function RecipeInstructionsView() {
  const { recipe } = useOutletContext<RecipeOutletContext>();

  return <InstructionList recipe={recipe} />;
}
