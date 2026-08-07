import { NavLink } from 'react-router-dom';

const TABS = [
  { to: 'description', label: 'Beschrijving' },
  { to: 'instructions', label: 'Instructies' },
  { to: 'shopping-list', label: 'Boodschappenlijst' },
];

export function RecipeTabsNav() {
  return (
    <nav className="flex gap-1 border-b border-stone-200">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `flex-1 min-h-11 px-3 py-3 text-center text-sm font-medium border-b-2 transition ${
              isActive
                ? 'border-orange-600 text-orange-700'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
