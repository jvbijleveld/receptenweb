import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLastMade } from '../hooks/useLastMade';
import { useRecipes } from '../hooks/useRecipes';
import { useIsOnline } from '../hooks/useIsOnline';
import { useIsSpread } from '../hooks/useIsSpread';
import { InstallButton } from '../components/InstallButton';
import { Notebook } from '../components/Notebook';
import { RecipeCard } from '../components/RecipeCard';
import { useAuth } from '../auth/AuthContext';
import type { Recipe } from '../types/recipe';
import { forgottenRecipes, newestRecipes } from '../utils/homeRecipes';

/** Zoveel recepten staan minstens links, voordat de rechterpagina begint. */
const MIN_LEFT_PAGE = 5;

export function RecipeListPage() {
  const { data: recipes, isError } = useRecipes();
  const [search, setSearch] = useState('');
  const [searchParams] = useSearchParams();
  const showAll = searchParams.has('alle');
  const query = search.trim().toLowerCase();

  const header = (
    <>
      <PageHeader />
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
        <InstallButton />
      </div>
      <LoadStatus
        hasData={recipes !== undefined}
        isError={isError}
        errorText="Kon recepten niet laden."
        offlineText="De receptenlijst is niet offline beschikbaar."
      />
    </>
  );

  if (!recipes) {
    return <Notebook right={null}>{header}</Notebook>;
  }

  if (query || showAll || recipes.length === 0) {
    return (
      <AllRecipes
        header={header}
        recipes={recipes.filter((recipe) => recipe.name.toLowerCase().includes(query))}
        showBackLink={showAll}
      />
    );
  }

  return <Highlights header={header} recipes={recipes} />;
}

function PageHeader() {
  const { profile, logout } = useAuth();

  return (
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
  );
}

interface LoadStatusProps {
  hasData: boolean;
  isError: boolean;
  errorText: string;
  offlineText: string;
}

function LoadStatus({ hasData, isError, errorText, offlineText }: LoadStatusProps) {
  const isOnline = useIsOnline();

  if (isOnline && isError) {
    return <p className="text-redpen">{errorText}</p>;
  }
  if (hasData) {
    return null;
  }
  return <p className="text-pencil">{isOnline ? 'Recepten laden…' : offlineText}</p>;
}

interface ListProps {
  header: ReactNode;
  recipes: Recipe[];
}

function Highlights({ header, recipes }: ListProps) {
  const { data: lastMade, isError } = useLastMade();
  const newest = newestRecipes(recipes);
  const forgotten = lastMade && forgottenRecipes(recipes, lastMade, newest);

  return (
    <Notebook
      right={
        <section>
          <h2 className="marker-note mb-(--line)">Al een tijd niet gekookt</h2>
          {forgotten && <RecipeList recipes={forgotten} />}
          {forgotten?.length === 0 && (
            <p className="text-pencil">Alles is pas nog gekookt of net toegevoegd.</p>
          )}
          <LoadStatus
            hasData={lastMade !== undefined}
            isError={isError}
            errorText="Kon deze recepten niet laden."
            offlineText="Deze recepten zijn niet offline beschikbaar."
          />
        </section>
      }
    >
      {header}
      <section>
        <h2 className="marker-note mb-(--line)">Nieuwste recepten</h2>
        <RecipeList recipes={newest} />
      </section>
      <Link to="/?alle" className="link mt-(--line) inline-block">
        Alle recepten ({recipes.length}) →
      </Link>
    </Notebook>
  );
}

function AllRecipes({ header, recipes, showBackLink }: ListProps & { showBackLink: boolean }) {
  const isSpread = useIsSpread();
  // Op een opengeslagen schrift loopt de lijst door op de rechterpagina.
  const leftCount = isSpread
    ? Math.max(MIN_LEFT_PAGE, Math.ceil(recipes.length / 2))
    : recipes.length;
  const rightRecipes = recipes.slice(leftCount);

  return (
    <Notebook right={rightRecipes.length > 0 ? <RecipeList recipes={rightRecipes} /> : null}>
      {header}
      {recipes.length === 0 && <p className="text-pencil">Geen recepten gevonden.</p>}
      <RecipeList recipes={recipes.slice(0, leftCount)} />
      {showBackLink && (
        <Link to="/" className="link mt-(--line) inline-block">
          ← Nieuwste recepten
        </Link>
      )}
    </Notebook>
  );
}

function RecipeList({ recipes }: { recipes: Recipe[] }) {
  return (
    <ul>
      {recipes.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe} />
      ))}
    </ul>
  );
}
