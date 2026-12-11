import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.resolve(here, 'src/renderer'),
  base: './',
  plugins: [react()],
  css: { postcss: here },
  server: { port: 5173, strictPort: true },
  build: {
    outDir: path.resolve(here, 'dist/renderer'),
    emptyOutDir: true,
  },
});
