# Center Weekly UI V2.0｜Design Token Audit

分析日期：2026-10-15

## 已读取的主题 Token

来源：`packages/plugin-theme/src/theme-vars.css`

### 品牌主色

- `--color-primary-hue-1`：`#e6f2ff`
- `--color-primary-hue-3`：`#8ac5ff`
- `--color-primary-hue-6`：`#0081ff`
- `--color-primary-hue-8`：`#005eba`
- `--color-primary-hue-10`：`#00366b`

### 中性色

- `--color-black-hue-0`：`#ffffff`
- `--color-black-hue-1`：`#f5f7fa`
- `--color-black-hue-3`：`#e1e4eb`
- `--color-black-hue-4`：`#d7dae0`
- `--color-black-hue-7`：`#606266`
- `--color-black-hue-8`：`#303133`

### 语义色

- 成功：`--color-success-hue-1` 至 `--color-success-hue-8`
- 警告：`--color-warning-hue-1` 至 `--color-warning-hue-9`
- 危险：`--color-danger-hue-1` 至 `--color-danger-hue-8`

### 文字、背景和分割线

- 文字：`--text-hue-1` 至 `--text-hue-6`
- 背景：`--bg-hue-1`、`--bg-card-hue-1` 至 `--bg-card-hue-3`
- 分割线：`--divider-hue-1` 至 `--divider-hue-3`

## 当前 Token 使用结论

- 可以复用现有 BOE 蓝色、成功、警告、危险和中性色，不建立平行的周报颜色体系。
- 卡片和表格应优先复用 `card-container`、`table-header-cell`、`table-body-cell` 及现有 Token。
- 字体、圆角、间距和阴影的正式数值尚未发现独立的周报 Pixso 规范；实现阶段继续以现有公共 CSS 和组件库为准。
- Pixso 连接在当前工具环境中未提供，无法声明已经读取 Pixso 画板。

## 视觉升级原则

Phase 1 先用现有 Token 完成结构 1:1 还原；Phase 2 再调整视觉层级：项目标题、KPI、进度、风险为高优先级，正文、说明和日期使用次级文字色，减少重复描边和强背景。
