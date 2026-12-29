import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './auth/AuthContext';
import '@fontsource/patrick-hand';
import '@fontsource/caveat-brush';
import './index.css';
import App from './App.tsx';
import { createQueryClient } from './queryClient';
import { registerServiceWorker } from './registerServiceWorker';

const queryClient = createQueryClient();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);

// Tijdens het ontwikkelen zou een bewaarde app de wijzigingen verbergen.
if (import.meta.env.PROD) {
  void registerServiceWorker();
}
