/**
 * Auto Import 插件使用示例
 *
 * 这个文件展示了如何在插件中使用 addAutoImports 和 addAutoImportDirs API
 */

// ============================================
// 示例 1: Model 插件贡献 auto-import
// ============================================
export const modelPluginExample = () => {
  return {
    async apply(api: any) {
      api.describe({
        key: 'model',
        config: {
          schema: (zod: any) =>
            zod
              .object({
                dir: zod.string().optional(),
              })
              .optional(),
          default: {
            dir: 'models',
          },
        },
      })

      // 贡献 auto-import
      api.addAutoImports?.(() => ({
        from: '@boe/plugin-model/runtime',
        imports: ['useModel', 'defineModel'],
      }))

      // 贡献目录
      api.addAutoImportDirs?.(() => {
        const modelConfig = api.config?.model || {}
        return `src/${modelConfig.dir}`
      })
    },
  }
}

// ============================================
// 示例 2: Request 插件贡献 auto-import
// ============================================
export const requestPluginExample = () => {
  return {
    async apply(api: any) {
      api.describe({
        key: 'request',
      })

      // 贡献 auto-import
      api.addAutoImports?.(() => ({
        from: '@boe/plugin-request',
        imports: ['useRequest', 'request'],
      }))
    },
  }
}

// ============================================
// 示例 3: TinyUI 插件贡献 auto-import
// ============================================
export const tinyUIPluginExample = () => {
  return {
    async apply(api: any) {
      api.describe({
        key: 'tinyUI',
      })

      // 贡献 auto-import（组件库的 composables）
      api.addAutoImports?.(() => ({
        from: '@opentiny/vue',
        imports: ['useModal', 'useMessage', 'useNotification'],
      }))
    },
  }
}

// ============================================
// 示例 4: 使用预设
// ============================================
export const presetPluginExample = () => {
  return {
    async apply(api: any) {
      // 贡献预设
      api.addAutoImports?.(() => ({
        preset: 'pinia',
      }))
    },
  }
}

// ============================================
// 示例 5: 条件导入
// ============================================
export const conditionalPluginExample = () => {
  return {
    async apply(api: any) {
      api.addAutoImports?.(() => {
        // 只在启用时贡献
        if (api.config?.someFeature?.enabled) {
          return {
            from: '@boe/some-feature',
            imports: ['useFeature'],
          }
        }
        return null
      })
    },
  }
}

// ============================================
// 示例 6: 多个导入
// ============================================
export const multipleImportsExample = () => {
  return {
    async apply(api: any) {
      // 可以多次调用 addAutoImports
      api.addAutoImports?.(() => ({
        from: 'package-a',
        imports: ['funcA', 'funcB'],
      }))

      api.addAutoImports?.(() => ({
        from: 'package-b',
        imports: ['funcC', 'funcD'],
      }))

      // 或者返回数组
      api.addAutoImports?.(() => [
        {
          from: 'package-c',
          imports: ['funcE'],
        },
        {
          from: 'package-d',
          imports: ['funcF'],
        },
      ])
    },
  }
}

// ============================================
// 最终生成的配置示例
// ============================================
/*
AutoImport({
  imports: [
    // 内置预设
    'vue',
    'vue-router',
    '@vueuse/core',

    // plugin-model 贡献
    {
      '@boe/plugin-model/runtime': ['useModel', 'defineModel'],
    },

    // plugin-request 贡献
    {
      '@boe/plugin-request': ['useRequest', 'request'],
    },

    // plugin-tiny-ui 贡献
    {
      '@opentiny/vue': ['useModal', 'useMessage', 'useNotification'],
    },

    // preset 贡献
    'pinia',
  ],
  dirs: [
    'src/composables',
    'src/utils',
    'src/models', // plugin-model 贡献
  ],
  dts: 'src/auto-imports.d.ts',
  eslintrc: {
    enabled: true,
    filepath: './.eslintrc-auto-import.json',
  },
})
*/
