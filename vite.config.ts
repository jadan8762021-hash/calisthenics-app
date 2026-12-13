import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the built site works from a GitHub Pages repo subpath
// (https://<user>.github.io/<repo>/) as well as a custom domain root.
// Override with VITE_BASE_PATH if you ever need an absolute base.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH ?? './',
});
