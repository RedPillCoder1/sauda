import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Docker and local runs serve the app at "/". The GitHub Pages demo lives at "/sauda/".
  base: process.env.SAUDA_BASE ?? '/',
  // In development, live-mode calls go to the local server (npm run serve, port 8080).
  server: { proxy: { '/api': 'http://localhost:8080' } },
});
