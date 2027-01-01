# 中心维护的 BOE 样式来源

样式只作用于 `.cm-page` 和 `.cm-modal-content`，不覆盖全站组件。

编辑态最新视觉依据为用户提供的 `中心维护-目标任务总览-设计优化.png`：白色目标卡片、贴边浅蓝标题、浅灰表头、左侧三列底部通栏添加按钮及项目卡片下方的绑定按钮。编辑态在 `.cm-page.cm-editing` 内局部覆盖卡片颜色与边界；查看态等级标签及弹窗皮肤继续使用下列 BOE 契约。

对照本机 `library-component-202610` 中的真实入口：

| 页面元素               | BOE 依据                                                                                  | 使用方式                                                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 页头、目标卡片、空年度 | `docs/rules/PAGE-TEMPLATE-GENERATION.md`、`src/demo/components/page-templates-module.css` | 引用现有 `.boe-content-surface`，页面不覆盖背景、边框、圆角、投影                                                                         |
| 操作按钮               | `src/demo/button-module.css`                                                              | TinyButton 提供事件、禁用、加载 API；按 BOE HTML/CSS 契约应用局部皮肤：32px 常规、24px 紧凑、4px 圆角，包含 hover/active/focus/disabled   |
| 返回入口               | `src/demo/components/pageheader-module.css` 的 `.ph-back`                                 | TinyButton + 现有 `IconChevronLeft`，24px 点击区、16px 图标、透明背景及主题 hover                                                         |
| 中心头像               | `src/demo/components/avatar-module.css` 的 `.boe-avatar--large/--circle/--text`           | BOE HTML/CSS 契约：40px 纯品牌色圆形、14px 白色字母；当前 TinyVue 没有 Avatar 导出，因此不引用不存在的 Vue API                            |
| 等级及项目状态标签     | `components/ProjectStatus.vue` + 本文件中的 TinyTag 皮肤                                    | 项目状态使用颜色圆点与 `#303133` 文字组合：正常为绿点、有风险为黄点、延期为红点；等级仍使用 TinyTag                                  |
| 表格                   | `src/demo/components/table-module.css`                                                    | 保留任务/任务名称/年度目标的原生 rowspan 表格和拖动逻辑，应用 BOE 48px 标准行、14px 文本及主题边界/表头颜色；未宣称复用完整 Grid 交互组件 |
| 输入及选择器           | BOE 输入控件规范 + 已安装 TinyInput/TinySelect                                            | 保留组件 API，仅局部对齐32px高度、4px圆角及主题颜色                                                                                       |

通用控件沿用项目 `@boe/plugin-theme` 的语义变量，编辑态面板按最新设计附件使用指定的浅色背景、边框与操作色。
