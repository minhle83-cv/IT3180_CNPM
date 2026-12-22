import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Khi phát triển, Vite đóng vai Nginx: chuyển /api sang backend.
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:8080' } },
})
