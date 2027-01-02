import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
export default defineConfig({
  base: '/dgm/',
  plugins: [react()],
  optimizeDeps: { include: ['react-dom/client'] },
  resolve: {
    alias: {
      '@fontsource-variable': fileURLToPath(new URL('./node_modules/@fontsource-variable', import.meta.url)),
    },
  },
  server: { host: '127.0.0.1', port: 8044, strictPort: true, fs: { allow: ['.', '../jpa/src'] } },
  preview: { host: '127.0.0.1', port: 18044, strictPort: true },
})
