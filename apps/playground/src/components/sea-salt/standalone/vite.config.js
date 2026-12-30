import vue from '@vitejs/plugin-vue'
export default {
  plugins: [vue()],
  css: { postcss: { plugins: [] } },
  build: {
    lib: { entry: 'index.ts', formats: ['es'], fileName: () => 'index.js', cssFileName: 'style' },
    rollupOptions: { external: ['vue'] },
  },
}
