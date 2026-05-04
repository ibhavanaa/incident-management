import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/signal': 'http://localhost:3001',
      '/incidents': 'http://localhost:3001',
      '/incident': 'http://localhost:3001',
      '/health': 'http://localhost:3001',
    }
  }
})
