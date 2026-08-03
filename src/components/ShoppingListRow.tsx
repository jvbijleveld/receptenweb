import { useState } from 'react';
import type { ShoppingListItem } from '../utils/shoppingList';
import { UNIT_LABELS } from '../types/recipe';

export function ShoppingListRow({ item }: { item: ShoppingListItem }) {
  const [checked, setChecked] = useState(false);

  return (
    <li>
      <label className="flex min-h-11 items-center gap-3 rounded-lg border border-stone-200 bg-white px-4 py-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
          className="h-5 w-5 shrink-0 accent-orange-600"
        />
        <span className={`text-stone-800 ${checked ? 'text-stone-400 line-through' : ''}`}>
          {item.ingredientName}
          {item.amount !== null
            ? ` — ${item.amount} ${UNIT_LABELS[item.unit].toLowerCase()}`
            : ` — ${UNIT_LABELS[item.unit].toLowerCase()}`}
        </span>
      </label>
    </li>
  );
}
