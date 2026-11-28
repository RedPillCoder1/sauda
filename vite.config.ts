import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // In development, live-mode calls go to the local server (npm run serve, port 8080).
  server: { proxy: { '/api': 'http://localhost:8080' } },
});
