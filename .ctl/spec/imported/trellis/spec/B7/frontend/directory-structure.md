# B7 Directory Structure

> B7 应用目录布局与文件职责

---

## Directory Layout

```
apps/B7/
├── Dockerfile                    # 单应用 Docker 构建（monorepo 根目录 build）
├── boe.config.ts                 # 构建时配置：title, maxTabs, enums
├── index.html                    # 入口 HTML，加载 src/boe-entry.ts
├── package.json                  # catalog: + workspace:* 依赖引用
├── postcss.config.js             # PostCSS：tailwindcss + autoprefixer
├── tailwind.config.ts            # important: true，扫描 src/ + plugin-tiny-ui + plugin-theme
├── tsconfig.json                 # 路径别名：#/→src/, boe→.boe/index.ts, @@/→modules/
├── vite.config.ts                # 仅 server.proxy + optimizeDeps.exclude，NO plugins
├── .env.development              # VITE_APP_ID=b7-mdl-fps
├── .env.production               # 生产环境变量
├── public/
│   ├── logo.png                  # 实际 PNG logo（~2KB）
│   └── img/avatar.png            # 头像
├── assets/
│   └── logo.png                  # 源 logo（与 public 相同）
└── src/
    ├── App.vue                   # 根组件：<RouterView :key="$route.fullPath" />
    ├── boe-entry.ts              # 单行：import './.boe/entry.ts'
    ├── main.ts                   # defineRuntimeConfig：login, request, access, logics
    ├── routes.config.ts          # layoutRoutes 数组定义所有路由
    ├── shims.d.ts                # 虚拟模块声明（boe-startup, boe-dynamic, generated-pages）
    ├── auto-imports.d.ts         # 自动生成（unplugin-auto-import）
    ├── layout/                   # 框架布局组件（非业务）
    │   ├── index.ts              # 导出 MainLayout, LoginLayout, CustomLayout
    │   ├── MainLayout.vue        # 使用 DefaultLayout from @boe/plugin-tiny-ui/layout
    │   ├── LoginLayout.vue       # 登录页布局
    │   └── CustomLayout.vue      # 自定义布局示例
    ├── models/                   # 数据模型（框架 require）
    │   ├── menu.ts               # Tab 管理、菜单加载、maxTabs
    │   └── user.ts               # 登录状态、token、roles — 框架 useModel('user') 调用
    ├── modules/                  # 业务页面（每个模块独立目录）
    │   ├── common/               # 共享组件与工具
    │   ├── demand/               # 需求管理
    │   ├── homePage/             # 首页
    │   ├── material/             # 物料管理
    │   ├── plan-execute/         # 执行监控
    │   ├── plan-result/          # 结果审视
    │   ├── production-data/      # 生产管理
    │   ├── production-plan/      # 计划生成
    │   └── system-manage/        # 系统管理
    ├── mock/                     # Mock 数据（开发用）
    ├── styles/
    │   └── common.css            # 全局 Tailwind 组件样式（card, table, button, filter）
    └── .boe/                     # BOE CLI 生成（gitignored）
        ├── entry.ts              # 生成入口
        ├── routes.ts             # 生成路由
        ├── index.ts              # 导出 defineRuntimeConfig 等
        ├── components.d.ts       # 组件类型声明
        └── auto-imports.d.ts     # 自动导入声明
```

---

## Module Internal Structure

每个业务模块 `modules/{name}/` 遵循统一内部分层：

```
modules/{name}/
├── api/              # API 请求定义（函数 + 参数类型）
├── types/            # 模块内 TypeScript 类型/接口
├── presenters/       # 组合函数（useXxx），业务逻辑层
├── pages/            # Vue 页面组件
│   ├── {page}.vue                    # 直接页面
│   └── {page}/                       # 页面子组件目录
│       ├── sub-component.vue
│       └── presenters/               # 页面级 presenter（可选）
└── constants/        # 常量定义（可选，如 plan-result）
└── utils/            # 模块工具函数（可选，如 plan-result）
```

---

## Key Conventions

- `.boe/` 目录 gitignored，由 `boe dev`/`boe build` 自动生成
- `boe-entry.ts` 是唯一入口，仅一行 `import './.boe/entry.ts'`
- `index.html` 的 `<script>` 指向 `src/boe-entry.ts`（非 main.ts）
- `common.css` 提供全局可复用的 Tailwind 组件样式类
- `public/` 为静态资源，`assets/` 为源文件（logo 在两处保持一致）
