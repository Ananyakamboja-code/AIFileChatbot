import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxy /api to the backend during development to avoid CORS/cookie hassles.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
