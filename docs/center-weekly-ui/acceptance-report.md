# Center Weekly UI V2.0 Acceptance Report

Phase 0.5 screenshot prototype and second-stage visual upgrade are implemented from both supplied references.

- Default detail mode includes the complete long-page structure: project overview, business flow, progress, key indicators, all-indicator/location placeholders, technical landing, innovation, and notes.
- Fullscreen board mode includes the screenshot-aligned header, goal strip, 12 milestone cells, 3x2 overview panels, and note row; the application shell navigation is hidden.
- Screenshot-prototype fields are data-driven from `src/modules/center-weekly-report/data/report.ts`, with all reference-visible rows represented in the template.
- Second-stage styling reuses existing BOE theme tokens for typography hierarchy, semantic status colors, card hierarchy, table density, spacing, borders, and shadows.
- KPI detail dialog, fullscreen entry/close, IconPack return/fullscreen controls, and long-page indicator/location tables were regression checked.
- Latest approved effect reconstruction uses the supplied 724 × 2173 image as the M1 layout reference. The default page now has the two-line header, 90% centered content width, split target strip, connected 12-point timeline, 3×2 overview, and complete detail chapters.
- The detailed KPI section uses an ECharts 4/11 ring plus three KPI cards. Metric filters, innovation category filters, combined location/blocker disclosure, and KPI details are interactive.
- Full-page ratio: reference 724 × 2173; rendered default page 1414 × 4187 CSS px. Width-normalized height differs by about 1.3%; this is a proportional check, not a pixel overlay.
- Build: PASS.
- Visual comparison gate: BLOCKED because the selected browser rejected the local `file://` source image for same-view comparison and provides no viewport override or screenshot file export.
- Real API/data regression: BLOCKED because the rolled-back center weekly source is absent.
- Business/API integration is intentionally not included in this 1:1 prototype phase.
- Pixel-level visual acceptance: BLOCKED because the selected in-app browser rejected the local file URL needed for same-view comparison and does not expose a matching 724 × 2173 viewport or screenshot file export.

## 2026-11-11｜开发白屏排查记录

- 开发服务器检查：`127.0.0.1:3000` 正常监听，HTTP 返回 200；进程处于空闲状态。中心看板 Vue 模块可由 Vite 转换，未发现编译错误。
- 日志插件问题：开发环境原先会向内网 `/trackerApi/opOperateLog` 发送点击和路由日志；目标服务不可达时请求拒绝未处理。现改为开发模式默认不启用日志请求（仅 `track.isDev: true` 时启用），生产模式请求失败会被捕获并只告警一次。
- 首屏列宽计算：中心看板在组件 setup 阶段同步测量所有表格列宽。现改为首屏挂载后通过 `requestAnimationFrame` 计算，并给列宽二分搜索增加 32 次迭代上限，避免测量异常阻塞首屏渲染。
- 返回路径：中心看板返回按钮改为明确跳转到 `/center-weekly-report`，避免依赖不确定的浏览器历史栈。
- 验证：`pnpm --filter playground build` 通过；开发服务器页面和看板模块请求返回正常。
- 浏览器白屏回归：未能完成。当前 CUA/CDP 连接读取页面时超时，因此不能据此确认白屏根因已完全消除；仍需在可用浏览器中实际检查页面或读取控制台首条运行时错误。
