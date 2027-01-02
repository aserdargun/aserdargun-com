import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/aud/',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 8051, strictPort: true },
  preview: { host: '127.0.0.1', port: 18051, strictPort: true },
})
