# 中心维护的 BOE 样式来源

样式只作用于 `.cm-page` 和 `.cm-modal-content`，不覆盖全站组件。

对照本机 `library-component-202610` 中的真实入口：

| 页面元素               | BOE 依据                                                                                  | 使用方式                                                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 页头、目标卡片、空年度 | `docs/rules/PAGE-TEMPLATE-GENERATION.md`、`src/demo/components/page-templates-module.css` | 引用现有 `.boe-content-surface`，页面不覆盖背景、边框、圆角、投影                                                                         |
| 操作按钮               | `src/demo/button-module.css`                                                              | TinyButton 提供事件、禁用、加载 API；按 BOE HTML/CSS 契约应用局部皮肤：32px 常规、24px 紧凑、4px 圆角，包含 hover/active/focus/disabled   |
| 返回入口               | `src/demo/components/pageheader-module.css` 的 `.ph-back`                                 | TinyButton + 现有 `IconChevronLeft`，24px 点击区、16px 图标、透明背景及主题 hover                                                         |
| 中心头像               | `src/demo/components/avatar-module.css` 的 `.boe-avatar--large/--circle/--text`           | BOE HTML/CSS 契约：40px 纯品牌色圆形、14px 白色字母；当前 TinyVue 没有 Avatar 导出，因此不引用不存在的 Vue API                            |
| 等级及项目状态标签     | `src/components/tag.css`                                                                  | TinyTag + BOE 20px 标签皮肤，12px 字号、2px 圆角；CTO 为品牌色、正常/预警/异常为语义色，其余为中性                                        |
| 表格                   | `src/demo/components/table-module.css`                                                    | 保留任务/任务名称/年度目标的原生 rowspan 表格和拖动逻辑，应用 BOE 48px 标准行、14px 文本及主题边界/表头颜色；未宣称复用完整 Grid 交互组件 |
| 输入及选择器           | BOE 输入控件规范 + 已安装 TinyInput/TinySelect                                            | 保留组件 API，仅局部对齐32px高度、4px圆角及主题颜色                                                                                       |

颜色从项目 `@boe/plugin-theme` 的现有语义变量取得。深浅主题由项目主题入口切换，业务页没有第二套硬编码调色板。
