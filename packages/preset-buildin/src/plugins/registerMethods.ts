/**
 * 注册内置的 API 方法
 *
 * 这个插件必须最先执行，为其他插件提供标准的 hook 注册方法。
 * 通过 registerMethod 动态注册，插件通过 Proxy 调用 api.xxx(fn)。
 */
export default () => {
  return {
    async apply(api: any) {
      // event 类型方法
      const eventMethods = [
        'onPluginReady',
        'onGenerateFiles',
        'onDevServerStart',
        'onBuildStart',
        'onBuildComplete',
        'onExit',
      ]
      eventMethods.forEach((name) => {
        api.registerMethod({ name, exitsError: false })
      })

      // modify 类型方法
      const modifyMethods = [
        'modifyDefaultConfig',
        'modifyAppConfig',
        'modifyViteConfig',
        'modifyPaths',
        'modifyRoutes',
        'modifyHTML',
        'modifyAutoImportPluginOptions',
      ]
      modifyMethods.forEach((name) => {
        api.registerMethod({ name, exitsError: false })
      })

      // add 类型方法
      const addMethods = [
        'addEntryImports',
        'addEntryCode',
        'addEntryCodeAhead',
        'addAutoImports',
        'addAutoImportDirs',
      ]
      addMethods.forEach((name) => {
        api.registerMethod({ name, exitsError: false })
      })

      // 兼容旧名称
      api.registerMethod({ name: 'modifyConfig', exitsError: false })

      // 特殊方法：写入临时文件
      api.registerMethod({
        name: 'writeTmpFile',
        fn: (opts: { path: string; content: string }) => {
          api.service.writeTmpFile(opts)
        },
      })

      // 特殊方法：注册命令
      api.registerMethod({
        name: 'registerCommand',
        fn: (opts: { name: string; fn: (...args: any[]) => any; description?: string }) => {
          api.service.commands[opts.name] = opts
        },
      })
    },
  }
}
