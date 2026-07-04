import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: 'localhost',
    strictPort: true,
    open: false,
    proxy: {
      // Same-origin in dev → no CORS, no SameSite=None, no HTTPS needed.
      '/auth': { target: 'http://127.0.0.1:8787', changeOrigin: true },
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: true },
    },
  },
})
