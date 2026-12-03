/**
 * 核心配置默认值插件
 *
 * 设置默认的 Vite 配置、路径别名等
 */
export default () => {
  return {
    async apply(api: any) {
      // 设置 absTmpPath：项目根目录下的 .boe/
      api.modifyPaths((paths: Record<string, string>) => {
        paths.absTmpPath = `${api.cwd}/src/.boe`
        return paths
      })

      // 默认 Vite 配置
      api.modifyConfig((config: any) => {
        config.plugins = config.plugins || []
        config.optimizeDeps = config.optimizeDeps || {}
        config.optimizeDeps.exclude = config.optimizeDeps.exclude || []
        if (!config.optimizeDeps.exclude.includes('lightningcss')) {
          config.optimizeDeps.exclude.push('lightningcss')
        }

        config.resolve = config.resolve || {}
        config.resolve.alias = config.resolve.alias || {}
        const alias = config.resolve.alias

        if (!alias['#']) {
          alias['#'] = api.cwd + '/src'
        }

        return config
      })

      // 默认路由：根路径重定向
      api.modifyRoutes((routes: any[]) => {
        const hasRoot = routes.some((r: any) => r.path === '/')
        if (!hasRoot) {
          routes.push({
            path: '/',
            redirect: '/dashboard',
          })
        }
        return routes
      })
    },
  }
}
