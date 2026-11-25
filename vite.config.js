import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// El cliente consume la API a traves de /api/v1; Vite redirige al backend
// para evitar problemas de CORS durante el desarrollo y la vista previa.
const proxy = {
  '/api': {
    target: 'http://localhost:8081',
    changeOrigin: true,
  },
  '/uploads': {
    target: 'http://localhost:8081',
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    proxy,
  },
  preview: {
    port: 4173,
    proxy,
  },
});
