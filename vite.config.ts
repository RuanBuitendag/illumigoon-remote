import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** The port of the API server in development. `scripts/serve.ts` listens there. */
const API_PORT = 4310;

export default defineConfig({
  plugins: [react()],
  // The phone app and the laptop app open the page from a folder, so every path is relative.
  base: './',
  build: { target: 'es2023', sourcemap: false },
  server: {
    port: 5180,
    strictPort: true,
    proxy: { '/trpc': `http://127.0.0.1:${API_PORT}` },
  },
});
