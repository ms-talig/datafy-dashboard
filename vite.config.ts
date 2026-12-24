import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The API server's port (server/main.ts).
const apiProxy = {
  '/api': `http://localhost:${process.env.API_PORT ?? '3001'}`,
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
})
