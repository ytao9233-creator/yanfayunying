# 架构重构总结

本文档记录了对 BOE 框架的5个关键架构问题的诊断和修复。

## 修复概览

| 修复 | 问题           | 状态    | 影响范围                                                  |
| ---- | -------------- | ------- | --------------------------------------------------------- |
| 5    | 删除遗留代码   | ✅ 完成 | `packages/cli/src/service.legacy.ts`                      |
| 3    | 统一路径约定   | ✅ 完成 | `Service`, `BoeService`, `preset-buildin`, `plugin-model` |
| 2    | 拆分 Hook 命名 | ✅ 完成 | `PluginAPI`, `Service`, `BoeService`, 所有插件            |
| 1    | 消除双配置管线 | ✅ 完成 | `boeVitePlugin`, `BoeService`                             |
| 4    | 改用运行时注册 | ✅ 完成 | `plugin-model`                                            |

---

## 修复5：删除遗留代码

### 问题

- [`packages/cli/src/service.legacy.ts`](packages/cli/src/service.legacy.ts) (774行) 未被引用但仍存在

### 解决方案

- 删除 `service.legacy.ts` 文件

### 影响

- 清理代码库，减少混淆
- 减少维护负担

---

## 修复3：统一路径约定

### 问题

`absTmpPath` 在多个阶段被设置，时机不一致：

1. [`Service.ts:359`](packages/compiler/src/service/Service.ts:359) - 默认 `${cwd}/.boe`
2. [`preset-buildin/plugin.ts:66-70`](packages/preset-buildin/src/plugin.ts:66) - 通过 hook 改为 `src/.boe-${env}`
3. 使用时需要 fallback 逻辑

### 解决方案

#### 1. 在 Service 中添加 `absTmpPath` 参数支持

```typescript
// packages/compiler/src/service/Service.ts
export interface ServiceOptions {
  // ... 其他选项
  /** 临时文件目录（可选，如果不提供则使用默认值） */
  absTmpPath?: string
}
```

#### 2. 在 BoeService 构造函数中确定路径

```typescript
// packages/cli/src/service.ts
export class BoeService extends Service {
  constructor(opts: BoeServiceOptions = {}) {
    const cwd = opts.cwd || process.cwd()
    const env = opts.env || process.env.NODE_ENV || 'development'

    super({
      cwd,
      env,
      presets: ['@boe/preset-buildin/plugin'],
      // 在构造函数中就确定 absTmpPath
      absTmpPath: `${cwd}/src/.boe-${env}`,
    })
  }
}
```

#### 3. 删除 preset 中的 `modifyPaths` hook

```typescript
// packages/preset-buildin/src/plugin.ts
// 删除了以下代码：
// api.modifyPaths((paths: Record<string, string>) => {
//   const env = api.env || 'development'
//   paths.absTmpPath = `${api.cwd}/src/.boe-${env}`
//   return paths
// })
```

#### 4. 删除所有 fallback 逻辑

```typescript
// 之前：
boe: path.join(this.paths.absTmpPath || `${this.cwd}/.boe`, 'index.ts')

// 之后：
boe: path.join(this.paths.absTmpPath, 'index.ts')
```

### 影响

- ✅ 路径在构造函数中确定，依赖关系清晰
- ✅ 不再依赖 preset 事后修改
- ✅ 删除了所有 fallback 逻辑
- ✅ 代码更简洁，更易维护

---

## 修复2：拆分 Hook 命名

### 问题

`modifyConfig` 同时用于两个不同目的，语义不清：

1. 修改应用配置（`boe.config.ts`）
2. 修改 Vite 配置（`InlineConfig`）

### 解决方案

#### 1. 在 PluginAPI 中添加新的 hook 方法

```typescript
// packages/compiler/src/service/PluginAPI.ts

/**
 * 修改应用配置（modify 类型）
 * 用于修改 boe.config.ts 中的应用配置
 */
modifyAppConfig(fn: (config: any) => any, opts?: { ... }): void

/**
 * 修改 Vite 配置（modify 类型）
 * 用于修改 Vite 的 InlineConfig
 */
modifyViteConfig(fn: (config: any) => any, opts?: { ... }): void

/**
 * @deprecated 使用 modifyAppConfig 代替
 */
modifyConfig(fn: (config: any) => any, opts?: { ... }): void
```

#### 2. 更新 Service 中的调用

```typescript
// packages/compiler/src/service/Service.ts
async setConfig(): Promise<void> {
  // ...
  // 6. 应用 modifyAppConfig hook（新名称）
  config = await this.applyPlugins({
    key: 'modifyAppConfig',
    type: ApplyPluginsType.modify,
    initialValue: config,
  })
  // ...
}
```

#### 3. 更新 BoeService 中的调用

```typescript
// packages/cli/src/service.ts
private async startDevServer(options: any): Promise<void> {
  // ...
  // 应用插件修改 Vite 配置
  config = await this.applyPlugins({
    key: 'modifyViteConfig',
    type: ApplyPluginsType.modify,
    initialValue: config,
  })
  // ...
}
```

#### 4. 更新所有插件

```typescript
// packages/preset-buildin/src/plugin.ts
api.modifyViteConfig((config: any) => {
  // ...
})

// packages/plugin-model/src/plugin.ts
api.modifyViteConfig((config) => {
  // ...
})
```

### 影响

- ✅ Hook 语义清晰，不再混淆
- ✅ 保留 `modifyConfig` 作为别名，向后兼容
- ✅ 更容易理解和维护

---

## 修复1：消除双配置管线

### 问题

[`boeVitePlugin()`](packages/cli/src/vite-plugin.ts:8) 和 [`BoeService`](packages/cli/src/service.ts:15) 各自独立构建 Vite 配置：

- 两个管线不共享状态
- 配置重复和冲突
- 虚拟模块解析器重复

### 解决方案

#### 1. 简化 boeVitePlugin

```typescript
// packages/cli/src/vite-plugin.ts
/**
 * BOE Vite 基础插件
 *
 * 提供最基础的 Vue 和 JSX 支持
 * 其他插件通过 BoeService 的 modifyViteConfig hook 动态添加
 */
export function boeVitePlugin(): VitePlugin[] {
  const routeBlockPlugin: VitePlugin = {
    name: "vite-plugin-route-block",
    enforce: "pre",
    transform(code, id) {
      if (/\.vue\?vue&type=route/.test(id)) {
        return {
          code: "export default {};",
          map: null,
        };
      }
    },
  };

  return [
    routeBlockPlugin,
    vue({ ... }),
    jsx(),
  ];
}
```

#### 2. 通过 modifyViteConfig hook 添加其他插件

```typescript
// packages/plugin-model/src/plugin.ts
api.modifyViteConfig((config) => {
  config.plugins = config.plugins || []
  config.plugins.push({
    name: 'boe-plugin-model-resolver',
    resolveId(id: string) {
      if (id === 'virtual:boe-models') {
        return modelsPath
      }
    },
  })
  return config
})
```

### 影响

- ✅ 单一配置管线
- ✅ 所有 Vite 插件通过 hook 统一管理
- ✅ 消除重复代码
- ✅ 更容易扩展和调试

---

## 修复4：改用运行时注册

### 问题

`plugin-model` 使用构建时代码生成 + Vite 插件解析：

1. 生成 `models.ts` 文件导出对象
2. 添加 Vite 插件解析 `virtual:boe-models`
3. 实现复杂，难以调试

### 解决方案

#### 1. 创建运行时注册器

```typescript
// packages/plugin-model/src/runtime.ts
const modelsRegistry = new Map<string, ModelDefinition>()

export function registerModel(namespace: string, model: ModelDefinition): void {
  modelsRegistry.set(namespace, model)
}

export function useModel(namespace: string): ModelDefinition {
  const model = modelsRegistry.get(namespace)
  if (!model) {
    throw new Error(`Model "${namespace}" not found`)
  }
  return model
}
```

#### 2. 生成注册代码而非导出对象

```typescript
// packages/plugin-model/src/plugin.ts
api.onGenerateFiles(async () => {
  // 扫描 models 文件
  const files = await fg('src/models/**/*.{ts,js}', { cwd: api.cwd })

  // 生成运行时注册代码
  const content = `
import { registerModel } from '@boe/plugin-model/runtime';
${imports.join('\n')}

export function registerAllModels() {
${registrations.join('\n')}
}

registerAllModels();
`
  api.writeTmpFile({
    path: 'plugin-model/register.ts',
    content,
  })
})
```

#### 3. 在入口自动导入

```typescript
// packages/plugin-model/src/plugin.ts
api.addEntryImports(() => {
  return `import './plugin-model/register';`
})
```

#### 4. 导出运行时 API

```typescript
// packages/plugin-model/src/index.ts
export { registerModel, registerModels, getModel, getAllModels, useModel } from './runtime'
```

### 影响

- ✅ 删除虚拟模块，简化实现
- ✅ 运行时注册，更灵活
- ✅ 更容易调试和扩展
- ✅ 提供更丰富的 API（`getModel`, `getAllModels` 等）

---

## 迁移指南

### 对于插件开发者

#### 1. 使用新的 Hook 名称

```typescript
// ❌ 旧方式（仍然可用，但已废弃）
api.modifyConfig((config) => {
  // 修改 Vite 配置
  return config
})

// ✅ 新方式
api.modifyViteConfig((config) => {
  // 修改 Vite 配置
  return config
})

api.modifyAppConfig((config) => {
  // 修改应用配置
  return config
})
```

#### 2. 不要依赖 `modifyPaths` 修改 `absTmpPath`

```typescript
// ❌ 不再需要
api.modifyPaths((paths) => {
  paths.absTmpPath = '...'
  return paths
})

// ✅ absTmpPath 已在 BoeService 构造函数中确定
// 直接使用 api.paths.absTmpPath
```

### 对于应用开发者

#### 1. 使用新的 Model API

```typescript
// ❌ 旧方式（虚拟模块）
import { models } from 'virtual:boe-models'
const userModel = models['user']

// ✅ 新方式（运行时注册）
import { useModel } from '@boe/plugin-model'
const userModel = useModel('user')
```

#### 2. vite.config.ts 保持不变

```typescript
// 无需修改，boeVitePlugin() 仍然可用
import { boeVitePlugin } from '@boe/cli'

export default defineConfig({
  plugins: [...boeVitePlugin()],
})
```

---

## 验证清单

- [x] 删除 `service.legacy.ts`
- [x] `absTmpPath` 在构造函数中确定
- [x] 删除所有 fallback 逻辑
- [x] 添加 `modifyAppConfig` 和 `modifyViteConfig` hooks
- [x] 更新所有插件使用新 hook
- [x] 简化 `boeVitePlugin`
- [x] 创建 `plugin-model` 运行时注册器
- [x] 生成注册代码而非导出对象
- [x] 删除虚拟模块依赖
- [x] 编译所有修改的包

---

## 后续工作

### 可选优化

1. 为其他插件（如 `plugin-access`, `plugin-enums`）也采用运行时注册
2. 添加更多单元测试覆盖新的 API
3. 更新文档和示例

### 破坏性变更

- `virtual:boe-models` 虚拟模块已删除（需要迁移到 `useModel` API）
- `modifyConfig` hook 已废弃（建议使用 `modifyAppConfig` 或 `modifyViteConfig`）

---

## 总结

本次重构解决了5个关键架构问题：

1. **删除遗留代码** - 清理了774行未使用的代码
2. **统一路径约定** - 路径在构造函数中确定，不再依赖事后修改
3. **拆分 Hook 命名** - 明确区分应用配置和 Vite 配置
4. **消除双配置管线** - 统一通过 hook 管理 Vite 插件
5. **改用运行时注册** - 简化 model 实现，提供更灵活的 API

这些修复使框架更加：

- 🎯 **清晰** - 职责明确，依赖关系清晰
- 🔧 **简洁** - 删除重复代码和复杂逻辑
- 🚀 **灵活** - 运行时注册提供更多可能性
- 📦 **可维护** - 更容易理解和扩展
