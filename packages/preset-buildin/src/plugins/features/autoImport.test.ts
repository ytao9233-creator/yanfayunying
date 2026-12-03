/**
 * Auto Import 功能测试插件
 *
 * 用于测试 addAutoImports 和 addAutoImportDirs API
 */
export default () => {
  return {
    async apply(api: any) {
      api.describe({
        key: 'autoImportTest',
      })

      console.log('[autoImportTest] Testing addAutoImports API...')

      // 测试 1: 基本的 from/imports 格式
      api.addAutoImports?.(() => {
        console.log('[autoImportTest] Adding test imports from test-package')
        return {
          from: 'test-package',
          imports: ['testFunction', 'testHelper'],
        }
      })

      // 测试 2: 添加目录
      api.addAutoImportDirs?.(() => {
        console.log('[autoImportTest] Adding test directory: src/test-composables')
        return 'src/test-composables'
      })

      // 测试 3: 条件导入
      api.addAutoImports?.(() => {
        if (api.env === 'development') {
          console.log('[autoImportTest] Adding dev-only imports')
          return {
            from: 'dev-tools',
            imports: ['devHelper'],
          }
        }
        return null
      })

      console.log('[autoImportTest] Test plugin registered successfully')
    },
  }
}
