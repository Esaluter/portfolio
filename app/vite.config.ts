import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'production' ? './' : '/',
  build: { sourcemap: mode !== 'production', chunkSizeWarningLimit: 1500, rollupOptions:{output:{manualChunks:{phaser:['phaser'],react:['react','react-dom']}}} },
  test: { environment: 'jsdom', globals: true },
}));
