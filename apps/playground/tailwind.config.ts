import type { Config } from 'tailwindcss'

export default {
  content: [
    './src/**/*.{vue,js,ts,jsx,tsx}',
    // 拆分后插件来自 node_modules，需扫描其编译产物才能生成它们模板里用到的工具类
    './node_modules/@boe/plugin-tiny-ui/dist/**/*.{js,mjs}',
    './node_modules/@boe/plugin-theme/dist/**/*.{js,mjs}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
} as Config
