# 存量模块质量问题总账

## 汇总

- 问题数：9
- P0 阻断：0
- P1 功能不可用：5
- P2 体验样式/工程质量：4
- 按模块统计：业务价值看板 1；业务价值组件 2；项目清单 2；工程质量 4
- 已关闭：8；待解决/挂起：1
- 基线：分支 `feature/rd-operations-project`；checkpoint `fb486b3`（已同步到 GitHub；本地原 checkpoint 为 `4392c04`）
- 范围：仅修 `apps/playground`。未修改 `plugin-tiny-ui`、BoeDialog 实现或公共样式。
- typecheck 对照：`4392c04^` 与 `8cff488` 是同一提交；相同 `vue-tsc 3.3.0`、同步相同生成文件后，两处均为 143 条，当前修复前也是 143 条，规范化诊断签名相同，新增诊断数为 0。
- 本轮 typecheck 分档基线：A 运行时影响 3 条（2 个根因）；B 本轮改动文件 6 条；C 存量类型债 134 条。A、B 已清零。批次 1 的 9 条按计划清零，另顺带消除 4 条；批次 2 用户模型实际 5 条已清零（8 条基线中 3 条在批次 1 已提前清除）；批次 3 业务页面 8 条已清零。当前实际剩余 108 条，仍挂起。

## 问题条目

| 编号 | 模块/页面 | 文件:行 | 现象 + 证据 | 级别 | 建议修复 | 状态 |
|---|---|---|---|---|---|---|
| LED-001 | 业务价值 / 业务价值看板 | [menu.ts:222](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/models/menu.ts:222)；[business-value-dashboard.vue:10](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/center-weekly-report/pages/business-value-dashboard.vue:10) | 原有 `/business-value/dashboard` 有真实组件但侧边栏无入口。已在“业务价值”组增加“业务价值看板”，映射到既有路由；隔离浏览器中点击后看板标题和内容正常显示。 | P1 功能不可用 | — | 已解决 |
| LED-002 | 工程质量 / typecheck 命令 | [package.json:10](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/package.json:10) | playground 已提供 `pnpm --filter playground typecheck`，脚本为 `vue-tsc --noEmit -p tsconfig.json`。命令可运行；全量仍因 LED-004b 的 108 条存量诊断非零退出。 | P2 体验样式/工程质量 | — | 已解决 |
| LED-003 | 工程质量 / ESLint | [menu.ts:1](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/models/menu.ts:1)；[TaskWizard.vue:1](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/TaskWizard.vue:1)；[OrgSystemPanels.vue:1](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/OrgSystemPanels.vue:1) | Q3 全仓 lint 基线为 5,378 warnings。最初 7 个源文件 lint 为 0 errors / 0 warnings；后续批次新增的改动文件分别按批记录其既存 warning 基线。批次 3 的两个文件为 0 errors、683 warnings，与改动前一致；全仓不做清理。 | P2 体验样式/工程质量 | — | 已解决 |
| LED-004a | 工程质量 / 本轮可处理 typecheck 项 | [menu.ts:1](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/models/menu.ts:1)；[TaskWizard.vue:157](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/TaskWizard.vue:157)；[OrgSystemPanels.vue:72](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/OrgSystemPanels.vue:72)；[index.vue:112](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/center-maintenance/pages/index.vue:112) | 对照基线没有发现净新增诊断（0 条）。原 143 条中，A 3 条运行时影响和 B 6 条改动文件诊断本轮已清零：菜单 SVG / `ImportMeta.env` 与缺失引用声明、BoeDialog vendor JS 声明、中心维护年份回调类型；TaskWizard 复选数组传 Ref 类型、OrgSystemPanels 将字符串事件值当 Event 的诊断也已处理。 | P2 体验样式/工程质量 | — | 已解决 |
| LED-004b | 工程质量 / 存量类型债 | [ProjectBoardDialog.vue:45](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/project-management/components/ProjectBoardDialog.vue:45)；[user.ts:93](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/models/user.ts:93) | 批次 1 已清零；批次 2 将 `/authAPI/auth/account/profile` 的解包后 payload 按现有读取字段加类型并传入 request 泛型，用户模型实际 5 条诊断清零；批次 3 用 `Array.from(...)` 处理 ValueManagement 的 NodeList 迭代，并将 goals.ts 选项类型改为可变 string 数组，8 条诊断清零。全量 typecheck 当前余 108 条，相对批次 3 前 116 条减少 8 条、无新增。当前诊断聚集文件：ProjectBoardDialog.vue 98；playground 组件与布局 9；其他批次尚未处理。 | P2 体验样式/工程质量 | 剩余 108 条作为类型债另排期；批次计划与进度见 [led-004b-cleanup-plan.md](</Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/docs/quality/led-004b-cleanup-plan.md>)。 | 挂起 |
| LED-005 | 业务价值 / TaskWizard 项目选择 | [TaskWizard.vue:157](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/TaskWizard.vue:157) | 两个复选框传入模板解包后的 `number[]`，原 helper 却按 Ref 读取/写入 `.value`，点击可能崩溃。改成直接操作数组并通过 `splice` 更新；构建通过。 | P1 功能不可用 | — | 已解决 |
| LED-006 | 业务价值 / 组织系统名称编辑 | [OrgSystemPanels.vue:72](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/OrgSystemPanels.vue:72) | `SpecSelect` 发出 string，原处理器把第二参当 DOM Event 并读取 `target.value`。改为接收 string/number 并规范化为 string；构建通过。 | P1 功能不可用 | — | 已解决 |
| LED-007 | 项目管理 / 项目清单 | [project-list.vue:337](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/project-management/pages/project-list.vue:337) | 按用户确认的现有设计范围（13 张截图 + 仓库原型）核对，项目清单不需要删除功能；操作列保留“详情”，不补删除入口。后续若设计确认需要删除，另开需求。 | P1 功能不可用 | — | 已关闭——设计确认无此功能 |
| LED-008 | 项目管理 / 项目清单 | [technical-management.ts:278](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/technical-management/data/technical-management.ts:278)；[project-list.vue:126](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/project-management/pages/project-list.vue:126) | 根因：`managementState.projects` 只从 seed 初始化；`addProject` 和详情保存改的是内存响应式对象，列表没有持久化。现已用 playground localStorage mock（`rd.technical-management.projects.v1`）读写项目数组。隔离 localhost 复测：新增后刷新仍在；编辑名称后刷新保留编辑值；11 条记录刷新后仍在，第二页正常显示第 11 条。删除功能按 LED-007 设计确认不适用。 | P1 功能不可用 | — | 已解决 |

## 检查结果

### 命令

| 检查 | 命令 | 结果 |
|---|---|---|
| Build | `pnpm build` | 通过；18/18 workspace build tasks 成功。 |
| Typecheck | `pnpm --filter playground typecheck` | 全量仍未通过；108 条 LED-004b 存量诊断。批次 3 前后 116 → 108，恰好清除 ValueManagement.vue 与 performance-planning 的 8 条目标诊断；对照诊断签名 removed 8 / added 0。 |
| Changed-file lint | `pnpm exec eslint apps/playground/src/modules/business-value/components/ValueManagement.vue apps/playground/src/modules/performance-planning/data/goals.ts` | 0 errors、683 warnings；改动前相同文件基线也是 683 warnings（ValueManagement.vue 680、goals.ts 3），本批未新增 warning。按已确认的范围约束保留这些既存 warning，未做全文件格式清理。 |
| Full-repository lint baseline | `pnpm exec eslint .`（只读） | 0 errors、5,378 warnings；未清理全仓。 |

### LED-004 基线对照与分档

- 版本：`vue-tsc 3.3.0`。工作树 `4392c04^` 和 `8cff488` 均为 143 条；本工作树修复前为 143 条。三份诊断签名一致，新增类型诊断为 0。
- A / 运行时影响：3 条诊断、2 个根因。TaskWizard 复选数组与 Ref 不匹配 2 条；OrgSystemPanels 字符串值与 Event 不匹配 1 条。两处均已修复。
- B / 当前改动文件类型诊断：6 条。menu.ts 4 条（两个 `*.svg?raw`、缺失 `getModel` 引用、`ImportMeta.env`）；BoeDialog.vue 1 条（vendor JS 缺声明）；中心维护页面 1 条（年份回调允许 `undefined`）。已在 `apps/playground` 内处理，BoeDialog 实现和共享包未改。
- C / 类型噪音：修复前 134 条；批次 1 目标 9 条与另 4 条基线诊断已消除；批次 2 的 5 条用户模型诊断和批次 3 的 8 条业务页面诊断已消除，当前 108 条留作 LED-004b 类型债。当前诊断聚集文件为 ProjectBoardDialog.vue 98、playground 组件与布局 9、boardSnapshot.ts 1；与批次 3 前相比无新增。

分档样例（均为修复前的诊断）：

| 分档 | 数量 | 前五条样例 |
|---|---:|---|
| A / 影响运行 | 3 | `TaskWizard.vue:342` 和 `:364`：模板 checkbox 解包后传入 `number[]`，helper 参数却是 `Ref<number[]>`；`OrgSystemPanels.vue:144`：发出的 `string` 被当作 DOM `Event`。共 3 条、2 个根因，已关闭。 |
| B / 本轮改动文件 | 6 | `menu.ts:1` 两个 SVG raw module 缺声明；`menu.ts:404` 找不到 `getModel`；`menu.ts:437` `ImportMeta.env` 缺声明；`BoeDialog.vue:3` vendor JS 缺声明；`center-maintenance/pages/index.vue:276` 回调参数允许 `undefined`。已清零。 |
| C / 纯类型噪音 | 修复前 134；当前 108 | `ProjectBoardDialog.vue:45`：`{}[][]` 不能赋给 `string[][]`；`BoeListTable.vue:3`：vendor JS 缺声明；`boardSnapshot.ts` 快照类型不匹配。ValueManagement 与业绩目标规划的 8 条批次 3 诊断已清零；剩余诊断作为类型债挂起。 |

### 存量菜单、路由与组件对照

| 存量菜单/页面 | 路由 | 页面组件 | 运行时结果 |
|---|---|---|---|
| 门户 / 成果管理 | `/performance-planning` | `modules/performance-planning/pages/index.vue` | 页面可打开，console error/warn 0。 |
| 技术管理 / 技术列表 | `/technical-management/technical-list` | `modules/technical-management/pages/technical-list.vue` | 页面可打开，console error/warn 0。 |
| 业务价值 / 业务价值看板 | `/business-value/dashboard` | `modules/center-weekly-report/pages/business-value-dashboard.vue` → `BusinessValueView` | 已从侧边栏打开，标题和内容可见，console error/warn 0。 |
| 业务价值 / 业务价值管理 | `/business-value/management` | `modules/center-weekly-report/pages/business-value-management.vue` → `BusinessValueView` | 页面可打开，console error/warn 0。 |
| 业务价值 / 人员配置 | `/business-value/personnel` | `modules/center-weekly-report/pages/business-value-personnel.vue` → `BusinessValueView` | 页面可打开，console error/warn 0。 |
| 组织管理 / 组织周报 | `/center-weekly-report` | `modules/center-weekly-report/pages/index.vue` | 页面可打开，console error/warn 0。 |
| 组织管理 / 中心周报 | `/center-weekly-report-2` | `modules/center-weekly-report/pages/project-2.vue` | 页面可打开，console error/warn 0。 |
| 组织管理 / 中心维护 | `/center-maintenance` | `modules/center-maintenance/pages/index.vue` | 页面可打开，console error/warn 0。 |
| 项目管理 / 项目清单 | `/project-management/project-list` | `modules/project-management/pages/project-list.vue` | 页面可打开，console error/warn 0；搜索、筛选、详情弹窗、表单校验、分页已抽查。 |

以上存量页面均找到路由和组件，没有观察到空白页或 404。非菜单动态详情路由未作逐条访问。

### Q4 写入型 CRUD、分页与 Network

- 使用独立 `http://localhost:3000` 浏览器 origin 做测试；用户预览 `127.0.0.1:3000` 的数据未触碰。
- 中心维护：新建任务名称、编辑名称、删除并确认、保存后刷新；刷新后任务名称仍已删除。新增、编辑、删除、持久化刷新流程通过。
- 项目清单：新增后刷新仍在；在详情页编辑名称后刷新，清单仍显示编辑名。另造 6 条分页记录，刷新后 11 条记录保留，切换到第 2 页正常显示最后 1 条。删除功能经 LED-007 确认不在设计范围，因此不做删除操作。
- 受检查页面 console error/warn 为 0；资源资产清单记录 250 项。当前浏览器检查接口仅给资源清单，不暴露 HTTP response/status，因此未能独立确认每条 Network 请求的状态码。没有把“未见 console 网络报错”写成请求全部成功。

### Mock 与共享影响面

- 中心维护演示数据通过页面本地持久化状态保存；隔离 CRUD 验证确认刷新后保留结果。
- 项目清单现从 playground localStorage mock 加载并持久化项目数组；相关实现与存储键见 LED-008。
- 本轮修改仅在 `apps/playground`，其中两个新增声明文件用于本地类型检查。没有修改 `packages/plugin-tiny-ui`、`BoeDialog.vue` 实现或公共样式。
- 源码扫描未发现新增 TODO/FIXME、未实现按钮或空操作函数。菜单中未使用的权限过滤函数已移除。

## 已确认事项

- Q1：选择 A。业务价值看板加回“业务价值”二级菜单，映射原路由；已完成，LED-001 关闭。
- Q2：选择 A。增加 `vue-tsc --noEmit` 并作为验收命令；已完成。全项目存量诊断单独记 LED-004b。
- Q3：选择 A+C。本轮改动文件 lint warnings 清零；全仓 5,378 只记录基线。批次 3 两个改动文件存在 683 条同基线 warning（ValueManagement.vue 680、goals.ts 3），根据后续明确的批次范围答复保留并记录，未新增 warning。
- Q4：选择 A。使用独立干净数据抽查 CRUD、跨页和 Network；已完成可用工具范围内的 UI/console/资产检查，Network 状态码读取限制见上文。
- LED-007：用户确认现有设计范围内项目清单不需要删除功能；已关闭。后续若设计确认需要删除，另开需求。

## 第 2 轮修复结论

- 已关闭：LED-001、LED-002、LED-003、LED-004a、LED-005、LED-006、LED-007、LED-008。
- 待处理：LED-004b（当前 108 条存量类型债，挂起待排期；批次 1 的 9 条按计划清零，另有 4 条顺带消除；批次 2 的 5 条已清零，原计 8 条中的 3 条由批次 1 提前清除；批次 3 的 8 条已清零）。
- 本轮新增编号：LED-004a / LED-004b（拆分旧 LED-004）、LED-005、LED-006、LED-007、LED-008。
