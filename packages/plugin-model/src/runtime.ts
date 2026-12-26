/**
 * Models 运行时注册器
 *
 * 替代构建时代码生成和虚拟模块的方式
 */

type ModelDefinition = any

type PluginModelGlobalState = {
  modelsRegistry: Map<string, ModelDefinition>
  runtimeConfig: Record<string, any>
}

const globalStateKey = Symbol.for('boe.plugin-model.runtime')

const getGlobalState = (): PluginModelGlobalState => {
  const globalScope = globalThis as typeof globalThis & {
    [globalStateKey]?: PluginModelGlobalState
  }

  if (!globalScope[globalStateKey]) {
    globalScope[globalStateKey] = {
      modelsRegistry: new Map<string, ModelDefinition>(),
      runtimeConfig: {},
    }
  }

  return globalScope[globalStateKey]
}

/**
 * 注册一个 model
 */
export function registerModel(namespace: string, model: ModelDefinition): void {
  const { modelsRegistry } = getGlobalState()
  if (modelsRegistry.has(namespace)) {
    console.warn(`[plugin-model] Model "${namespace}" already registered, overwriting`)
  }
  modelsRegistry.set(namespace, model)
}

/**
 * 批量注册 models
 */
export function registerModels(models: Record<string, ModelDefinition>): void {
  if (!models || typeof models !== 'object') return
  Object.entries(models).forEach(([namespace, model]) => {
    registerModel(namespace, model)
  })
}

/**
 * 获取指定 namespace 的 model
 */
export function getModel(namespace: string): ModelDefinition | undefined {
  return getGlobalState().modelsRegistry.get(namespace)
}

/**
 * 获取所有已注册的 models
 */
export function getAllModels(): Record<string, ModelDefinition> {
  return Object.fromEntries(getGlobalState().modelsRegistry.entries())
}

/**
 * 保存当前运行时配置，供业务 model 读取
 */
export function setRuntimeConfig(config: Record<string, any>): void {
  getGlobalState().runtimeConfig = config && typeof config === 'object' ? config : {}
}

/**
 * 获取当前运行时配置
 */
export function getRuntimeConfig(): Record<string, any> {
  return getGlobalState().runtimeConfig
}

/**
 * 使用 model 的 hook（兼容旧 API）
 */
export function useModel(namespace: string): ModelDefinition {
  const model = getModel(namespace)
  if (!model) {
    const availableModels = Array.from(getGlobalState().modelsRegistry.keys()).join(', ')
    throw new Error(
      `[plugin-model] Model "${namespace}" not found. Available models: ${availableModels}`
    )
  }
  return model
}
