import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: '/jpa/',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 8041, strictPort: true },
  preview: { host: '127.0.0.1', port: 18041, strictPort: true },
})
