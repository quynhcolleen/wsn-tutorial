import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [tailwindcss(), svelte()],
  build: {
    rolldownOptions: {
      input: {
        guide: resolve(import.meta.dirname, 'index.html'),
        original: resolve(import.meta.dirname, 'huong-dan-wsn.html')
      }
    }
  }
});
