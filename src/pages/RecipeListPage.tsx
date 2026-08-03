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
        <h1 className="text-2xl font-semibold text-stone-900">Recipes</h1>
        <div className="flex items-center gap-3">
          {profile?.picture && (
            <img src={profile.picture} alt="" className="h-9 w-9 rounded-full" referrerPolicy="no-referrer" />
          )}
          <button
            onClick={logout}
            className="min-h-11 rounded-lg px-3 text-sm font-medium text-stone-500 hover:bg-stone-100"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="mb-4 flex items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search recipes…"
          className="min-h-11 flex-1 rounded-lg border border-stone-300 px-3 text-sm focus:border-orange-400 focus:outline-none"
        />
        <Link
          to="/recipes/new"
          className="flex min-h-11 items-center rounded-lg bg-orange-600 px-4 text-sm font-medium text-white hover:bg-orange-700"
        >
          New recipe
        </Link>
      </div>

      {isLoading && <p className="text-stone-500">Loading recipes…</p>}
      {isError && <p className="text-red-600">Could not load recipes.</p>}

      {filteredRecipes && filteredRecipes.length === 0 && (
        <p className="text-stone-500">No recipes found.</p>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {filteredRecipes?.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
      </div>
    </div>
  );
}
