import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        catalogo: resolve(__dirname, 'catalogo.html'),
        trivia: resolve(__dirname, 'trivia.html'),
        recursos: resolve(__dirname, 'recursos.html'),
        juego: resolve(__dirname, 'juego.html'),
        privacidad: resolve(__dirname, 'privacidad.html'),
        admin: resolve(__dirname, 'admin.html'),
        faq: resolve(__dirname, 'preguntas-frecuentes.html'),
        nosotros: resolve(__dirname, 'nosotros.html'),
      },
    },
  },
});
