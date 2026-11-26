import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Browser-only preview build. The renderer automatically falls back to a
// realistic demo bridge when the Electron preload API is not present.
export default defineConfig({
  root: 'src/renderer',
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@renderer': resolve('src/renderer/src'),
      '@shared': resolve('src/shared')
    }
  },
  server: {
    port: 5173
  },
  build: {
    outDir: resolve('dist-web'),
    emptyOutDir: true
  }
})
