# Center Weekly UI V2.0｜Code Mapping

分析日期：2026-10-15  
范围：回滚后的当前工作区 + 实施包中的两张参考图与 PRD

## 当前工程事实

当前工作区使用 Vue 3、Vite、BOE runtime、OpenTiny Vue 组件库和 pnpm workspace。

| 目标对象 | 当前发现 | 状态 |
| --- | --- | --- |
| 中心周报路由 | `apps/playground/src/.boe/routes.ts` 中不存在 `/center-weekly-report` | 缺失 |
| 中心周报页面组件 | `apps/playground/src/modules/center-weekly-report/` 不存在 | 缺失 |
| 中心周报数据/API | 未发现 `center-weekly`、`weekly-report` 或“中心周报”业务数据源 | 缺失 |
| 中心周报菜单入口 | `apps/playground/src/models/menu.ts` 未配置 | 缺失 |
| 页面布局 | `packages/plugin-tiny-ui/src/layout/DefaultLayout.vue` + MainLayout | 可复用 |
| 全局主题 | `packages/plugin-theme/src/theme-vars.css` | 可复用 |
| 通用页面容器 | `apps/playground/src/components/BlankCardPage.vue` | 可复用 |
| 业务表格/表单 | `apps/playground/src/styles/common.css`、OpenTiny 组件 | 可复用 |

## 可复用的真实代码

- `apps/playground/src/layout/MainLayout.vue`：默认后台页面壳。
- `packages/plugin-tiny-ui/src/layout/DefaultLayout.vue`：左侧导航、顶部导航、标签页和内容区域。
- `packages/plugin-tiny-ui/src/layout/components/Menu.vue`：导航收起、全屏隐藏导航事件。
- `packages/plugin-tiny-ui/src/layout/components/NavBar.vue`：系统顶栏。
- `packages/plugin-tiny-ui/src/layout/components/Tabs.vue`：页面标签页。
- `packages/plugin-theme/src/theme-vars.css`：颜色、文字、分割线、输入框、图表和阴影 Token。
- `apps/playground/src/styles/common.css`：卡片、表格、工具栏和页面容器通用样式。

## 1:1 页面结构映射

参考图 1（默认详情模式）：

`返回/标题/状态/操作 → 综合概览（目标、时间轴、01/03/05、02/04/06、07备注）→ 项目简介 → 业务流程 → 项目进度 → 关键指标 → 全部指标项 → 难点/卡点 → 技术落地 → 创新性 → 备注`

参考图 2（全屏模式）：

`项目标题/页码/关闭 → 目标元信息 → 里程碑时间轴 → 01/03/05 → 02/04/06 → 07备注`

当前工程没有对应组件，因此不存在可以直接映射的业务字段、事件或 API。

## 当前不能确认的内容

- 项目名称、状态、所属组织、周期、目标原文的真实来源。
- 图 2 的第二页内容及页码切换实现。
- “编辑”“相关说明”“全屏”“关闭”等按钮准确文案和现有动作。
- KPI 的真实精度、目标阈值、红绿判断规则和接口字段。
- AI 应用步骤数量、连接关系、技术策略行数、创新性完整条目。
- 项目进度和风险 Top3 的真实排序、计算和权限。

根据 PRD 约束，这些内容不能从低清截图自行补造。
