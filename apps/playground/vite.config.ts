import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => {
  const isSingleFileDemo = process.env.VITE_SINGLE_FILE_DEMO === 'true'

  return {
  base: isSingleFileDemo ? './' : '/',
  server: {
    host: '127.0.0.1',
    port: 3000,
    proxy: {
      '/dev-api/authAPI': {
        // 开发环境
        target: 'http://10.10.181.50:10000',
        // 测试环境
        // target: 'http://10.10.239.87:10000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/dev-api\/authAPI/, ''),
      },
      '/dev-api': {
        // 本地调试接口
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/dev-api/, ''),
      },
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/ssoAPI': {
        target: 'http://localhost:8181',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/ssoAPI/, ''),
      },
      '/trackerApi/': {
        target: 'http://10.10.181.50:8762',
        // target: 'http://10.10.181.50:8762/',
        changeOrigin: true,
        rewrite: (path) => {
          return path.replace(/^\/trackerApi/, '')
        },
      },
    },
  },
  // 修复：排除 @boe/plugin-theme 的预构建，避免 symlink 导致 CSS export 丢失
  optimizeDeps: {
    exclude: ['@boe/plugin-theme'],
  },
  build: {
    chunkSizeWarningLimit: 2500,
    cssCodeSplit: !isSingleFileDemo,
    assetsInlineLimit: isSingleFileDemo ? Number.MAX_SAFE_INTEGER : undefined,
    rollupOptions: {
      output: isSingleFileDemo ? { inlineDynamicImports: true } : undefined,
      checks: {
        pluginTimings: false,
      },
    },
  },
  }
})
