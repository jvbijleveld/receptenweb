import { useState } from 'react';
import type { ShoppingListItem } from '../utils/shoppingList';
import { formatAmount } from '../utils/formatIngredient';

export function ShoppingListRow({ item }: { item: ShoppingListItem }) {
  const [checked, setChecked] = useState(false);

  return (
    <li>
      <label
        className={`flex cursor-pointer gap-3 max-[22.5rem]:gap-2 max-[22.5rem]:text-base max-[22.5rem]:leading-(--line) ${checked ? 'text-pencil line-through decoration-marker decoration-2' : ''}`}
      >
        <span className="flex h-(--line) shrink-0 items-center">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
            className="tick"
          />
        </span>
        <span className="w-26 shrink-0 max-[22.5rem]:w-20">{formatAmount(item.amount, item.unit)}</span>
        <span className="min-w-0 wrap-break-word">{item.ingredientName}</span>
      </label>
    </li>
  );
}
