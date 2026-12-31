# LED-004b 存量类型债分批清理方案（草案）

状态：批次 1 已完成；批次 2–5 仍仅规划，尚未开始修复。

## 盘点口径

统计来自本轮最终 `pnpm --filter playground typecheck` 日志：134 条基线诊断。数量是编译器输出的诊断条数，不等同于独立根因数；尤其 `ProjectBoardDialog.vue` 的 98 条可能由少量数据模型或推断问题级联产生，开工前应先归并根因。

## 模块分布

| 模块 | 诊断数 | 文件分布 |
|---|---:|---|
| 项目管理 | 99 | `ProjectBoardDialog.vue` 98；`boardSnapshot.ts` 1 |
| 用户模型 | 8 | `models/user.ts` 8 |
| BOE 入口与应用启动 | 9 | `.boe/entry.ts` 5；`boe-entry.ts` 1；`main.ts` 3 |
| playground 组件与布局 | 10 | `BoeListTable.vue` 2；`BoeButton.vue`、`BoeSelect.vue`、`BoeTabs.vue`、`SpecSelect.vue`、`boeTable.ts`、`SeaSaltAssistant.vue`、`sea-salt/standalone/examples/App.vue`、`MainLayout.vue` 各 1 |
| 业务价值 | 4 | `ValueManagement.vue` 4 |
| 业绩目标规划 | 4 | `performance-planning/pages/index.vue` 4 |
| **合计** | **134** |  |

## 批次进度

| 批次 | 基线 | 本批结果 | 当前余量 |
|---|---:|---|---:|
| 1. 入口与启动链路 | 9 | 目标 9 条已清零；另因 `vite/client` 声明消除 3 条 `models/user.ts` 的 `ImportMeta.env` 与 1 条 Vite 静态资源声明诊断。生成器只增加类型声明/断言模板，不改变运行时逻辑。 | 0 |
| 2–5. 其余模块 | 125（按目标批次口径） | 未开始 | 121 条实际剩余（4 条已被批次 1 的类型声明顺带消除） |

当前剩余 121 条分布：项目管理 99、用户模型 5、playground 组件与布局 9、业务价值 4、业绩目标规划 4。`src/.boe/entry.ts`、`src/boe-entry.ts` 与 `src/main.ts` 当前均无 typecheck 诊断。无新增诊断。

## 建议批次

| 批次 | 范围 / 条数 | 建议改动面 | 风险与验收关注 |
|---|---|---|---|
| 1. 入口与启动链路 | BOE 入口、应用启动；9 条 | `src/.boe/entry.ts`、`src/boe-entry.ts`、`src/main.ts`；检查生成文件纳入 tsconfig 的方式、虚拟模块声明和回调参数类型 | **已完成。** 生成器单独提交类型模板修复；playground 声明虚拟模块并引入 `vite/client`，tsconfig 纳入 `src/.boe/**/*.ts` 并允许生成模型的 `.ts` 导入。目标 9 条清零，实际诊断总数 134→121，无新增。 |
| 2. 用户模型 | 8 条 | `src/models/user.ts` 及直接消费它的 playground 页面；先定义稳定的用户/角色字段类型，再修调用点 | 中高。用户类型可能被多个页面共用，字段调整可能产生连锁诊断。每次只改一类字段，检查登录态、菜单权限和用户信息展示。 |
| 3. 业务页面 | 业务价值 4 条、业绩目标规划 4 条；合计 8 条 | `ValueManagement.vue`、`performance-planning/pages/index.vue` 及局部数据映射 | 中。可能涉及表单、列表和聚合值的联合类型。先为接口/mock 边界补类型，再处理模板表达式；检查筛选、编辑、保存和统计展示。 |
| 4. playground 组件与布局 | 10 条 | `src/components/BoeListTable.vue`、`BoeButton.vue`、`BoeSelect.vue`、`BoeTabs.vue`、`SpecSelect.vue`、`boeTable.ts`、SeaSalt 组件和 `MainLayout.vue` | 中高。组件复用面较大，可能影响多个存量页面。按组件逐个修，检查属性、事件和插槽契约；回归至少覆盖项目清单、技术列表和业务价值页面。 |
| 5. 项目管理重点清理 | 99 条 | `ProjectBoardDialog.vue`（98）和 `boardSnapshot.ts`（1）；先把诊断按数据行、快照、表单字段和模板表达式归类，补模型边界后分小 PR 修，不按 99 条逐条改 | 高。集中在大组件，可能牵涉项目数据、快照、编辑表单与列表字段。每个子批次记录根因数和诊断变化，覆盖列表/详情、新增/编辑、保存刷新、分页与快照展示。 |

## 执行约束与验收建议

- 保持修复范围在 `apps/playground`；不修改 `packages/plugin-tiny-ui`、BoeDialog 实现或公共样式。
- 每批开始前保存诊断基线和文件分布；完成后重跑 typecheck，记录总数与该批文件数，确认没有新增诊断。
- 每批单独 lint 改动文件；涉及共享 playground 组件或数据模型时补对应页面操作回归。
- 先处理根因和类型边界，再看诊断是否级联消退；如果单批改动面明显超出表中范围，拆成更小批次。
- 批次 1 已按用户确认开始并完成；后续批次仍需单独排期和确认后实施。
