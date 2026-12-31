# 存量模块质量问题总账

## 汇总

- 问题数：9
- P0 阻断：0
- P1 功能不可用：5
- P2 体验样式/工程质量：4
- 按模块统计：业务价值看板 1；业务价值组件 2；项目清单 2；工程质量 4
- 已关闭：9；待解决/挂起：0
- 当前 LED-004b 工作分支：`chore/led-004b-type-cleanup`；批次 5 完成后剩余 0 条，playground typecheck 退出码 0。
- 范围：仅修 `apps/playground`。未修改 `plugin-tiny-ui`、BoeDialog 实现或公共样式。
- typecheck 对照：`4392c04^` 与 `8cff488` 是同一提交；相同 `vue-tsc 3.3.0`、同步相同生成文件后，两处均为 143 条，当前修复前也是 143 条，规范化诊断签名相同，新增诊断数为 0。
- LED-004b 进度：批次 1–3 已清零；批次 4 清除 9 条（108 → 99，removed 9 / added 0）。本轮前暂见的 4 条 `.boe/entry.ts` 诊断来自过期的忽略 dist 生成器输出，不是新回归；按 `d276b09` 源模板重建并重新生成后清零。用户提供的 `b02d54a` 在本地和 GitHub 均找不到。批次 5 清除剩余 99 条（99 → 0，removed 99 / added 0）：根因是 `resources`、`samples` 两个 computed 联合类型被 TypeScript 子类型归并成较窄分支（`{id,name,train,infer,techs}` / fallback 样本形状），连带让 `pools` 的 key/group/hint 退化成 `{}`，在模板里级联出 75 条 TS2345 与 18 条 TS2339；在 `boardSnapshot.ts` 补 `BoardSample` / `BoardResource` / `BoardProfile` 类型并给两个 computed 显式泛型后，其余问题（`boardSnapshot.ts` 的 profiles 索引、`HealthStatus` 与旧值 `健康/风险` 的比较）一并消除。

## 问题条目

| 编号 | 模块/页面 | 文件:行 | 现象 + 证据 | 级别 | 建议修复 | 状态 |
|---|---|---|---|---|---|---|
| LED-001 | 业务价值 / 业务价值看板 | [menu.ts:222](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/models/menu.ts:222)；[business-value-dashboard.vue:10](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/center-weekly-report/pages/business-value-dashboard.vue:10) | 原有 `/business-value/dashboard` 有真实组件但侧边栏无入口。已在“业务价值”组增加“业务价值看板”，映射到既有路由；隔离浏览器中点击后看板标题和内容正常显示。 | P1 功能不可用 | — | 已解决 |
| LED-002 | 工程质量 / typecheck 命令 | [package.json:10](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/package.json:10) | playground 脚本为 `vue-tsc --noEmit -p tsconfig.json`。此前全量因 LED-004b 的存量诊断非零退出，批次 5 清零 99 条后全量 0 条、退出码 0；本机全局 pnpm 11.5.0 试图下载仓库要求的 10.19.0，但 BOE registry 不可达，因此以本地 vue-tsc 可执行文件运行同一命令，并与直接 vue-tsc 签名对照一致。 | P2 体验样式/工程质量 | — | 已解决 |
| LED-003 | 工程质量 / ESLint | [menu.ts:1](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/models/menu.ts:1)；[TaskWizard.vue:1](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/TaskWizard.vue:1)；[OrgSystemPanels.vue:1](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/OrgSystemPanels.vue:1) | Q3 全仓 lint 基线为 5,378 warnings。最初 7 个源文件 lint 为 0 errors / 0 warnings；后续批次新增的改动文件分别按批记录其既存 warning 基线。批次 3 的两个文件为 0 errors、683 warnings，与改动前一致；全仓不做清理。 | P2 体验样式/工程质量 | — | 已解决 |
| LED-004a | 工程质量 / 本轮可处理 typecheck 项 | [menu.ts:1](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/models/menu.ts:1)；[TaskWizard.vue:157](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/TaskWizard.vue:157)；[OrgSystemPanels.vue:72](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/OrgSystemPanels.vue:72)；[index.vue:112](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/center-maintenance/pages/index.vue:112) | 对照基线没有发现净新增诊断（0 条）。原 143 条中，A 3 条运行时影响和 B 6 条改动文件诊断本轮已清零：菜单 SVG / `ImportMeta.env` 与缺失引用声明、BoeDialog vendor JS 声明、中心维护年份回调类型；TaskWizard 复选数组传 Ref 类型、OrgSystemPanels 将字符串事件值当 Event 的诊断也已处理。 | P2 体验样式/工程质量 | — | 已解决 |
| LED-004b | 工程质量 / 存量类型债 | [ProjectBoardDialog.vue:45](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/project-management/components/ProjectBoardDialog.vue:45)；[boardSnapshot.ts:1](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/project-management/components/boardSnapshot.ts:1) | 批次 1–3 清零后 typecheck 为 108 条。批次 4 给 6 个 playground vendor JS 模块加本地精确声明，修正 `SpecSelect` 的 undefined 事件类型和 standalone 示例导入；9 条目标诊断清零，消费者 handler 类型同步接受 undefined，运行逻辑不变。预检查发现 `.boe/entry.ts` 的 4 条临时诊断由 12/26 旧 `preset-buildin/dist` 生成，源码模板的修复在 `d276b09`；重建生成器并重生成后这些诊断清零。批次 5 清除剩余 99 条（ProjectBoardDialog.vue 98、boardSnapshot.ts 1）：为 `samples` / `resources` 两个 computed 加显式泛型并导出 `BoardSample` / `BoardResource` / `BoardProfile`，修复联合类型被归并后 `pools` key/group/hint 退化为 `{}` 的级联诊断；`boardSnapshot.ts` 的 profiles 改为 `Record<string, BoardProfile>` 消除索引诊断；`selected.health` 为 `HealthStatus`（正常/预警/异常），移除与旧值 `健康`/`风险` 的死比较；模板中 `progress`/`amounts`/`main` 保持原判空逻辑，仅补类型断言。99 → 0、removed 99 / added 0，typecheck 退出码 0；build 通过；改动 2 文件 lint 0 errors、182 warnings 与改前基线一致；项目详情（快照项目 PRJ-2026-014 与非快照 PRJ-2026-011）打开看板预览 console error 0。 | P2 体验样式/工程质量 | — | 已解决 |
| LED-005 | 业务价值 / TaskWizard 项目选择 | [TaskWizard.vue:157](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/TaskWizard.vue:157) | 两个复选框传入模板解包后的 `number[]`，原 helper 却按 Ref 读取/写入 `.value`，点击可能崩溃。改成直接操作数组并通过 `splice` 更新；构建通过。 | P1 功能不可用 | — | 已解决 |
| LED-006 | 业务价值 / 组织系统名称编辑 | [OrgSystemPanels.vue:72](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/business-value/components/OrgSystemPanels.vue:72) | `SpecSelect` 发出 string，原处理器把第二参当 DOM Event 并读取 `target.value`。改为接收 string/number 并规范化为 string；构建通过。 | P1 功能不可用 | — | 已解决 |
| LED-007 | 项目管理 / 项目清单 | [project-list.vue:337](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/project-management/pages/project-list.vue:337) | 按用户确认的现有设计范围（13 张截图 + 仓库原型）核对，项目清单不需要删除功能；操作列保留“详情”，不补删除入口。后续若设计确认需要删除，另开需求。 | P1 功能不可用 | — | 已关闭——设计确认无此功能 |
| LED-008 | 项目管理 / 项目清单 | [technical-management.ts:278](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/technical-management/data/technical-management.ts:278)；[project-list.vue:126](/Users/quyuanli/Documents/ChatGPT/研发运营一体化-PC/yanfayunying/apps/playground/src/modules/project-management/pages/project-list.vue:126) | 根因：`managementState.projects` 只从 seed 初始化；`addProject` 和详情保存改的是内存响应式对象，列表没有持久化。现已用 playground localStorage mock（`rd.technical-management.projects.v1`）读写项目数组。隔离 localhost 复测：新增后刷新仍在；编辑名称后刷新保留编辑值；11 条记录刷新后仍在，第二页正常显示第 11 条。删除功能按 LED-007 设计确认不适用。 | P1 功能不可用 | — | 已解决 |

## 检查结果

### 命令

| 检查 | 命令 | 结果 |
|---|---|---|
| Build | playground `boe build`；standalone `npm run build` | 均通过；playground 4135 modules，standalone library build + vue-tsc 通过。 |
| Typecheck | playground package script `vue-tsc --noEmit -p tsconfig.json`（经 npm 脚本入口）；直接 vue-tsc 对照 | 108 → 99（批次 4，removed 9 / added 0）→ 0（批次 5，removed 99 / added 0）；全量 0 条，退出码 0。两种执行口径的基线诊断签名一致。 |
| Changed-file lint | ESLint 对本批文件（批次 4：10 个 TS/Vue 0/0；批次 5：ProjectBoardDialog.vue、boardSnapshot.ts） | 批次 5 为 0 errors、182 warnings，与改前同文件基线一致（182 → 182），无新增。 |
| Full-repository lint baseline | `pnpm exec eslint .`（只读） | 0 errors、5,378 warnings；未清理全仓。 |

### LED-004 基线对照与分档

- 版本：`vue-tsc 3.3.0`。工作树 `4392c04^` 和 `8cff488` 均为 143 条；本工作树修复前为 143 条。三份诊断签名一致，新增类型诊断为 0。
- A / 运行时影响：3 条诊断、2 个根因。TaskWizard 复选数组与 Ref 不匹配 2 条；OrgSystemPanels 字符串值与 Event 不匹配 1 条。两处均已修复。
- B / 当前改动文件类型诊断：6 条。menu.ts 4 条（两个 `*.svg?raw`、缺失 `getModel` 引用、`ImportMeta.env`）；BoeDialog.vue 1 条（vendor JS 缺声明）；中心维护页面 1 条（年份回调允许 `undefined`）。已在 `apps/playground` 内处理，BoeDialog 实现和共享包未改。
- C / 类型噪音：原始修复前 134 条；批次 1–3 已完成。批次 4 前 regenerate 后基线 108 条，清零组件与布局 9 条；批次 5 清零项目管理剩余 99 条（ProjectBoardDialog.vue 98、boardSnapshot.ts 1），added 0；当前 0 条。旧生成器导致的 4 条 `.boe/entry.ts` 诊断在重建 ignored dist 并再生成后清零，不归为新编号。

分档样例（均为修复前的诊断）：

| 分档 | 数量 | 前五条样例 |
|---|---:|---|
| A / 影响运行 | 3 | `TaskWizard.vue:342` 和 `:364`：模板 checkbox 解包后传入 `number[]`，helper 参数却是 `Ref<number[]>`；`OrgSystemPanels.vue:144`：发出的 `string` 被当作 DOM `Event`。共 3 条、2 个根因，已关闭。 |
| B / 本轮改动文件 | 6 | `menu.ts:1` 两个 SVG raw module 缺声明；`menu.ts:404` 找不到 `getModel`；`menu.ts:437` `ImportMeta.env` 缺声明；`BoeDialog.vue:3` vendor JS 缺声明；`center-maintenance/pages/index.vue:276` 回调参数允许 `undefined`。已清零。 |
| C / 纯类型噪音 | 修复前 134；当前 0 | `ProjectBoardDialog.vue:45`：`{}[][]` 不能赋给 `string[][]`；`BoeListTable.vue:3`：vendor JS 缺声明；`boardSnapshot.ts` 快照类型不匹配。ValueManagement 与业绩目标规划的 8 条批次 3 诊断已清零；剩余诊断作为类型债挂起。 |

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

批次 5 抽查：项目详情页（PRJ-2026-014 快照项目、PRJ-2026-011 非快照项目）打开“看板预览”弹窗，12 张卡片渲染正常，console error 0，无失败请求。

批次 4 抽查：15 个使用这些组件的路由（项目清单/详情、技术列表/看板/项目视图/技术详情/周报、业务价值看板/管理/人员配置、业绩目标规划、中心看板/周报/中心周报 2/中心维护）console error 0；standalone 示例标题与鲸鱼组件渲染正常，console error、失败请求均为 0。

以上存量页面均找到路由和组件，没有观察到空白页或 404。非菜单动态详情路由未作逐条访问。

### Q4 写入型 CRUD、分页与 Network

- 使用独立 `http://localhost:3000` 浏览器 origin 做测试；用户预览 `127.0.0.1:3000` 的数据未触碰。
- 中心维护：新建任务名称、编辑名称、删除并确认、保存后刷新；刷新后任务名称仍已删除。新增、编辑、删除、持久化刷新流程通过。
- 项目清单：新增后刷新仍在；在详情页编辑名称后刷新，清单仍显示编辑名。另造 6 条分页记录，刷新后 11 条记录保留，切换到第 2 页正常显示最后 1 条。删除功能经 LED-007 确认不在设计范围，因此不做删除操作。
- 受检查页面 console error/warn 为 0；资源资产清单记录 250 项。当前浏览器检查接口仅给资源清单，不暴露 HTTP response/status，因此未能独立确认每条 Network 请求的状态码。没有把“未见 console 网络报错”写成请求全部成功。

### Mock 与共享影响面

- 中心维护演示数据通过页面本地持久化状态保存；隔离 CRUD 验证确认刷新后保留结果。
- 项目清单现从 playground localStorage mock 加载并持久化项目数组；相关实现与存储键见 LED-008。
- 本批源码修改仅在 `apps/playground`；6 个新增 `.d.ts` 为本地精确类型声明。`packages/preset-buildin` 源码没有变更，只重建 ignored dist 并重生成 ignored `.boe` 以应用已有 `d276b09` 模板修复。没有修改共享组件包或运行时 JS。
- 源码扫描未发现新增 TODO/FIXME、未实现按钮或空操作函数。菜单中未使用的权限过滤函数已移除。

## 已确认事项

- Q1：选择 A。业务价值看板加回“业务价值”二级菜单，映射原路由；已完成，LED-001 关闭。
- Q2：选择 A。增加 `vue-tsc --noEmit` 并作为验收命令；已完成。全项目存量诊断单独记 LED-004b。
- Q3：选择 A+C。本轮改动文件 lint warnings 清零；全仓 5,378 只记录基线。批次 3 两个改动文件存在 683 条同基线 warning（ValueManagement.vue 680、goals.ts 3），根据后续明确的批次范围答复保留并记录，未新增 warning。
- Q4：选择 A。使用独立干净数据抽查 CRUD、跨页和 Network；已完成可用工具范围内的 UI/console/资产检查，Network 状态码读取限制见上文。
- LED-007：用户确认现有设计范围内项目清单不需要删除功能；已关闭。后续若设计确认需要删除，另开需求。

## 第 2 轮修复结论

- 已关闭：LED-001、LED-002、LED-003、LED-004a、LED-004b、LED-005、LED-006、LED-007、LED-008。
- 已关闭（补充）：LED-004b 批次 5 完成，99 → 0，playground typecheck 全量通过退出码 0；当前没有挂起问题。
- 本轮新增编号：LED-004a / LED-004b（拆分旧 LED-004）、LED-005、LED-006、LED-007、LED-008。
