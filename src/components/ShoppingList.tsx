import { useMemo } from 'react';
import type { Recipe } from '../types/recipe';
import { aggregateIngredients } from '../utils/shoppingList';
import { ShoppingListRow } from './ShoppingListRow';

export function ShoppingList({ recipe }: { recipe: Recipe }) {
  const items = useMemo(() => aggregateIngredients(recipe), [recipe]);

  if (items.length === 0) {
    return <p className="text-pencil">Nog geen ingrediënten.</p>;
  }

  return (
    <ul>
      {items.map((item) => (
        <ShoppingListRow key={`${item.ingredientName}-${item.unit}`} item={item} />
      ))}
    </ul>
  );
}
