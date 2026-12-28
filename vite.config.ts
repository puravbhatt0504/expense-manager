import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative paths, because GitHub Pages serves the site from /expense-manager/ and not from /.
  base: './',
  plugins: [react()],
})
