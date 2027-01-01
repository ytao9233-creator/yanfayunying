/**
 * Core auto-import 插件桥接
 *
 * 将 @boe/core 中的 autoImportPlugin 包装为标准插件格式
 */
export default () => {
  return {
    async apply(api: any) {
      try {
        const { autoImportPlugin } = await import('@boe/core/cli')
        await autoImportPlugin(api)
      } catch (e) {
        console.warn('[@boe/preset-buildin] Core autoImport plugin not available', e)
      }
    },
  }
}
