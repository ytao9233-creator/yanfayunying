/**
 * Console 插件
 */
export default () => {
  return {
    async apply(api: any) {
      api.describe({
        key: 'console',
        config: {
          schema: (zod: any) => zod.boolean().optional(),
          default: false,
        },
      })

      api.modifyViteConfig?.((config: any) => {
        const shouldDropConsole = api.config?.console === false

        if (shouldDropConsole) {
          // Vite 8 defaults to Oxc; esbuild transform options are ignored unless esbuild is
          // explicitly selected as the minifier.
          if (config.build?.minify === 'esbuild') {
            config.esbuild = {
              ...config.esbuild,
              drop: ['console', 'debugger'],
            }
          }

          if (config.build?.minify === 'terser') {
            config.build.terserOptions = {
              ...config.build.terserOptions,
              compress: {
                ...config.build.terserOptions?.compress,
                drop_console: true,
                drop_debugger: true,
              },
            }
          }
        }
        return config
      })
    },
  }
}
