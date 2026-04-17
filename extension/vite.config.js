import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production'),
  },
  build: {
    rollupOptions: {
      input: {
        popup:      resolve(__dirname, 'popup.html'),
        dashboard:  resolve(__dirname, 'dashboard.html'),
        background: resolve(__dirname, 'src/background/background.js'),
        content:    resolve(__dirname, 'src/content/content.js'),
      },
      output: {
        entryFileNames: (chunk) => {
          if (['background', 'content'].includes(chunk.name)) return '[name].js'
          return 'assets/[name].[hash].js'
        },
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]',
        format: 'es',
      },
    },
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
})
