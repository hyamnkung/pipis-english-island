import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Emits dist/shell-assets.json listing every built JS & CSS chunk so offline caching
// precaches all React.lazy chunks before the user turns on iPad Airplane Mode!
function shellAssetsManifestPlugin(): Plugin {
  return {
    name: 'pipi-shell-assets-manifest',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle)
        .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
        .map((f) => `./${f}`)
        .sort();
      this.emitFile({
        type: 'asset',
        fileName: 'shell-assets.json',
        source: JSON.stringify(files, null, 2),
      });
    },
  };
}

// Uses relative base './' so it deploys cleanly to any GitHub Pages repository URL
export default defineConfig({
  base: process.env.VITE_BASE_URL || './',
  plugins: [react(), tailwindcss(), shellAssetsManifestPlugin()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
});
