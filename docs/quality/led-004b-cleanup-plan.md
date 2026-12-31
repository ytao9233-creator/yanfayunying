# LED-004b 存量类型债分批清理方案（草案）

状态：批次 1–5 全部完成。批次 4 初始计划 10 条，按当前工作树复核后实际为 9 条（`SeaSaltAssistant.vue` 无诊断）；108 → 99，removed 9 / added 0。批次 5 清除项目管理剩余 99 条，99 → 0，removed 99 / added 0；playground 全量 typecheck 0 条、退出码 0。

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
| 1. 入口与启动链路 | 9 | 目标 9 条已清零；另因 `vite/client` 声明消除 3 条 `models/user.ts` 的 `ImportMeta.env` 与 1 条静态资源声明诊断。生成器只增加类型声明/断言模板，不改变运行时逻辑。 | 0 |
| 2. 用户模型 | 原计 8；当前 5 | 当前 5 条用户资料属性诊断已清零；原计 8 条中的 3 条 `ImportMeta.env` 已由批次 1 提前清除。请求响应按解包后的现有字段声明类型，无新增诊断。Build 通过、预览 console error 0；文件 lint 仍有 3 条既存 warning。 | 0 |
| 3. 业务页面 | 8 | 已完成；8 条清零，typecheck 116 → 108、removed 8 / added 0。Build 通过，两个页面预览 console error 0。改动文件 lint 0 error、683 条 warning，改动前基线同为 683，无新增。 | 0 |
| 4. playground 组件与布局 | 9（原计划 10） | 已完成；6 个 vendor JS 模块增加本地精确 `.d.ts`；SpecSelect callback/emits 包含 `undefined`；standalone 示例改为包内本地入口，并补可打开的示例入口。`ApprovalFlowConfig.vue` 消费端参数接受 `undefined`，现有空值早退逻辑不变。typecheck 108 → 99、removed 9 / added 0；build 通过；改动 TS/Vue 文件 lint 0/0；组件使用页面 console error 0。 | 0 |
| 5. 项目管理重点清理 | 99 | 已完成；99 → 0、removed 99 / added 0；`boardSnapshot.ts` 导出 `BoardSample`/`BoardResource`/`BoardProfile`，`samples`/`resources` 加显式泛型消除联合归并，`pools` key/group/hint 恢复 string；profiles 改 `Record` 消索引诊断；`selected.health` 移除与旧 `健康`/`风险` 的死比较。typecheck 0 条退出码 0；build 通过；改动 2 文件 lint 0 errors、182 warnings 同基线；两个项目详情打开看板预览 console error 0。 | 0 |

批次 4 前检查记录：项目 typecheck 命令入口和直接 vue-tsc 起初都显示 112 条，签名相同。其中 4 条在忽略的 `.boe/entry.ts`，因为 `packages/preset-buildin/dist` 停留在 12/26、早于 `d276b09` 的源模板类型修复；12/31 生成文件仍由该旧 dist 生成。按当前源码重建本地 dist、运行 playground build 刷新生成文件后，这 4 条清零，基线回到计划记录的 108。用户提供的 `b02d54a` 在本地对象库和 GitHub 均不存在；实际模板修复提交为 `d276b09`。这属于陈旧忽略生成产物，不是源码回归，无需新增问题编号。当前剩余 99 条均在项目管理（ProjectBoardDialog.vue 98、boardSnapshot.ts 1）。

## 建议批次

| 批次 | 范围 / 条数 | 建议改动面 | 风险与验收关注 |
|---|---|---|---|
| 1. 入口与启动链路 | BOE 入口、应用启动；9 条 | `src/.boe/entry.ts`、`src/boe-entry.ts`、`src/main.ts`；检查生成文件纳入 tsconfig 的方式、虚拟模块声明和回调参数类型 | **已完成。** 生成器单独提交类型模板修复；playground 声明虚拟模块并引入 `vite/client`，tsconfig 纳入 `src/.boe/**/*.ts` 并允许生成模型的 `.ts` 导入。目标 9 条清零，实际诊断总数 134→121，无新增。 |
| 2. 用户模型 | 5 条实际剩余（基线 8 条，其中 3 条已由批次 1 提前清除） | `src/models/user.ts`；基于 `/authAPI/auth/account/profile` 当前响应拦截器解包结构，为实际读取的 profile 字段定义类型并传入 request 泛型 | **类型修复已完成。** 仅为现有 `name`、`username`、`account`、`userName`、`roles` 字段定型；没有调整共享包或响应运行逻辑。Build 通过，typecheck 从 121 降至 116，预览 console error 0。Lint 有 3 条原有 `no-explicit-any` warning，均不在本批诊断代码范围。 |
| 3. 业务页面 | 业务价值 4 条、业绩目标规划 4 条；合计 8 条 | `ValueManagement.vue`、`performance-planning/data/goals.ts` | **已完成。** ValueManagement 的 NodeList 循环改用 `Array.from(...)`，消除迭代与内层 DOM 查询类型诊断；goals.ts 的类别映射和决策选项改为可变 `string[]`，满足消费组件 prop 类型。只改这两个源码文件，没有共享包或运行时逻辑改动。全量 typecheck 116→108，removed 8 / added 0；build 通过；业务价值管理和业绩目标规划预览 console error 0。Lint 0 errors、683 warnings，与改动前文件基线相同（ValueManagement 680、goals.ts 3），未新增 warning。 |
| 4. playground 组件与布局 | 原计划 10 条；当前复核实际 9 条 | `BoeListTable.vue`、`BoeButton.vue`、`BoeSelect.vue`、`BoeTabs.vue`、`SpecSelect.vue`、`boeTable.ts`、standalone examples/App.vue、`MainLayout.vue`；新增对应本地 vendor 类型声明和 standalone 示例入口 | **已完成。** 6 个 vendor JS 模块按实际导出补本地精确声明，没有 `any`；`SpecSelect` 回调与 emits 都包含 `undefined`，handler 仅扩展类型，消费端 `ApprovalFlowConfig` 保持原有空值早退；示例引用 `../index`，入口组件内包含本地 scoped 样式。Build 与 standalone package build 通过；typecheck 108→99、9 removed / 0 added；10 个 TS/Vue 改动文件 lint 0/0；项目清单、技术列表、技术看板、业务价值管理、人员配置、中心维护及 standalone 示例 console error 0。 |
| 5. 项目管理重点清理 | 99 条 | `ProjectBoardDialog.vue`（98）和 `boardSnapshot.ts`（1）；先把诊断按数据行、快照、表单字段和模板表达式归类，补模型边界后分小 PR 修，不按 99 条逐条改 | **已完成。** 根因是 `resources`/`samples` 联合类型被子类型归并成窄分支，连带 `pools` 的 key/group/hint 退化为 `{}`，模板级联 75 条 TS2345 与 18 条 TS2339；补 `BoardSample`/`BoardResource`/`BoardProfile` 并加显式泛型后其余诊断一并消除。99 → 0、removed 99 / added 0；build 通过；改动 2 文件 lint 0 errors / 182 warnings 与改前一致；PRJ-2026-014、PRJ-2026-011 看板预览 console error 0。 |

## 执行约束与验收建议

- 保持修复范围在 `apps/playground`；不修改 `packages/plugin-tiny-ui`、BoeDialog 实现或公共样式。
- 每批开始前保存诊断基线和文件分布；完成后重跑 typecheck，记录总数与该批文件数，确认没有新增诊断。
- 每批单独 lint 改动文件；涉及共享 playground 组件或数据模型时补对应页面操作回归。
- 先处理根因和类型边界，再看诊断是否级联消退；如果单批改动面明显超出表中范围，拆成更小批次。
- 批次 1–4 已完成。批次 4 前因本机旧 ignored dist 生成器出现 4 条临时诊断，按 `d276b09` 的现有模板修复重建并重生成后清零；本批无新增诊断。批次 5 已完成，累计 134 → 0，无新增诊断。
