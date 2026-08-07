import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRecipes } from '../hooks/useRecipes';
import { RecipeCard } from '../components/RecipeCard';
import { useAuth } from '../auth/AuthContext';

export function RecipeListPage() {
  const { data: recipes, isLoading, isError } = useRecipes();
  const { profile, logout } = useAuth();
  const [search, setSearch] = useState('');

  const filteredRecipes = recipes?.filter((recipe) =>
    recipe.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <header className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-stone-900">Recepten</h1>
        <div className="flex items-center gap-3">
          {profile?.picture && (
            <img src={profile.picture} alt="" className="h-9 w-9 rounded-full" referrerPolicy="no-referrer" />
          )}
          <button
            onClick={logout}
            className="min-h-11 rounded-lg px-3 text-sm font-medium text-stone-500 hover:bg-stone-100"
          >
            Uitloggen
          </button>
        </div>
      </header>

      <div className="mb-4 flex items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Zoek recepten…"
          className="min-h-11 flex-1 rounded-lg border border-stone-300 px-3 text-sm focus:border-orange-400 focus:outline-none"
        />
        <Link
          to="/recipes/new"
          className="flex min-h-11 items-center rounded-lg bg-orange-600 px-4 text-sm font-medium text-white hover:bg-orange-700"
        >
          Nieuw recept
        </Link>
      </div>

      {isLoading && <p className="text-stone-500">Recepten laden…</p>}
      {isError && <p className="text-red-600">Kon recepten niet laden.</p>}

      {filteredRecipes && filteredRecipes.length === 0 && (
        <p className="text-stone-500">Geen recepten gevonden.</p>
      )}

      <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white">
        {filteredRecipes?.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
      </div>
    </div>
  );
}
