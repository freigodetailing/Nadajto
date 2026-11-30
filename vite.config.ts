import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

const getBase = () => {
  if (process.env.VITE_CUSTOM_DOMAIN === 'true') {
    return '/';
  }
  if (process.env.GITHUB_ACTIONS && process.env.GITHUB_REPOSITORY) {
    const repoName = process.env.GITHUB_REPOSITORY.split('/')[1];
    if (repoName && !repoName.endsWith('.github.io')) {
      return `/${repoName}/`;
    }
  }
  return '/';
};

export default defineConfig({
  base: getBase(),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'maplibre-vendor': ['maplibre-gl', 'pmtiles'],
          'spatial-vendor': ['kdbush', 'geokdbush'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 3000,
  },
});
