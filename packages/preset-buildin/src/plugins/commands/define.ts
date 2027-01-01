/**
 * 定义全局变量插件
 */
export default () => {
  return {
    async apply(api: any) {
      api.describe({
        key: 'define',
        config: {
          schema: (zod: any) => zod.record(zod.any()),
          default: {},
        },
      })

      api.modifyViteConfig?.((config: any) => {
        const define = api.config?.define || {}

        return {
          ...config,
          define: {
            ...config.define,
            ...define,
          },
        }
      })
    },
  }
}
