import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Admin portal. Dev: http://localhost:3000/admin/ (proxied from the website).
export default defineConfig({
  base: '/admin/',
  // Output under dist/admin so files sit at the same /admin/... path the browser asks for
  // (Vercel forwards the full path to the service; Express serves admin/dist/admin at /admin).
  build: { outDir: 'dist/admin', emptyOutDir: true },
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3002,
    proxy: {
      '/api': { target: 'http://localhost:5001', changeOrigin: true },
      '/images': { target: 'http://localhost:5001', changeOrigin: true }
    }
  }
})
