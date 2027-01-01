/**
 * 插件类型
 */
export enum PluginType {
  preset = 'preset',
  plugin = 'plugin',
}

/**
 * Service 生命周期阶段
 *
 * 参考 fes.js 实现，但调整为更清晰的命名
 */
export enum ServiceStage {
  /** 未初始化 */
  uninitialized = 0,
  /** 构造函数执行完成 */
  constructor = 1,
  /** 开始初始化 */
  init = 2,
  /** 初始化插件（包括 preset 和 plugin） */
  initPlugins = 3,
  /** 初始化 hooks */
  initHooks = 4,
  /** 插件准备就绪 */
  pluginReady = 5,
  /** 获取配置 */
  getConfig = 6,
  /** 获取路径 */
  getPaths = 7,
  /** 运行 */
  run = 8,
}

/**
 * Hook 应用类型
 */
export enum ApplyPluginsType {
  /** 累加模式：收集所有插件返回的值到数组 */
  add = 'add',
  /** 修改模式：waterfall 方式依次修改值 */
  modify = 'modify',
  /** 事件模式：依次执行，不关心返回值 */
  event = 'event',
}

/**
 * 插件启用条件
 */
export enum EnableBy {
  /** 注册即启用 */
  register = 'register',
  /** 通过配置启用 */
  config = 'config',
}

/**
 * 配置变更类型
 */
export enum ConfigChangeType {
  /** 重新加载 */
  reload = 'reload',
  /** 重新生成临时文件 */
  regenerateTmpFiles = 'regenerateTmpFiles',
}
