import { NavLink } from 'react-router-dom';

const TABS = [
  { to: 'description', label: 'Beschrijving' },
  { to: 'instructions', label: 'Instructies' },
  { to: 'shopping-list', label: 'Boodschappen' },
];

export function RecipeTabsNav() {
  return (
    <nav className="mb-(--line) flex justify-between gap-2">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `py-1.5 -my-1.5 text-[clamp(0.95rem,4.9vw,1.3rem)] decoration-3 underline-offset-[0.35rem] ${
              isActive ? 'text-ink underline decoration-redpen' : 'text-pencil hover:text-ink'
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
