# BOE Framework Migration Guide

> 从 `main` 分支合并框架升级到各业务分支

## 概述

本次框架升级涉及以下核心变更：

- **CLI 生成目录统一**：`.boe-development/` / `.boe-production/` → `.boe/`
- **新建 compiler 包**：`@boe/compiler` 从 `@boe/cli` 中拆出
- **新建 shared 包**：`@boe/shared` 公共工具库
- **运行时配置分离**：`boe.config.ts`（构建时） vs `src/main.ts`（运行时）
- **组件解析器增强**：支持 `tiny-*` 前缀自动解析到 `@opentiny/vue-*`
- **Vite 配置简化**：框架插件内部处理，app 只保留 proxy 等业务配置

---

## 快速升级（推荐）

使用自动升级脚本，一键完成框架同步和 app 配置更新：

```bash
# 预览变更（不修改文件）
node scripts/upgrade-framework.js --dry-run --app <AppName>

# 正式执行
node scripts/upgrade-framework.js --app <AppName>

# 指定其他源分支（默认从 main）
node scripts/upgrade-framework.js --source plugin-sortable --app <AppName>
```

脚本执行后，按照提示完成手动步骤（运行时配置迁移、清理旧目录等）。

---

## 手动升级步骤

如果不使用脚本，按以下步骤操作。

### Step 1: 合并框架代码（packages/）

框架代码 **零冲突**，直接从 main 拉取：

```bash
git checkout <your-branch>

# 拉取框架代码（不会影响 apps/ 下的业务文件）
git checkout main -- packages/ pnpm-workspace.yaml eslint.config.js package.json

# 安装依赖
pnpm install

# 提交
git commit -m "chore: sync framework packages from main"
```

---

### Step 2: 修改入口文件

#### `src/boe-entry.ts`

**之前：**
```typescript
if (import.meta.env.MODE === 'production') {
  import('./.boe-production/entry.ts')
} else {
  import('./.boe-development/entry.ts')
}
```

**之后：**
```typescript
import './.boe/entry.ts'
```

> 注意：biot-fp 的路径略有不同，用 `import '../.boe/entry.ts'`

---

### Step 3: 修改 `tsconfig.json`

**paths 和 include 中的路径变更：**

```diff
 "paths": {
-  "boe": ["src/.boe-development/index.ts"]
+  "boe": [".boe/index.ts"]
 }
},
"include": [
  "src/**/*.ts",
  "src/**/*.d.ts",
- "src/.boe-development/**/*.d.ts",
+ ".boe/**/*.d.ts",
  "src/**/*.tsx",
  "src/**/*.vue",
  ".boe/**/*.d.ts"
```

---

### Step 4: 简化 `vite.config.ts`

框架的 Vite 插件（`boeVitePlugin`）现在由 `@boe/cli` 内部自动注册，app 不再需要手动配置。

**之前：**
```typescript
import { defineConfig } from 'vite'
import { boeVitePlugin } from '@boe/cli'

export default defineConfig(({ mode }) => ({
  plugins: [...boeVitePlugin()],
  resolve: { dedupe: ['vue'] },
  build: { sourcemap: mode === 'development', minify: mode !== 'development' },
  logLevel: 'warn',
  server: { host: true, port: 3000, proxy: { ... } },
  optimizeDeps: { exclude: ['@boe/cli', '@boe/core', ...] },
}))
```

**之后（只保留业务相关配置）：**
```typescript
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  server: {
    host: true,
    port: 3000,
    proxy: {
      // 你的代理配置
    },
  },
  optimizeDeps: {
    exclude: ['@boe/plugin-theme'],
  },
}))
```

---

### Step 5: 分离运行时配置

遵循 [fes.js 的设计模式](https://fesjs.mumblefe.cn/guide/runtime-config.html)：

- **`boe.config.ts`** → 构建时配置（CLI/compiler 使用）
- **`src/main.ts`** → 运行时配置（浏览器端执行，可写函数、引入浏览器端依赖）

#### `boe.config.ts`（构建时）

只保留构建相关字段：

```typescript
export default {
  title: 'My App Title',
  maxTabs: 5,
  enums: {
    // ...
  },
}
```

#### `src/main.ts`（运行时）

将原来 `boe.config.ts` 中的 `login`、`request`、`manualDownload`、`access` 等移到这里：

```typescript
import { defineRuntimeConfig } from 'boe'
import { Modal } from '@opentiny/vue'

export default defineRuntimeConfig({
  login: {
    isTitlePrefix: false,
    title: '系统标题',
    welcomeTitle: '欢迎进入',
    logoSrc: '/logo.png',
    usernamePlaceholder: '请输入工号',
  },
  request: {
    timeout: 150000,
  },
  manualDownload: {
    enabled: true,
    url: '/操作手册.pdf',
  },
  access: {
    roles: {
      admin: ['*'],
      user: ['/', '/home'],
    },
  },
  logics: {
    async onHttpResponse(ctx: any) {
      const { response } = ctx
      if (response && response.data) {
        ctx.response = response.data
      }
    },
    async onHttpResponseError(ctx: any) {
      const { error } = ctx
      const response = error?.response
      if (response?.status === 401) {
        Modal.message({ message: '登录过期，请重新登录', status: 'error' })
      } else {
        const message = response?.data?.message || error?.message || '请求失败'
        Modal.message({ message, status: 'error' })
      }
      throw error
    },
  },
})
```

> **为什么这样分？** `boe.config.ts` 在 Node 端（构建时）执行，不能包含浏览器端依赖（如 Vue 组件、`@opentiny/vue` 等）。`src/main.ts` 在浏览器端执行，可以自由使用函数、组件等。配置通过生成的 `entry.ts` 传递给运行时插件链。

---

### Step 6: 修改 `package.json`

依赖版本从硬编码改为 `catalog:` 协议（由 monorepo 根目录统一管理）：

```diff
 "dependencies": {
-  "vue": "^3.4.0",
-  "pinia": "^2.3.0",
+  "vue": "catalog:",
+  "pinia": "catalog:",
   ...
-  "tailwindcss": "^3.4.17",
-  "postcss": "^8.4.38",
-  "autoprefixer": "^10.4.19",
-  "stylus": "^0.64.0"
+  "tailwindcss": "catalog:",
+  "postcss": "catalog:",
+  "autoprefixer": "catalog:",
+  "stylus": "catalog:",
 },
```

---

### Step 7: 修改 `MainLayout.vue`

确保 `<DefaultLayout>` 内有 `<slot />`（用于渲染页面内容）：

```vue
<template>
  <DefaultLayout>
    <slot />
    <!-- 你的自定义内容 -->
    <template #menu-footer="{ collapsed }">
      ...
    </template>
  </DefaultLayout>
</template>
```

---

### Step 8: 更新 `shims.d.ts`（可选）

类型声明从 `any` 改为精确类型。如果项目没有用到 Formily，可以跳过 Formily 相关部分。

参考 `main` 分支的 `apps/B7/src/shims.d.ts`。

---

### Step 9: 更新 `tailwind.config.ts`（如果使用）

```diff
 export default {
+  important: true,
   content: [
     "./src/**/*.{vue,js,ts,jsx,tsx}",
     "../../packages/plugin-tiny-ui/src/**/*.{vue,js,ts,jsx,tsx}",
```

---

## 验证清单

```bash
# 1. 清理旧缓存
rm -rf apps/<your-app>/src/.boe-development
rm -rf apps/<your-app>/src/.boe-production
rm -rf apps/<your-app>/.boe

# 2. 重新安装依赖
pnpm install

# 3. 启动开发服务器
pnpm dev

# 4. 检查以下功能正常：
#    - 登录页面正常显示
#    - 路由跳转正常
#    - 组件渲染无警告（特别是 tiny-* 前缀组件）
#    - 帮助手册下载按钮（如果配置了 manualDownload）
#    - API 请求拦截器正常（401 提示等）
```

---

## 冲突处理说明

以下文件在合并时可能需要手动处理：

| 文件 | 说明 |
|---|---|
| `apps/*/src/modules/` | 业务模块，**不要合并**，保持各分支自己的版本 |
| `apps/*/src/mock/` | Mock 数据，各分支自行维护 |
| `apps/*/src/models/` | 数据模型，各分支自行维护 |

**核心原则：框架代码（packages/）统一，业务代码（apps/*/modules/）独立。**

---

## 关键变更对照表

| 变更项 | 旧 | 新 |
|---|---|---|
| 生成目录 | `.boe-development/` / `.boe-production/` | `.boe/` |
| 入口导入 | `import('./.boe-{env}/entry.ts')` | `import './.boe/entry.ts'` |
| Vite 插件 | app 手动注册 `boeVitePlugin()` | 框架自动注册 |
| 组件解析 | 只支持 `a-*` 前缀 | 支持 `a-*` + `tiny-*` 前缀 |
| 配置分离 | 全部在 `boe.config.ts` | 构建时 `boe.config.ts` + 运行时 `src/main.ts` |
| CLI 核心逻辑 | `@boe/cli` 包含全部 | `@boe/cli` (薄壳) + `@boe/compiler` (核心) |
| 公共工具 | 分散在各包 | `@boe/shared` |
