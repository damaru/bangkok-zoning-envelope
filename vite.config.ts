import { defineConfig } from 'vite';

// MapLibre spawns a web worker; keep it out of dependency pre-bundling so the worker URL resolves.
export default defineConfig({
  optimizeDeps: { exclude: ['maplibre-gl'] },
});
