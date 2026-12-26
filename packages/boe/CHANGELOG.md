# boe

## 0.3.6

### Patch Changes

- @boe/preset-buildin@0.3.6

## 0.3.5

### Patch Changes

- @boe/preset-buildin@0.3.5

## 0.3.4

### Patch Changes

- @boe/preset-buildin@0.3.4

## 0.3.3

### Patch Changes

- @boe/preset-buildin@0.3.3

## 0.3.2

### Patch Changes

- feat(plugin-tiny-ui): 自定义菜单组件 + 收起/选中状态修复
  - 修复菜单收起状态下图标菜单对齐错乱的问题。
  - 修复点击含二级菜单的父级菜单时，所有二级菜单均被错误选中的问题。
  - 新增自定义菜单组件 `RenderMenu`，并将菜单逻辑从 `Menu.vue` 提取为公共组件。
  - 新增全局配置项 `menu: { showCustom: false }`，自定义菜单默认不显示，需显式开启。

- Updated dependencies
  - @boe/runtime@0.3.2
  - @boe/preset-buildin@0.3.2

## 0.3.1

### Patch Changes

- 2d340b0: fix(plugin-tiny-ui): 移除 config.ts 中硬编码的默认 `login.providerId`
  - 删除 `defaultPluginConfig.login.providerId` 的硬编码默认值（原 `1433652246872068`）。
  - 避免未配置 `VITE_PROVIDER_ID` / 未显式配置 `login.providerId` 时静默回退到
    一个错误的固定 providerId；现改为由宿主 App 的 `.env`（编译期注入）或 boe.config
    显式提供，缺失时为 `undefined`，不再误用默认租户。

- Updated dependencies [2d340b0]
  - @boe/runtime@0.3.1
  - @boe/preset-buildin@0.3.1

## 0.3.0

### Minor Changes

- 统一发布所有包至 0.3.0。

  ### feat(plugin-tiny-ui): 登录组件 providerId 支持配置化与编译期 env 注入
  - 新增 `login.providerId` 配置项，登录提交时改用 `pluginConfig.login.providerId`，
    不再在运行时直接读取 `import.meta.env.VITE_PROVIDER_ID`。
  - 编译期通过 `modifyAppConfig` 从宿主 App 的 `.env` 读取 `VITE_PROVIDER_ID` 注入
    `login.providerId`（仅在未显式配置时生效），解决组件以预构建产物发布、运行时
    无法读取宿主 Vite env 的问题。
  - 将 `vite` 声明为可选 peerDependency（`loadEnv` 所需），并提供 config.ts 中的
    运行时默认 providerId 作为回退。

  ### feat(plugin-tiny-ui): 默认布局背景改为 CSS 变量，支持宿主 App 注入覆盖
  - `DefaultLayout.css` 改写为 `DefaultLayout.less`。
  - 布局背景由写死的颜色/图片改为 CSS 变量，默认值集中在 `:root` 中定义：
    `--boe-layout-app-bg`、`--boe-layout-app-bg-dark`、`--boe-layout-bg-image`、
    `--boe-layout-bg-image-dark`、`--boe-layout-content-wrapper-bg`、`--boe-layout-page-bg`。
  - 宿主 App 可在自身全局样式中重定义同名变量即可覆盖布局背景。

  ### fix(preset-buildin): 配置层改为深合并，修复 login.providerId 等注入值被覆盖
  - 生成入口 `entry.ts` 的 `defaultConfig/compileConfig/userConfig` 合并由浅合并改为深合并。
  - 修复宿主 `main.ts` 仅含部分字段的 `login` 会整体覆盖编译期注入的 `login.providerId`
    （来自 `.env` 的 `VITE_PROVIDER_ID`），导致构建产物中该值回退到默认值的问题。

### Patch Changes

- Updated dependencies
  - @boe/runtime@0.3.0
  - @boe/preset-buildin@0.3.0

## 0.2.8

### Patch Changes

- @boe/preset-buildin@0.2.8

## 0.2.7

### Patch Changes

- @boe/preset-buildin@0.2.7

## 0.2.5

### Patch Changes

- @boe/preset-buildin@0.2.5

## 0.2.3

### Patch Changes

- fix(css): 用 CSS 级联层 @layer tiny 根治 Tailwind 工具类被 TinyUI/@opentiny 组件样式覆盖的问题，消除对 `important` hack 的依赖。
  - build-utils: 新增 `wrapCssInLayer` / `wrapDistCssInLayer` / `CSS_LAYER_TINY` 级联层工具。
  - plugin-tiny-ui: 构建期把全部组件 dist CSS 包进 `@layer tiny`（低优先级层）。
  - cli: 新增 vite 插件，把第三方 `@opentiny/*` CSS 包进 `@layer tiny`。
  - plugin-theme: **破坏性** — 移除 `@tailwind base/components/utilities` 入口（改由各 app 用 `@import "tailwindcss"` 自行声明，配合 Tailwind v4 层序 `@layer theme, base, tiny, components, utilities;`）；表格/下拉/暗色覆盖样式收进 `@layer tiny`。仅迁移到 v4、自带 tailwind 入口的 app 兼容。
  - @boe/preset-buildin@0.2.3
  - @boe/runtime@0.2.0

## 0.2.2

### Patch Changes

- @boe/preset-buildin@0.2.2

## 0.2.1

### Patch Changes

- @boe/preset-buildin@0.2.1

## 0.2.0

### Minor Changes

- Unify all framework packages to a single aligned release. Includes:
  - runtime: hash router mode support (`config.router.mode`)
  - plugin-model: global state instead of module singleton (fixes multi-instance/HMR registry pollution)
  - preset-buildin: register plugin-icon & plugin-tiny-ui; discover `@boe/plugin-*` recursively under `node_modules/@boe`
  - plugin-icon/plugin-track: copy assets/pages into dist via tsup `onSuccess`; fix dist resource paths
  - plugin-tiny-ui: import dropdown components in collapsed layout Menu (resolve unresolved-component warnings)

### Patch Changes

- Updated dependencies
  - @boe/preset-buildin@0.2.0
  - @boe/runtime@0.2.0

## 0.1.6

### Patch Changes

- @boe/preset-buildin@0.1.6

## 0.1.5

### Patch Changes

- @boe/preset-buildin@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies
  - @boe/runtime@0.1.4
  - @boe/preset-buildin@0.1.4

## 0.1.1

### Patch Changes

- Updated dependencies
  - @boe/preset-buildin@0.1.1

## 0.1.0

### Patch Changes

- Updated dependencies
  - @boe/preset-buildin@0.1.0

## 0.0.3

### Patch Changes

- @boe/preset-buildin@0.0.3

## 0.0.2

### Patch Changes

- release ready
- Updated dependencies
  - @boe/preset-buildin@0.0.2
  - @boe/runtime@0.0.2
