import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/dlm/',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 8129, strictPort: true },
  preview: { host: '127.0.0.1', port: 18129, strictPort: true },
})
