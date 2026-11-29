import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  // The worklet and the Wasm module load from URLs relative to the built entry, so the host
  // may serve the package from any path.
  base: './',
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'index'
    },
    target: 'es2022'
  },
  worker: { format: 'es' }
})
