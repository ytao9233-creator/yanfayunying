# 通用页面模板约束

本项目是 BOE 通用后台页面模板。模板默认提供：左侧一级/二级导航、顶部标签导航、半透明玻璃卡片背景，以及空白业务页面容器。

## 1. 页面结构

业务页面统一使用：

```vue
<script setup lang="ts">
import BlankCardPage from '../../../components/BlankCardPage.vue'
</script>

<template>
  <BlankCardPage />
</template>
```

不要在业务页面内重新定义白色卡片、渐变背景、阴影、圆角或页面间距。需要新增内容时，只能在 `BlankCardPage.vue` 的两个卡片层中扩展。

“业绩目标规划”模块的步骤卡片使用 `apps/playground/src/modules/performance-planning/components/PlanningStep.vue`：

- 卡片仅显示居中的名称，不显示编号、辅助说明、连接箭头或选中效果。
- 左侧步骤列宽度为逻辑画布中的 `112px`，卡片填满步骤列，右侧内容占用剩余宽度。调整步骤卡宽度时必须同步调整列占位。
- “知悉决策”作为最后一步保留深色圆角收尾样式。

季度、月度和目标达成情况表格使用 `PlanningTable.vue` 统一标题栏、圆角、边框及列宽交互；单元格样式集中在页面 `.planning-table` 中。

- 每张表格独立按内容分配列宽，始终填满可用内容宽度。
- 拖动表头分隔线调整相邻两列，列宽以百分比保存，适配编辑和全屏播放时的等比缩放。
- 双击表头分隔线恢复内容自适应；不要在 `th`、`td` 或页面列类名上另加固定宽度。
- 月度表默认按对应季度列宽平均分配当季可见月份；用户拖动月度列后保留独立宽度，不再跟随季度变化。双击月度分隔线恢复季度联动。
- 页面设计坐标为 `1280×720`，映射到当前视口时四边精确留 `16px`，任务栏和正文卡片之间留 `16px`。五个步骤卡片背景与右侧对应区块等高，标题上下居中。
- 年度目标与知悉决策支持胶囊式折叠，用户可手动展开；进入编辑时两区自动展开。
- 收起/展开控件使用图标并保留无障碍名称，不显示操作文字；知悉/决策区不显示月份会议记录小标题。

## 2. 背景层和间距

- 页面外层必须使用全局 `.page-container`。
- 卡片背景必须复用全局 `.card-container`，保持半透明玻璃效果。
- 顶部卡片与顶部标签导航的间距固定为 `24px`。
- 顶部卡片与下方内容卡片的间距固定为 `16px`。
- 不要改成纯白背景；不要在页面级样式中覆盖 `.card-container` 的背景渐变、边框和阴影。
- 当前玻璃卡片样式来源：`apps/playground/src/styles/common.css`。

## 3. 导航约束

- 左侧第一个一级菜单固定为“业绩目标规划”，路由为 `/performance-planning`，不生成二级菜单。
- 一级导航文案统一由 `apps/playground/src/models/menu.ts` 中的 `TOP_LEVEL_LABEL` 控制。
- 二级导航文案统一由 `SECOND_LEVEL_LABEL` 控制。
- 一级导航图标和展开/收起交互由 `packages/plugin-tiny-ui/src/layout/components/RenderMenu.vue` 管理。
- 导航颜色、选中态、背景图和折叠态样式由 `packages/plugin-tiny-ui/src/layout/components/Menu.css` 管理。
- 导航默认展开至 `192px`；点击底部按钮收起至 `80px` 图标模式，悬停可查看名称。演示全屏时导航隐藏，退出后恢复。
- 顶部导航高度为 `44px`，演示全屏时为 `40px`。保留模板背景、颜色和树菜单交互。

## 4. 图片和资源

保留以下资源路径和视觉用途：

- `packages/plugin-tiny-ui/src/layout/components/bg-FP.png`：页面顶部/背景装饰。
- `packages/plugin-tiny-ui/src/layout/components/menu-FP.png`：左侧导航背景装饰。
- `packages/plugin-tiny-ui/src/layout/components/menu-FP-dark.png`：暗色导航背景装饰。
- `packages/plugin-tiny-ui/src/layout/components/logo.png`：导航 Logo。
- `apps/playground/assets/icon/`：业务图标资源目录。

新增资源应放在对应的 `assets` 或 `public` 目录，不要复制到页面目录中，也不要用 CSS、文字或临时占位图替代既有图片资源。

## 5. 构建和验证

修改 `packages/plugin-tiny-ui/src` 后，必须先构建 UI 包：

```bash
cd packages/plugin-tiny-ui
pnpm build
```

再构建业务应用：

```bash
cd apps/playground
pnpm build
```

开发预览：

```bash
cd apps/playground
pnpm dev
```

不要直接修改 `packages/plugin-tiny-ui/dist`；`dist` 是构建产物，必须通过包构建命令生成。

## 6. 删除和清理

- 删除页面时，同时删除对应的 route、页面专用 presenter、API、类型和专用图片。
- 删除导航时，同时从 `menu.ts` 的排序和图标映射中移除对应路径。
- 不要保留 `latest-unpacked`、旧 zip、测试截图、Playwright 报告或临时备份目录进入模板包。
- 业务页面清空后，保留路由和 `BlankCardPage.vue`，便于后续继续开发。
