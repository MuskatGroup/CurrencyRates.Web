import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const gateway = process.env.VITE_DEV_PROXY_TARGET ?? 'http://localhost:5000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: gateway,
        changeOrigin: true,
      },
      '/health': {
        target: gateway,
        changeOrigin: true,
      },
    },
  },
})
