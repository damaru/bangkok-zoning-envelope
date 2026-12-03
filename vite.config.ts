import { defineConfig } from 'vite';

// MapLibre spawns a web worker; keep it out of dependency pre-bundling so the worker URL resolves.
// Test files run one at a time so the timing check in tests/perf.test.ts is not skewed by other suites loading the CPU.
export default defineConfig({
  optimizeDeps: { exclude: ['maplibre-gl'] },
  test: { fileParallelism: false },
});
