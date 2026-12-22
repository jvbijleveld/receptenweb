import type { Recipe } from '../types/recipe';
import { useAuth } from './AuthContext';

/** Alleen de eigenaar mag wijzigen en verwijderen. De API controleert dit ook. */
export function useIsOwner(recipe: Recipe | undefined): boolean {
  const { profile } = useAuth();
  return Boolean(profile?.email) && recipe?.createdBy === profile?.email;
}
