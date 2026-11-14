import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: 'public',
  build: {
    emptyOutDir: true,
    outDir: './dist',
  },
});
