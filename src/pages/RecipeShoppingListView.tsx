import { useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { RecipeOutletContext } from './RecipeDetailLayout';
import { aggregateIngredients } from '../utils/shoppingList';
import { ShoppingListRow } from '../components/ShoppingListRow';

export function RecipeShoppingListView() {
  const { recipe } = useOutletContext<RecipeOutletContext>();
  const items = useMemo(() => aggregateIngredients(recipe), [recipe]);

  if (items.length === 0) {
    return <p className="text-stone-400">Nog geen ingrediënten.</p>;
  }

  return <ul className="space-y-2">{items.map((item) => <ShoppingListRow key={`${item.ingredientName}-${item.unit}`} item={item} />)}</ul>;
}
