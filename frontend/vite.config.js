import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // En développement, le front appelle /api et Vite relaie vers l'API : pas de CORS à gérer.
    proxy: { '/api': 'http://localhost:3000' },
  },
});
