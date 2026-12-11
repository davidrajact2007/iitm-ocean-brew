import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The dev server proxies API and uploaded images to the Express backend.
// This keeps browser requests same-origin while developing.
const proxy = {
  '/api': 'http://localhost:5000',
  '/uploads': 'http://localhost:5000',
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
})
