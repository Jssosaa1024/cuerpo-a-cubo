import { defineConfig } from 'vite';
// base relativa: el mismo resultado sirve en cualquier hosting. Sale en docs/ porque de ahí publica GitHub Pages.
export default defineConfig({ base: './', build: { outDir: 'docs', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900 } });
