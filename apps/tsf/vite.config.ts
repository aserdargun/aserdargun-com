import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/tsf/',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 8046, strictPort: true },
  preview: { host: '127.0.0.1', port: 18046, strictPort: true },
})
