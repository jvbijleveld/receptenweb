import { useOutletContext } from 'react-router-dom';
import type { RecipeOutletContext } from './RecipeDetailLayout';
import { RecipeNote } from '../components/RecipeNote';

export function RecipeDescriptionView() {
  const { recipe } = useOutletContext<RecipeOutletContext>();

  return <RecipeNote description={recipe.description} />;
}
