import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
// Desktop build: skip copying the 1GB+ public/ directory into the bundle.
export default defineConfig({
  root: process.cwd(),
  publicDir: false,
  plugins: [react(), tailwindcss()],
  build: { outDir: process.env.DESKTOP_DIST || 'desktop/build/dist', emptyOutDir: true },
});
