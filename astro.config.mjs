// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Served from GitHub Pages at https://thaifreshmartgeorgia.github.io/thai-fresh-mart/
export default defineConfig({
  site: 'https://thaifreshmartgeorgia.github.io',
  base: '/thai-fresh-mart',
  // Emit Admin.html (not Admin/index.html), so the admin address stays the same.
  build: { format: 'file' },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
