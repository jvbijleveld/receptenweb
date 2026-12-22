import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginPage } from './pages/LoginPage';
import { RecipeListPage } from './pages/RecipeListPage';
import { RecipeDetailLayout } from './pages/RecipeDetailLayout';
import { RecipeDescriptionView } from './pages/RecipeDescriptionView';
import { RecipeInstructionsView } from './pages/RecipeInstructionsView';
import { RecipeShoppingListView } from './pages/RecipeShoppingListView';
import { RecipeFormPage } from './pages/RecipeFormPage';

export function AppRoutes() {
  const { pathname } = useLocation();

  return (
    <ErrorBoundary resetKey={pathname}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<RecipeListPage />} />
          <Route path="/recipes/new" element={<RecipeFormPage />} />
          <Route path="/recipes/:recipeId/edit" element={<RecipeFormPage />} />

          <Route path="/recipes/:recipeId" element={<RecipeDetailLayout />}>
            <Route index element={<Navigate to="description" replace />} />
            <Route path="description" element={<RecipeDescriptionView />} />
            <Route path="instructions" element={<RecipeInstructionsView />} />
            <Route path="shopping-list" element={<RecipeShoppingListView />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}
