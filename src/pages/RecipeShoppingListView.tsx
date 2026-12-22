import { useOutletContext } from 'react-router-dom';
import type { RecipeOutletContext } from './RecipeDetailLayout';
import { ShoppingList } from '../components/ShoppingList';

export function RecipeShoppingListView() {
  const { recipe } = useOutletContext<RecipeOutletContext>();

  return <ShoppingList recipe={recipe} />;
}
