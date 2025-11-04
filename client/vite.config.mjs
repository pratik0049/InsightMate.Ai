import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import tagger from "@dhiwise/component-tagger";
import path from 'path';

export default defineConfig({
  build: {
    outDir: "build",
    chunkSizeWarningLimit: 2000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  plugins: [
    react({
      include: "**/*.{jsx,tsx}",
      babel: {
        plugins: [
          ["@babel/plugin-transform-react-jsx", { runtime: "automatic" }]
        ]
      }
    }),
    tsconfigPaths(),
    tagger()
  ],
  server: {
    port: 5173,
    host: "0.0.0.0",
    proxy: {
      '/api': {
        // Forward API requests to local FastAPI backend (dev)
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        // Do NOT rewrite the '/api' prefix because the backend routes include it
        // rewrite: (path) => path
        secure: false
      }
    },
    fs: {
      strict: false,
      allow: ['..']
    }
    // ❌ Removed: middlewareMode
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'framer-motion', 'react-hot-toast']
  }
});
