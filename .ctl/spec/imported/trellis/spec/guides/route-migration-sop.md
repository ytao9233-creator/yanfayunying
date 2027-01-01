# Framework Migration SOP: B10_develop → main

> 将 B10_develop 分支的 app 迁移到 main 分支框架架构的标准化操作流程。

---

## 变更全景

`B10_develop`（基准 `e34d9675`）→ `main` 之间，`packages/` 有 **208 个文件变更，+7645/-3594 行**。

### 新增包（3 个）

| 包 | 用途 | 必须在 app 依赖中 |
|---|------|-----------------|
| `@boe/compiler` | 编译时 Service/PluginAPI/Hook 引擎（从 `cli/service.ts` 拆出） | 否（框架内部使用） |
| `@boe/shared` | 公共类型、常量、工具函数 | 否（被其他包依赖传递） |
| `@boe/plugin-track` | 埋点上报与操作日志 | 可选，按需加入 |

### 架构级变更

#### 1. 编译时引擎重写：`cli/service.ts` → `@boe/compiler`

**B10_develop**: `cli/service.ts` 内联了全部逻辑（772 行）：plugin 加载、hook 执行、路由生成、文件生成。

**main**: 拆为 `@boe/compiler` 包，`cli/service.ts` 仅 124 行薄封装。核心类：
- `Service` (`compiler/src/service/Service.ts`) — 编排插件生命周期
- `PluginAPI` (`compiler/src/service/PluginAPI.ts`) — 插件 API（`onGenerateFiles`, `modifyRoutes`, `writeTmpFile` 等）
- `Config` + Zod schema (`compiler/src/config/`) — 配置校验

**对 app 的影响**: 无直接代码变更，但需要确保 `@boe/cli` 和 `@boe/preset-buildin` 已重新构建。

#### 2. Preset 声明式改造

**B10_develop**: `preset-buildin/plugin.ts` 是一个大函数，手动 `import()` 各插件并调用。

**main**: `preset-buildin/plugin.ts` 返回插件路径数组，由 Service 自动加载：

```ts
export default () => ({
  plugins: [
    './plugins/registerMethods',    // 必须 first
    './plugins/core/configDefaults',
    './plugins/core/generateFiles', // 路由生成在这里
    './plugins/commands/define',
    './plugins/commands/console',
    './plugins/commands/globalcss',
    './plugins/commands/title',
    './plugins/features/coreAutoImport',
    '@boe/plugin-router/plugin',
    '@boe/plugin-model/plugin',
    '@boe/plugin-access/plugin',
    '@boe/plugin-enums/plugin',
    '@boe/plugin-track/plugin',     // 新增
  ],
})
```

**对 app 的影响**: 如果 app 之前有自己的 preset，需要改为声明式格式。

#### 3. 路由生成：`<route>` 块恢复 + redirect 保留

**B10_develop**: `generateFiles.ts` 只读 `routes.config.ts`，`<route>` 块被 `vite-plugin.ts` 静默丢弃为 `export default {}`。`flattenRoutes` 不保留 `redirect` 字段。

**main**:
- `scanVueRouteBlocks` 递归扫描 `src/modules/**/*.vue`，正则提取 `<route>` JSON
- 合并到 `routes.config.ts` 产出的路由（补充 `name`、`meta`）
- 未匹配的 `<route>` 块自动生成路由（默认 `layout: 'MainLayout'`）
- 同 path 去重（`routes.config.ts` 优先）
- `flattenRoutes` 保留 `redirect` 字段

**对 app 的影响**: 见下方 "每个 App 迁移步骤"。

#### 4. 运行时 Layout 架构重构

**B10_develop**: 每个路由独立包裹 Layout（`defineAsyncComponent` + `h(Layout, null, h(Page))`）。每个路由切换都重新创建 Layout 实例。

**main**: 同一 Layout 的路由合并为一组，共享一个 Layout 实例（`children` 嵌套路由 + `RouterView`）。Layout 状态（侧边栏、tabs 等）在页面间切换时保持。

```ts
// main 的结构
{
  path: '/',
  component: LayoutShell-MainLayout,
  children: [
    { path: '/dashboard', component: DashboardPage },
    { path: '/demand/sales', component: SalesPage },
  ]
}
```

**对 app 的影响**: 无代码变更，但行为变化：
- Layout 组件的 `onMounted` 只触发一次（首次进入该 Layout）
- 页面间切换不再重建 Layout
- 如果之前有 Layout 状态在 `setup()` 里初始化，现在只会初始化一次

#### 5. Vite 别名统一

**B10_develop**: 别名分散在 `preset-buildin/plugin.ts` 的 `modifyConfig` 中。

**main**: 别名在 `cli/vite-plugin.ts` 统一注册：

| 别名 | 指向 | 用途 |
|------|------|------|
| `boe` | `src/.boe/index.ts` | 虚拟模块入口 |
| `@@` | `src/.boe/` | 临时文件目录 |
| `#` | `src/` | 源码目录 |
| `#/` | `src/` | 源码目录（带尾斜杠） |

**对 app 的影响**: `routes.config.ts` 中的 `component` 路径可以用 `#/modules/...` 代替绝对路径。

#### 6. 临时目录迁移

**B10_develop**: `.boe-{mode}/`（如 `.boe-development/`）。

**main**: `.boe/`（固定目录名，不区分 mode）。

**对 app 的影响**: `.gitignore` 中将 `.boe-*` 改为 `.boe/`。

#### 7. 插件 tsup 统一

所有 `@boe/plugin-*` 包新增了 `tsup.config.ts`，统一双入口构建（`index.ts` + `plugin.ts`）。`plugin.ts` 作为编译时入口，只被 `@boe/compiler` 使用。

---

## 每个 App 迁移步骤

### Phase 0: 确保 packages 已构建

```bash
# 在 monorepo 根目录，按依赖序构建
pnpm -r run build
# 或者至少构建这几个
pnpm --filter @boe/shared build
pnpm --filter @boe/compiler build
pnpm --filter @boe/build-utils build
pnpm --filter @boe/preset-buildin build
pnpm --filter @boe/cli build
```

### Phase 1: App 配置文件变更（共 7 个文件）

以下以 B10_develop 上的 `apps/B10` 为基准，逐个文件说明变更。

---

#### 1.1 `package.json` — 依赖规范化

**旧**（B10_develop）:
```jsonc
{
  "dependencies": {
    "vue": "catalog:",
    "pinia": "^2.3.0",           // ← 硬编码版本
    "echarts": "catalog:",
    "boe": "workspace:*",
    // ... 缺少 @boe/plugin-icon（移到 devDeps 了）
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "catalog:",
    "vite": "catalog:",
    "pinia": "^2.3.0",           // ← 重复
    "typescript": "catalog:",
    "tailwindcss": "^3.4.17",    // ← 硬编码版本
    "postcss": "^8.4.38",        // ← 硬编码版本
    "autoprefixer": "^10.4.19",  // ← 硬编码版本
    "stylus": "^0.64.0"          // ← 硬编码版本
  }
}
```

**新**（main）:
```jsonc
{
  "dependencies": {
    "@boe/plugin-access": "workspace:*",
    "@boe/plugin-enums": "workspace:*",
    "@boe/plugin-model": "workspace:*",
    "@boe/plugin-request": "workspace:*",
    "@boe/plugin-router": "workspace:*",
    "@boe/plugin-theme": "workspace:*",
    "@boe/plugin-tiny-ui": "workspace:*",
    "@boe/plugin-track": "workspace:*",   // ← 可选新增
    "@boe/preset-buildin": "workspace:*",
    "@boe/runtime": "workspace:*",
    "@opentiny/vue": "catalog:",
    "@opentiny/vue-icon": "catalog:",
    "boe": "workspace:*",
    "echarts": "catalog:",
    "pinia": "catalog:",         // ← 全部 catalog:
    "vue": "catalog:"
  },
  "devDependencies": {
    "@boe/cli": "workspace:*",
    "@boe/plugin-icon": "workspace:*",    // ← 从 deps 移入
    "@vitejs/plugin-vue": "catalog:",
    "autoprefixer": "catalog:",           // ← 全部 catalog:
    "postcss": "catalog:",
    "stylus": "catalog:",
    "tailwindcss": "catalog:",
    "typescript": "catalog:",
    "vite": "catalog:"
  }
}
```

**改动要点**:
- 所有版本号改为 `catalog:`（统一由 `pnpm-workspace.yaml` 管理）
- `@boe/plugin-icon` 从 `dependencies` 移到 `devDependencies`（编译时才需要）
- 去掉 `devDependencies` 中重复的 `pinia`
- 可选加入 `@boe/plugin-track`；不要再加入 `track-report-sdk`（当前 `@boe/plugin-track` 已不使用该 SDK）

---

### Phase 0A: 如果 App 拆成 submodule

当 app 从 monorepo 拆成独立仓库后，主仓库只保留 submodule 指针。迁移时必须同时处理主仓库与子仓库。

#### 0A.1 拆分并接回主仓库

```bash
# 从主仓库历史中拆出 app 目录
git subtree split --prefix=apps/<APP_NAME> -b split-<APP_NAME>

# 推送到新 app 仓库
git push <APP_REPO_URL> split-<APP_NAME>:main

# 主仓库移除原目录后，以 submodule 接回
git submodule add -b main <APP_REPO_URL> apps/<APP_NAME>
```

#### 0A.2 pnpm workspace 必须包含 submodule app

```yaml
packages:
  - apps/<APP_NAME>
  - packages/*
```

保持 app 内部依赖使用 `workspace:*` 和 `catalog:`，不要因为拆成 submodule 改成固定版本。该 app 仍在 monorepo workspace 内安装和构建。

#### 0A.3 Dockerfile/CI 初始化指定 submodule

仓库 checkout 后如 submodule 尚未初始化，Dockerfile 或 CI 里需要显式拉取目标 app：

```bash
git submodule update --init apps/<APP_NAME>
```

如果 app 内部还有嵌套 submodule：

```bash
git submodule update --init --recursive apps/<APP_NAME>
```

多个 app 可一次初始化：

```bash
git submodule update --init apps/<APP_NAME> apps/<OTHER_APP_NAME>
```

> 注意：如果 Docker build context 不包含 `.git` 目录，`git submodule update` 会失败。此时应在 DevOps checkout 阶段开启 submodule，或在 Dockerfile 内先 `git clone` 主仓库再初始化 submodule。

---

#### 1.2 `vite.config.ts` — 大幅精简

**旧**（B10_develop）:
```ts
import { defineConfig } from 'vite'
import { boeVitePlugin } from '@boe/cli'      // ← 手动引入

export default defineConfig(({ mode }) => ({
  plugins: [...boeVitePlugin()],               // ← 手动注册
  resolve: { dedupe: ['vue'] },
  build: { sourcemap: ..., minify: ... },
  logLevel: 'warn',
  server: { host: true, port: 3000, proxy: { ... } },
  publicDir: 'assets',                         // ← 非 public
  optimizeDeps: {
    exclude: [                                  // ← 一大堆排除
      '@boe/cli', '@boe/core', '@boe/plugin-request',
      '@boe/plugin-router', '@boe/plugin-theme',
      '@boe/plugin-tiny-ui', '@boe/runtime',
      '@boe/preset-buildin', '@boe/build-utils',
      '@boe/tsconfig', 'B10-fp', 'boe', 'playground',
    ],
  },
}))
```

**新**（main）:
```ts
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  server: {
    host: true,
    port: 3000,
    proxy: { /* 只保留 proxy 配置 */ },
  },
  optimizeDeps: {
    exclude: ['@boe/plugin-theme'],  // ← 只排除这一个
  },
}))
```

**改动要点**:
- 去掉 `import { boeVitePlugin }`，CLI 自动注册
- 去掉 `plugins: [...boeVitePlugin()]`
- 去掉 `resolve.dedupe`、`build.sourcemap/minify`、`logLevel`（框架处理）
- 去掉 `publicDir: 'assets'`（回归默认 `public/`）
- `optimizeDeps.exclude` 只保留 `@boe/plugin-theme`

---

#### 1.3 `tsconfig.json` — 路径修正

**旧**:
```jsonc
{ "compilerOptions": { "paths": {
  "boe": ["src/.boe-development/index.ts"]   // ← 带环境后缀
} } }
```

**新**:
```jsonc
{ "compilerOptions": { "paths": {
  "boe": [".boe/index.ts"]                   // ← 固定 .boe/
} } }
```

同时 `include` 中的 `src/.boe-development/**/*.d.ts` 改为 `.boe/**/*.d.ts`。

---

#### 1.4 `boe.config.ts` — 只保留编译时配置

**旧**（B10_develop）:
```ts
import { ref } from 'vue'        // ← 不应在编译配置里引入 Vue

export default {
  title: 'My B10 FP',
  request: { timeout: 150000 },  // ← 运行时配置，应放 main.ts
  login: { ... },                // ← 运行时配置
  access: { ... },               // ← 运行时配置
  enums: { ... },
}
```

**新**（main）:
```ts
export default {
  title: 'My B10 FP',
  maxTabs: 5,
  enums: {
    status: [['0', 'Disabled'], ['1', 'Enabled']],
  },
  track: { baseUrl: '/trackerApi/report/data' },  // 可选
}
```

**改动要点**:
- 去掉 `import { ref } from 'vue'`
- 去掉 `request`、`login`、`access`、`manualDownload` 等运行时配置（移到 `main.ts`）
- 只保留 `title`、`maxTabs`、`enums`、`track` 等编译时/菜单级配置

---

#### 1.5 `src/main.ts` — 补齐运行时配置

**旧**（B10_develop）:
```ts
import { defineRuntimeConfig } from 'boe'
import { Modal } from '@opentiny/vue'
import { ref } from 'vue'        // ← 多余

export default defineRuntimeConfig({
  logics: { onHttpResponse: ..., onHttpResponseError: ... },
})
```

**新**（main）:
```ts
import { defineRuntimeConfig } from 'boe'
import { Modal } from '@opentiny/vue'

export default defineRuntimeConfig({
  login: {
    isTitlePrefix: false,
    title: 'B10 FP智能排产系统',
    welcomeTitle: '欢迎进入',
    logoSrc: '/logo.png',
    usernamePlaceholder: '请输入工号',
  },
  request: {
    timeout: 150000,
  },
  access: {
    roles: {
      admin: ['*'],
      user: ['/', '/home'],
    },
  },
  logics: {
    async onHttpResponse(ctx: { response: { data: unknown } | null }) {
      const { response } = ctx
      if (response && response.data) {
        (ctx as { response: unknown }).response = response.data
      }
    },
    async onHttpResponseError(ctx: { error: { response?: { status?: number; data?: { message?: string }; message?: string }; message?: string } | null }) {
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

**改动要点**:
- 去掉 `import { ref } from 'vue'`
- 从 `boe.config.ts` 迁入 `login`、`request`、`access` 配置
- 类型标注从 `any` 改为具体类型（可选但推荐）

---

#### 1.6 `src/routes.config.ts` — 加根 redirect

```ts
export const layoutRoutes = [
  { path: '/', redirect: '/dashboard' },  // ← 新增
  // ... 原有路由不变
]
```

---

#### 1.7 `.gitignore` — 新增或修正

**新增文件** `.gitignore`（如果没有的话）:
```
.boe/
dist
node_modules
.turbo
```

如果已有 `.gitignore`，将 `.boe-*` 改为 `.boe/`。

---

#### 1.8 `tailwind.config.ts` — 不要启用全局 `important`

```ts
export default {
  content: [
    './src/**/*.{vue,js,ts,jsx,tsx}',
    '../../packages/plugin-tiny-ui/src/layout/**/*.{vue,js,ts,jsx,tsx}',
    './node_modules/@boe/plugin-tiny-ui/dist/**/*.{js,mjs}',
  ],
}
```

**不要配置** `important: true`。Tailwind 会生成 `.block { display: block !important; }` 等工具类，可能覆盖 OpenTiny `v-show` 写入的 `display: none`，导致 `tiny-grid` / `v-loading` 的 loading 遮罩关闭后仍显示。

发布为独立 app 时，`../../packages/plugin-tiny-ui/src/layout` 不存在；必须额外扫描 `./node_modules/@boe/plugin-tiny-ui/dist/**/*.{js,mjs}`，否则 `DefaultLayout.vue` 里的 `flex`、`h-screen`、`overflow-hidden` 等 Tailwind 工具类会被 purge，表现为 Layout/Tailwind 样式丢失。

---

#### 1.9 `src/models/user.ts` — 必须存在

框架登录流程 (`@boe/plugin-tiny-ui`) 调用 `useModel('user')`，每个 app **必须**有此文件。如果 B10_develop 上没有，需要从 B7/B8/B20 复制并按需调整：

```ts
import { reactive } from 'vue'
import { authRequestClient } from '@boe/plugin-request'
import { Modal } from '@opentiny/vue'

interface LoginData { token?: string; data?: { token?: string; userInfo?: UserInfo }; userInfo?: UserInfo; user?: UserInfo }
interface UserInfo { name?: string; username?: string; account?: string; userName?: string; roles?: string[]; [key: string]: unknown }

export default function user() {
  const state = reactive({
    name: '' as string,
    roles: [] as string[],
    token: sessionStorage.getItem('token') || (import.meta.env.DEV ? 'mock-dev-token' : ''),
    userInfo: null as UserInfo | null,
  })
  const setLoginInfo = (data: LoginData) => { /* ... */ }
  const fetchUserInfo = async () => { /* ... */ }
  const login = (name: string) => { /* ... */ }
  const logout = () => { /* ... */ }
  return { state, setLoginInfo, fetchUserInfo, login, logout }
}
```

### Phase 2: 验证 `<route>` 块

```bash
grep -rl "<route>" src/modules/ | wc -l
```

所有 `<route>` 块必须是合法 JSON：

```vue
<route>
{
  "path": "/module/page-name",
  "name": "PageName",
  "meta": {
    "requiresAuth": true,
    "title": "页面标题"
  }
}
</route>
```

| 字段 | 必填 | 说明 |
|------|------|------|
| `name` | 是 | PascalCase，用于 `router.push({ name: '...' })` |
| `meta.requiresAuth` | 是 | `true` 或 `false` |
| `meta.title` | 几乎必填 | 菜单/面包屑文字 |
| `path` | 条件必填 | `routes.config.ts` 已覆盖的可省略；自动发现路由必须有 |

### Phase 3: 构建验证

```bash
cd apps/<APP_NAME> && pnpm dev
```

### Phase 4: 检查生成的 `src/.boe/routes.ts`

---

## 合并优先级

```
routes.config.ts 的 meta  >  <route> 块的 meta  >  默认 layout
```

1. **`name`**: `routes.config.ts` 优先，缺失时从 `<route>` 块取
2. **`meta`**: `<route>` 块提供基础值，`routes.config.ts` 覆盖
3. **`layout`**: `routes.config.ts` 的 parent meta 传入；自动发现路由默认 `MainLayout`
4. **`path`**: `routes.config.ts` 定义的路径优先，`<route>` 块同路径不重复生成
5. **`component`**: 如果 `routes.config.ts` 已声明 path 但按路径推导不到组件，框架会按 `<route>.path` 回填实际 Vue 文件组件路径

### 路由 name 与菜单 code 对齐

菜单驱动路由时，`route.name` 必须使用菜单节点的 `code` / `menuCode`，不要使用中文标题。

```ts
const route = {
  path: menu.path,
  name: menu.code,
  meta: { title: menu.name, requiresAuth: true, layout: 'MainLayout' },
}
```

对应页面 `<route>` 块也保持一致：

```vue
<route>
{
  "path": "/system/device-management",
  "name": "DeviceManagement",
  "meta": { "title": "设备管理", "requiresAuth": true }
}
</route>
```

Wrong vs Correct:

```jsonc
// Wrong: name 用中文标题，无法和菜单 code 组成稳定映射
{ "path": "/system/device-management", "name": "设备管理" }

// Correct: name 和菜单 code/menuCode 对齐
{ "path": "/system/device-management", "name": "DeviceManagement" }
```

---

## 常见问题

### Q: 页面有 `<route>` 块但没出现在路由表

`<route>` 块没声明 `path`，且 `routes.config.ts` 也没覆盖。在 `<route>` 块中加 `"path": "/module/page-name"`，或在 `routes.config.ts` 中添加条目。

### Q: 不想用 MainLayout 的页面

在 `<route>` 块中设 `"layout": false`。

### Q: `common/pages/index.vue` 的 redirect 组件还需要吗

不需要。在 `routes.config.ts` 中用 `{ path: '/', redirect: '/dashboard' }` 替代。去重逻辑会自动跳过该页面的 `<route>` 块。

### Q: 发布包进入 `/login` 却显示 404

先检查生成的 `src/.boe/routes.ts` 是否包含 `/login`。`@boe/plugin-tiny-ui/plugin` 必须在 `@boe/preset-buildin` 的编译时插件列表中，否则 Tiny UI 运行时会把未登录用户重定向到 `/login`，但路由表没有登录页，最终命中 404。

同时确认 `@boe/runtime` 使用 `boe.config.ts` 生成的 `router.mode` / `router.base` 创建 history：`mode: 'hash'` 必须走 `createWebHashHistory(base)`，发布包部署在无 SPA fallback 的静态目录时不能强制 `createWebHistory()`。

### Q: `/login` 报 `[plugin-model] Model "user" not found`

先确认 `src/.boe/plugin-model/models.ts` 已生成并包含 `user`。如果生成文件存在但登录页仍报错，检查是否存在多个 `@boe/plugin-model` 实例：`boe -> @boe/preset-buildin -> @boe/plugin-tiny-ui -> @boe/plugin-model` 可能被 Vite 预构建成和运行时插件不同的模块实例。`@boe/plugin-model` 的 registry 必须挂在 `globalThis[Symbol.for('boe.plugin-model.runtime')]`，不能只用模块级 `Map`，否则运行时插件注册了 models，`ALogin` 读取到的却是空 registry。

更新依赖后清理 `node_modules/.vite`，避免 Vite 继续使用旧的预构建 login chunk。

### Q: 迁移后 Layout 状态（tabs/侧边栏）在页面切换时丢失

这是旧架构的预期行为（每个路由独立 Layout）。新架构合并了同 Layout 路由为 children，状态会保持。如果某个页面需要独立 Layout 实例，给它设不同的 `meta.layout` 值。

### Q: `@boe/plugin-track` 要加吗

可选。如需埋点功能，在 app 的 `package.json` 加 `"@boe/plugin-track": "workspace:*"`，然后在 `main.ts` 中配置 `track` 选项。

不要额外添加 `track-report-sdk`。当前 `@boe/plugin-track` 运行时直接使用 `@boe/plugin-request` 上报，并通过 `@boe/plugin-model` 读取用户信息；`track-report-sdk` 是旧实现遗留依赖。

如果维护 `@boe/plugin-track` 包本身，依赖应包含：

```jsonc
{
  "dependencies": {
    "@boe/plugin-model": "workspace:*",
    "@boe/plugin-request": "workspace:*",
    "@boe/runtime": "workspace:*",
    "zod": "catalog:"
  },
  "peerDependencies": {
    "vue": "catalog:",
    "vue-router": "catalog:"
  }
}
```

### Q: 表格 loading 状态已经变 false，但遮罩还在

优先检查 Tailwind 是否启用了全局 `important: true`。如果启用，`.block { display: block !important; }` 可能覆盖 OpenTiny Loading 的 `v-show` 内联 `display: none`。

修复：移除 `tailwind.config.ts` 中的 `important: true`，不要用全局 important 提升 Tailwind 优先级。

---

## 完整 Checklist

```
框架侧（只需做一次）:
[ ] 1. git merge 或 cherry-pick main 分支的 packages/ 变更到目标分支
[ ] 2. pnpm install（新增 @boe/compiler、@boe/shared；可选 @boe/plugin-track；不要新增 track-report-sdk）
[ ] 3. pnpm -r run build（按依赖序构建所有包）

Submodule（仅 app 拆仓时）:
[ ] 3A. git subtree split 拆出 app 历史并推送到独立仓库
[ ] 3B. git submodule add -b main <APP_REPO_URL> apps/<APP_NAME>
[ ] 3C. pnpm-workspace.yaml 包含 apps/<APP_NAME>
[ ] 3D. Dockerfile/CI 初始化指定 submodule：git submodule update --init apps/<APP_NAME>

App 配置文件（每个 app 独立，共 9 项）:
[ ] 4.  package.json       — 版本号改 catalog:，plugin-icon 移 devDeps，去掉重复
[ ] 5.  vite.config.ts     — 去掉 boeVitePlugin 引入，去掉 resolve/build/logLevel，optimizeDeps 只留 plugin-theme
[ ] 6.  tsconfig.json      — boe 路径从 .boe-development/ 改为 .boe/，include 同步改
[ ] 7.  boe.config.ts      — 去掉 Vue import，去掉运行时配置（login/request/access），只留 title/maxTabs/enums
[ ] 8.  src/main.ts        — 补齐 login/request/access 配置，去掉多余 import，类型标注
[ ] 9.  src/routes.config.ts — 顶部加 { path: '/', redirect: '/dashboard' }
[ ] 10. .gitignore         — 确保 .boe/ 在忽略列表
[ ] 11. tailwind.config.ts — 不要启用 important: true（避免覆盖组件库 v-show/display:none）
[ ] 12. src/models/user.ts — 确保存在，导出 user model（框架登录依赖）

验证:
[ ] 13. pnpm dev 启动成功
[ ] 14. 检查 .boe/routes.ts — redirect/name/layout/dedup 全部正确
[ ] 15. route.name 与菜单 code/menuCode 对齐，path 相同的 <route> 能回填真实 component
[ ] 16. 浏览器验证：/ → redirect、页面切换 Layout 保持、router.push({ name }) 可用
[ ] 17. TinyGrid / v-loading 关闭后遮罩消失（检查无 .block display:block!important 覆盖）
```
