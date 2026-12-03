/**
 * @boe/preset-buildin 编译时插件
 *
 * 声明式 Preset：返回插件路径数组，由 Service 自动解析和加载。
 * registerMethods 必须最先执行，为其他插件提供 hook 注册方法。
 */
export default () => ({
  plugins: [
    // 1. 注册方法（必须最先）
    './plugins/registerMethods',
    // 2. 核心插件
    './plugins/core/configDefaults',
    './plugins/core/generateFiles',
    // 3. 内置命令插件
    './plugins/commands/define',
    './plugins/commands/console',
    './plugins/commands/globalcss',
    './plugins/commands/title',
    // 4. 功能插件
    './plugins/features/coreAutoImport',
    // 5. 跨包编译时插件
    '@boe/plugin-router/plugin',
    '@boe/plugin-model/plugin',
    '@boe/plugin-access/plugin',
    '@boe/plugin-enums/plugin',
    '@boe/plugin-icon/plugin',
    '@boe/plugin-track/plugin',
    '@boe/plugin-tiny-ui/plugin',
  ],
})
