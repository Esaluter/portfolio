import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { worldAssetSizes } from './scripts/world-asset-sizes.mjs';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  define: { __WORLD_ASSET_BYTES__: JSON.stringify(worldAssetSizes()) },
  base: mode === 'production' ? './' : '/',
  build: { sourcemap: mode !== 'production', chunkSizeWarningLimit: 1500, rollupOptions:{output:{manualChunks:{phaser:['phaser'],react:['react','react-dom']}}} },
  test: { environment: 'jsdom', globals: true },
}));
