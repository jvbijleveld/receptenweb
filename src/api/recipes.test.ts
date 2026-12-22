import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { deleteRecipe, getMadeSummary, getRecipe, markRecipeAsMade, updateRecipe } from './recipes';
import type { Recipe } from '../types/recipe';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([
  { name: 'getRecipe', call: getRecipe, suffix: '' },
  { name: 'updateRecipe', call: (id: string) => updateRecipe(id, {} as Recipe), suffix: '' },
  { name: 'deleteRecipe', call: deleteRecipe, suffix: '' },
  { name: 'markRecipeAsMade', call: markRecipeAsMade, suffix: '/made' },
  { name: 'getMadeSummary', call: getMadeSummary, suffix: '/made' },
])('$name codeert het id, zodat het geen ander API-pad kan aanwijzen', async ({ call, suffix }) => {
  await call('../admin?x=1');
  expect(String(fetchMock.mock.calls[0][0])).toMatch(
    new RegExp(`/recipe/\\.\\.%2Fadmin%3Fx%3D1${suffix}$`),
  );
});
