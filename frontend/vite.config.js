import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run build` outputs a static site in dist/ (HTML, CSS, JS) for the front-end VM.
// During development, /api calls are proxied to the backend on port 3000.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': process.env.API_PROXY || 'http://localhost:3000' },
  },
});
