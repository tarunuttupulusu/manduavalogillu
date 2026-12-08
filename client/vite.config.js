import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    cors: true,
    // allow importing ../shared/defaultContent.json (shared with the server)
    fs: { allow: ['..'] },
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true
      },
      // images uploaded from the CMS are saved by the API server
      '/images/uploads': {
        target: 'http://localhost:5001',
        changeOrigin: true
      }
    }
  }
})
