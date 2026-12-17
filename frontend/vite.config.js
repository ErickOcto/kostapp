import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run build` outputs a static site in dist/ (HTML, CSS, JS) for the front-end VM.
// During development, /api calls are proxied to the backend defined in .env.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      port: Number(env.VITE_PORT) || 5173,
      proxy: { '/api': env.VITE_API_PROXY || env.API_PROXY || 'http://localhost:3000' },
    },
  };
});
