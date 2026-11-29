import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    // three.js lives in its own lazily-loaded chunk (AI Lab), so the main bundle stays lean.
    chunkSizeWarningLimit: 1100,
  },
})
