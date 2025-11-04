import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import tagger from "@dhiwise/component-tagger";
import path from 'path';

// Use a function form so we can load env and expose non-VITE_* vars like REACT_APP_API_URL for compatibility
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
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
  // Expose both VITE_API_URL and REACT_APP_API_URL to the client bundle
  // Primary key: VITE_API_URL (Vite standard). Fallback to REACT_APP_API_URL if present.
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify(env.VITE_API_URL || env.REACT_APP_API_URL || ''),
    'import.meta.env.REACT_APP_API_URL': JSON.stringify(env.REACT_APP_API_URL || '')
  },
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
};
});
