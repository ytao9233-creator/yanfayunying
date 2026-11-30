# B7 Route Conventions

> 路由配置规则与路径映射约定

---

## Overview

B7 路由由 `src/routes.config.ts` 导出的 `layoutRoutes` 数组定义，经 `@boe/preset-buildin` 的 `flattenRoutes` 处理后生成最终路由表。

---

## layoutRoutes 结构

```ts
// src/routes.config.ts
export const layoutRoutes = [
  // 顶级路由 — 直接映射
  {
    path: '/dashboard',
    component: '#/modules/homePage/pages/index.vue',
    meta: { title: '首页', layout: 'MainLayout' },
  },

  // 带 children 的路由 — 父级仅定义 meta，children 定义页面
  {
    path: '/demand',
    meta: { title: '需求管理', layout: 'MainLayout' },
    children: [
      { path: 'sales', component: '#/modules/demand/pages/sale-demand.vue', meta: { ... } },
      { path: 'version-compare', meta: { ... } },  // 无 component → flattenRoutes 自动映射
    ],
  },
]
```

---

## flattenRoutes 自动映射规则

`@boe/preset-buildin` 的 `flattenRoutes` 会将 children 中**没有 `component`** 的路由自动映射为：

```
src/modules/{parent-path-segment}/pages/{child-path-segment}.vue
```

示例：`{ path: '/production-data', children: [{ path: 'wip-distribution' }] }`
→ `src/modules/production-data/pages/wip-distribution.vue`

---

## When You MUST Use Explicit `component`

当文件名与路由路径段不匹配时，**必须**写明 `component: '#/modules/...'`：

| 完整路径 | 路由 path | 实际文件 | 原因 |
|---------|-----------|---------|------|
| `/demand/sales` | `demand/sales` | `demand/pages/sale-demand.vue` | 文件名是 `sale-demand`，非 `sales` |
| `/material/stock` | `material/stock` | `material/pages/material-stock.vue` | 文件名带 `material-` 前缀 |
| `/material/arrival-plan` | `material/arrival-plan` | `material/pages/material-arrival-plan.vue` | 文件名带 `material-` 前缀 |
| `/material/bom` | `material/bom` | `material/pages/bom-manage.vue` | 文件名是 `bom-manage` |
| `/monitoring/input-output-monitor` | `monitoring/input-output-monitor` | `plan-execute/pages/in-out-execute.vue` | 路由 segment `monitoring` ≠ 模块目录 `plan-execute` |

```ts
// 路径与文件名匹配 — 无需显式 component
{ path: 'wip-distribution', meta: { title: 'WIP产出', layout: 'MainLayout' } }
// → 自动解析为 modules/production-data/pages/wip-distribution.vue ✅

// 路径与文件名不匹配 — 必须显式指定
{ path: 'sales', component: '#/modules/demand/pages/sale-demand.vue', meta: { ... } }
// → 不会自动找到 sale-demand.vue ❌ 自动映射会找 demand/pages/sales.vue
```

---

## Framework Route Injection

Apps must declare root redirect explicitly in `routes.config.ts`:

```ts
export const layoutRoutes = [
  { path: '/', redirect: '/dashboard' },
  // ...
]
```

`flattenRoutes` now preserves the `redirect` field.

**前提**：`layoutRoutes` 中必须存在 `/dashboard` 路径。B7 已在顶级定义 `{ path: '/dashboard', component: '...', meta: { title: '首页' } }`。

---

## redirect 字段

`flattenRoutes` **会保留** `redirect` 字段。在 `layoutRoutes` 中直接使用即可：

```ts
{ path: '/', redirect: '/dashboard' }
```

---

## Children 路径规则

- **子路由 path 不带前导 `/`**（相对路径）：
  ```ts
  children: [
    { path: 'sales', ... },    // ✅ 相对路径
    { path: '/sales', ... },   // ❌ 绝对路径 — 会脱离父级
  ]
  ```
- **顶级路由 path 必须带前导 `/`**：
  ```ts
  { path: '/dashboard', ... }  // ✅
  { path: 'dashboard', ... }   // ❌
  ```

---

## meta 字段规范

所有路由 meta 必须包含：

```ts
meta: {
  title: string,           // 页面标题（菜单显示）
  layout: 'MainLayout',    // 使用的布局组件名（对应 layout/index.ts 导出）
  requiresAuth?: boolean,  // 是否需要认证（子路由使用）
}
```

---

## 完整路由表映射

| 顶级路径 | 模块目录 | 子路由数量 |
|---------|---------|-----------|
| `/dashboard` | homePage | 0（直接页面） |
| `/demand` | demand | 5 |
| `/material` | material | 4 |
| `/production-data` | production-data | 12 |
| `/production-plan` | production-plan | 3 |
| `/plan-result` | plan-result | 6 |
| `/monitoring` | plan-execute | 1 |
