import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Cau hinh toi gian: Vite + plugin React (JSX Fast Refresh).
// server.port co dinh de script kiem tra / tai lieu de doc khong bi doi port.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  preview: {
    port: 4173,
  },
});
