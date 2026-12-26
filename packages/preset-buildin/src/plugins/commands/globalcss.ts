import path from 'path'

/**
 * 全局 CSS 插件
 */
export default () => {
  return {
    async apply(api: any) {
      api.describe({
        key: 'globalcss',
        config: {
          schema: (zod: any) => zod.string().optional(),
          default: undefined,
        },
      })

      api.modifyViteConfig?.((config: any) => {
        const globalcss = api.config?.globalcss
        if (globalcss) {
          const cssPath = path.isAbsolute(globalcss) ? globalcss : path.join(api.cwd, globalcss)

          const ext = path.extname(globalcss)
          if (['.less', '.scss', '.sass', '.styl'].includes(ext)) {
            config.css = config.css || {}
            config.css.preprocessorOptions = config.css.preprocessorOptions || {}
            const type = ext.slice(1)
            config.css.preprocessorOptions[type] = config.css.preprocessorOptions[type] || {}
            config.css.preprocessorOptions[type].additionalData =
              (config.css.preprocessorOptions[type].additionalData || '') + `@import "${cssPath}";`
          }
        }
        return config
      })
    },
  }
}
