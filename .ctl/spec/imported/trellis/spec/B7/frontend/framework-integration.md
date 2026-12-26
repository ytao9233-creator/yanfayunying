# B7 Framework Integration

> BOE 框架在 B7 中的集成方式

---

## Overview

B7 通过 BOE CLI + plugins 体系运行。应用只需提供配置文件和约定目录，框架自动处理路由生成、布局注入、权限校验、请求封装。

---

## boe.config.ts — 构建时配置

```ts
// apps/B7/boe.config.ts
export default {
  title: 'My B7 MDL',    // 构建时使用的应用标题
  maxTabs: 5,            // 最大 tab 数量
  enums: {               // 枚举定义（框架注入）
    status: [
      ['0', 'Disabled'],
      ['1', 'Enabled'],
    ],
  },
}
```

- 仅构建时使用，不影响运行时行为
- `title` 与 `main.ts` 中 `login.title` 不同：前者用于构建元数据，后者用于登录页显示
- `enums` 通过 `@boe/plugin-enums` 注入到全局

---

## main.ts — 运行时配置

```ts
// apps/B7/src/main.ts
import { defineRuntimeConfig } from 'boe'
import { Modal } from '@opentiny/vue'

export default defineRuntimeConfig({
  login: {
    isTitlePrefix: false,
    title: 'B7 MDL智能排产系统',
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
    async onHttpResponse(ctx) { /* 解包 response.data */ },
    async onHttpResponseError(ctx) { /* 401 → Modal.message + 重新登录 */ },
  },
})
```

### 配置字段说明

| 字段 | 作用 | 注意 |
|-----|------|------|
| `login.title` | 登录页标题 | 区别于 `boe.config.ts` 的 `title` |
| `login.logoSrc` | 登录页 logo 路径 | 指向 `public/` 下的资源 |
| `login.usernamePlaceholder` | 输入框占位文本 | |
| `request.timeout` | 请求超时（ms） | B7 设为 150s，适应排产计算 |
| `access.roles` | 角色→路径映射 | `admin: ['*']` = 全部权限 |
| `logics.onHttpResponse` | 响应拦截 | B7 从 `response.data` 解包 |
| `logics.onHttpResponseError` | 错误拦截 | 401 时弹窗 + 跳转登录 |

---

## boe-entry.ts — 应用入口

```ts
// apps/B7/src/boe-entry.ts
import './.boe/entry.ts'
```

- **单行文件**，仅导入 BOE 生成的入口
- 不要在此文件添加任何其他逻辑
- `index.html` 的 `<script>` 指向此文件
- `.boe/entry.ts` 由 `boe dev`/`boe build` 自动生成

---

## vite.config.ts — 极简配置

```ts
// apps/B7/vite.config.ts
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  server: {
    host: true,
    port: 3000,
    proxy: {
      '/dev-api/authAPI': {
        target: 'http://10.10.181.50:10000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/dev-api\/authAPI/, ''),
      },
      '/dev-api': {
        target: 'http://10.10.239.179:8082',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/dev-api/, ''),
      },
      '/api': {
        target: 'http://10.10.249.242:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  optimizeDeps: {
    exclude: ['@boe/plugin-theme'],
  },
}))
```

### 禁止事项

- **NO** `plugins: [...]` — BOE CLI 自动注入所有 Vite 插件
- **NO** `resolve.alias` — 路径别名由 `tsconfig.json` 管理
- **NO** `boeVitePlugin()` — 不要手动调用 BOE Vite 插件
- 仅允许 `server.proxy`、`optimizeDeps`、`server.host/port`

---

## tsconfig.json — 路径别名

```json
{
  "paths": {
    "#/": ["src/*"],       // #/modules/xxx → src/modules/xxx
    "#/*": ["src/*"],      // #/modules/xxx → src/modules/xxx
    "@@/*": ["src/modules/*"], // @@/homePage → src/modules/homePage
    "@/*": ["src/*"],      // @/styles/common.css → src/styles/common.css
    "boe": [".boe/index.ts"]   // import { defineRuntimeConfig } from 'boe'
  }
}
```

- `#/` 前缀用于路由 component 路径：`'#/modules/demand/pages/sale-demand.vue'`
- `boe` 虚拟包指向 `.boe/index.ts`（生成文件）
- `@@/` 是 `modules/` 的快捷方式

---

## layout/ — 布局组件

布局组件**必须**存在于 `src/layout/` 并通过 `index.ts` 导出：

```ts
// src/layout/index.ts
export { default as CustomLayout } from './CustomLayout.vue'
export { default as MainLayout } from './MainLayout.vue'
export { default as LoginLayout } from './LoginLayout.vue'
```

`MainLayout.vue` 必须使用框架提供的 `DefaultLayout`：

```vue
<template>
  <DefaultLayout>
    <slot />
  </DefaultLayout>
</template>

<script setup lang="ts">
import '@boe/plugin-tiny-ui/layout/style.css'
import { DefaultLayout } from '@boe/plugin-tiny-ui/layout'
</script>
```

- `meta.layout` 中的字符串名必须匹配 `layout/index.ts` 的导出名
- `LoginLayout` 和 `CustomLayout` 是可选布局，按需使用

---

## models/ — 框架必需模型

### user.ts（必需）

框架登录流程通过 `useModel('user')` 调用此模型。必须导出返回 `{ state, login, logout, ... }` 的函数。

```ts
export default function user() {
  const state = reactive({
    name: '' as string,
    roles: [] as string[],
    token: sessionStorage.getItem('token') || '',
    userInfo: null as UserInfo | null,
  })

  return {
    state,
    setLoginInfo,   // 框架登录回调
    fetchUserInfo,  // 获取用户信息
    login,          // 本地登录
    logout,         // 清除状态
  }
}
```

### menu.ts（必需）

框架通过此模型加载菜单和管理 Tab：

```ts
export default function menu() {
  const state = reactive({
    isMenuCollapsed: false,
    currentTabPath: '',
    tabs: [] as ITab[],
    menuList: [] as any[],
    maxTabs: 5,
  })

  return {
    state,
    toggleMenu,
    loadMenu,   // 从 API 或 mock 加载菜单树
    addTab,
    closeTab,
    setMaxTabs,
  }
}
```

---

## package.json — 依赖引用方式

```json
{
  "dependencies": {
    "@boe/plugin-*": "workspace:*",   // 框架插件 → workspace 引用
    "boe": "workspace:*",             // 核心包
    "@opentiny/vue": "catalog:",      // 三方库 → catalog 版本
    "vue": "catalog:"
  },
  "devDependencies": {
    "@boe/cli": "workspace:*",        // CLI 工具
    "@boe/plugin-icon": "workspace:*",
    "tailwindcss": "catalog:"
  }
}
```

规则：`@boe/*` → `workspace:*`，第三方 → `catalog:`
