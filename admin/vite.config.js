import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// CMS / Admin portal. Dev: http://localhost:3002/cms/  Production: served by Express at /cms
export default defineConfig({
  base: '/cms/',
  // Output under dist/cms so files sit at the same /cms/... path the browser asks for
  // (Vercel forwards the full path to the service; Express serves admin/dist/cms at /cms).
  build: { outDir: 'dist/cms', emptyOutDir: true },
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
