import { defineConfig } from 'vite';
// GitHub Pages puede publicar desde la raíz o desde docs/. El sitio compilado vive en docs/ con rutas
// relativas, y el index.html de la raíz solo lleva hasta allá: así abre en los dos casos.
export default defineConfig({
  root: 'app', base: './', publicDir: '../public',
  build: { outDir: '../docs', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900 },
});
