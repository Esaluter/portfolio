import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { worldAssetSizes } from './scripts/world-asset-sizes.mjs';
import { directoryIndex } from './scripts/directory-index.mjs';

export default defineConfig(({ mode }) => ({
  plugins: [directoryIndex(), react()],
  define: { __WORLD_ASSET_BYTES__: JSON.stringify(worldAssetSizes()) },
  base: '/portfolio/',
  appType: 'mpa',
  build: {
    sourcemap: mode !== 'production',
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: {
        laboratory: 'index.html',
        world: 'open-world/index.html',
      },
      output: { manualChunks: { phaser: ['phaser'], react: ['react', 'react-dom', 'react-dom/client'] } },
    },
  },
  test: { environment: 'jsdom', globals: true },
}));
