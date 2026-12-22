import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRecipes } from '../hooks/useRecipes';
import { useIsSpread } from '../hooks/useIsSpread';
import { Notebook } from '../components/Notebook';
import { RecipeCard } from '../components/RecipeCard';
import { useAuth } from '../auth/AuthContext';

/** Zoveel recepten staan minstens links, voordat de rechterpagina begint. */
const MIN_LEFT_PAGE = 5;

export function RecipeListPage() {
  const { data: recipes, isLoading, isError } = useRecipes();
  const { profile, logout } = useAuth();
  const isSpread = useIsSpread();
  const [search, setSearch] = useState('');

  const filteredRecipes = recipes?.filter((recipe) =>
    recipe.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  // Op een opengeslagen schrift loopt de lijst door op de rechterpagina.
  const leftCount = isSpread
    ? Math.max(MIN_LEFT_PAGE, Math.ceil((filteredRecipes?.length ?? 0) / 2))
    : filteredRecipes?.length;
  const leftRecipes = filteredRecipes?.slice(0, leftCount) ?? [];
  const rightRecipes = filteredRecipes?.slice(leftCount) ?? [];

  return (
    <Notebook
      right={
        rightRecipes.length > 0 ? (
          <ul>
            {rightRecipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </ul>
        ) : null
      }
    >
      <header className="mb-(--line) flex items-center justify-between gap-3">
        <h1 className="title">Recepten</h1>
        <div className="flex h-(--line) items-center gap-3">
          {profile?.picture && (
            <img src={profile.picture} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />
          )}
          <button type="button" onClick={logout} className="link">
            Uitloggen
          </button>
        </div>
      </header>

      <div className="mb-(--line) flex flex-wrap items-center gap-x-4">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Zoek recepten…"
          aria-label="Zoek recepten"
          className="field min-w-48 flex-1"
        />
        <Link to="/recipes/new" className="btn btn-primary">
          Nieuw recept
        </Link>
      </div>

      {isLoading && <p className="text-pencil">Recepten laden…</p>}
      {isError && <p className="text-redpen">Kon recepten niet laden.</p>}

      {filteredRecipes && filteredRecipes.length === 0 && (
        <p className="text-pencil">Geen recepten gevonden.</p>
      )}

      <ul>
        {leftRecipes.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </ul>
    </Notebook>
  );
}
