/**
 * 标题插件
 */
export default () => {
  return {
    async apply(api: any) {
      api.describe({
        key: 'title',
        config: {
          schema: (zod: any) => zod.string().optional(),
          default: undefined,
        },
      })

      api.modifyViteConfig?.((config: any) => {
        const title = api.config?.title
        if (title) {
          config.plugins = config.plugins || []
          config.plugins.push({
            name: 'boe-title-plugin',
            transformIndexHtml(html: string) {
              return html.replace(/<title>(.*?)<\/title>/, `<title>${title}</title>`)
            },
          })
        }
        return config
      })
    },
  }
}
