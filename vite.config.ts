/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
  server: {
    port: 5174,
    host: true,
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Split large third-party libraries into cacheable vendor chunks so the
        // entry bundle stays small and unchanged deps are reused across deploys.
        manualChunks(id) {
          const filePath = id.replace(/\\/g, '/');
          if (!filePath.includes('node_modules')) return undefined;
          if (filePath.includes('recharts') || filePath.includes('victory-vendor') || filePath.includes('/d3-')) return 'vendor-charts';
          if (filePath.includes('react-router')) return 'vendor-router';
          if (filePath.includes('@tanstack')) return 'vendor-query';
          if (filePath.includes('i18next')) return 'vendor-i18n';
          if (filePath.includes('framer-motion') || filePath.includes('motion-dom')) return 'vendor-motion';
          if (filePath.includes('@radix-ui')) return 'vendor-radix';
          if (filePath.includes('lottie')) return 'vendor-lottie';
          if (filePath.includes('lucide-react')) return 'vendor-icons';
          return 'vendor';
        },
      },
    },
  },
});
