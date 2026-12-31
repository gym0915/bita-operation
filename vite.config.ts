/**
 * [INPUT]: 依赖 vite、@vitejs/plugin-react 与 node:path 解析路径别名。
 * [OUTPUT]: 导出 Vite 构建与本地开发代理配置（/api -> http://127.0.0.1:8000）。
 * [POS]: 仓库根级构建与开发服务器入口配置。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          antd: ['antd', '@ant-design/icons'],
          charts: ['recharts'],
          query: ['@tanstack/react-query'],
        },
      },
    },
  },
})
