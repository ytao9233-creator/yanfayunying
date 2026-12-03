/**
 * BOE 内置 Preset
 *
 * 提供核心功能插件集合
 */
export default () => {
  return {
    presets: [
      // 可以在这里添加其他 preset
    ],
    plugins: [
      // 核心：注册基础 API 方法（必须最先注册）
      require.resolve('./plugins/registerMethods'),

      // 功能插件
      require.resolve('./plugins/features/autoImport'),

      // 命令插件
      require.resolve('./plugins/commands/define'),
      require.resolve('./plugins/commands/console'),
      require.resolve('./plugins/commands/title'),
      require.resolve('./plugins/commands/globalcss'),

      // 其他功能插件（如果有的话）
      // require.resolve('./plugins/features/alias'),
      // require.resolve('./plugins/features/routes'),
    ],
  }
}
