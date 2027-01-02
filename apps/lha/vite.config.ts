import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
export default defineConfig({
  base: '/lha/',
  plugins: [react()],
  optimizeDeps: { include: ['react-dom/client'] },
  resolve: {
    alias: {
      '@fontsource-variable': fileURLToPath(new URL('./node_modules/@fontsource-variable', import.meta.url)),
    },
  },
  server: { host: '127.0.0.1', port: 8057, strictPort: true },
  preview: { host: '127.0.0.1', port: 18057, strictPort: true },
})
