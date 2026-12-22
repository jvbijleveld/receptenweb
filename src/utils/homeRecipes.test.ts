import { describe, expect, it } from 'vitest';
import type { Recipe } from '../types/recipe';
import { forgottenRecipes, newestRecipes } from './homeRecipes';

const recipe = (id: string, createdAt: string | null = null): Recipe => ({
  id,
  name: id,
  description: '',
  serves: 2,
  instructions: [],
  createdAt,
});
const ids = (recipes: Recipe[]) => recipes.map(({ id }) => id);
const now = new Date('2026-12-22T12:00:00');

describe('newestRecipes', () => {
  it('geeft de vier nieuwste, recepten zonder datum als laatste', () => {
    const recipes = [
      recipe('zonder'),
      recipe('oud', '2025-01-01T10:00:00'),
      recipe('a', '2026-12-20T10:00:00'),
      recipe('b', '2026-12-21T10:00:00.5'),
      recipe('c', '2026-12-21T10:00:00'),
    ];
    expect(ids(newestRecipes(recipes))).toEqual(['b', 'c', 'a', 'oud']);
    expect(recipes[0].id).toBe('zonder');
  });
});

describe('forgottenRecipes', () => {
  it('neemt alleen recepten die 30 dagen niet of nooit gekookt zijn', () => {
    const recipes = ['nooit', 'lang geleden', 'net gekookt', 'nieuwste'].map((id) => recipe(id));
    const lastMade = [
      { recipeId: 'lang geleden', lastMadeAt: '2026-11-22T11:59:00' },
      { recipeId: 'net gekookt', lastMadeAt: '2026-11-22T12:01:00' },
    ];
    const result = forgottenRecipes(recipes, lastMade, [recipe('nieuwste')], now);
    expect(ids(result).sort()).toEqual(['lang geleden', 'nooit']);
  });

  it('geeft er hooguit vier en houdt dezelfde keuze vast', () => {
    const recipes = Array.from({ length: 20 }, (_, index) => recipe(`r${index}`));
    const first = ids(forgottenRecipes(recipes, [], [], now));
    expect(first).toHaveLength(4);
    expect(ids(forgottenRecipes([...recipes].reverse(), [], [], now))).toEqual(first);
  });
});
