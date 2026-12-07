import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/quotetool/public/',
  plugins: [react()],
  build: {
    outDir: 'public',
    emptyOutDir: false, // don't wipe your .htaccess
  },
  server: { proxy: { '/api': 'http://quotetool.local' } },
});