import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { serviceWorkerPlugin } from './build/serviceWorkerPlugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorkerPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // Node heeft sinds versie 25 een eigen localStorage, die zonder bestand undefined is en die van jsdom verdringt.
    execArgv: ['--no-experimental-webstorage'],
  },
})
