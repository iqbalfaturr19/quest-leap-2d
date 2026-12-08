import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    // 0.0.0.0 supaya dev server juga bisa dibuka dari HP di jaringan yang sama.
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
});