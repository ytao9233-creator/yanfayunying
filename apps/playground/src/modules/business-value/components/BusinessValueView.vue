<script setup lang="ts">
import { computed, ref } from 'vue'
import ValueDashboard from './ValueDashboard.vue'
import ValueManagement from './ValueManagement.vue'
import PersonnelConfig from './PersonnelConfig.vue'

export type ValueSection = 'dashboard' | 'management' | 'personnel'

const props = defineProps<{ section: ValueSection }>()

// 三个模块现在是侧边栏的二级菜单，各自一个路由，不再由页面内的页签切换。
const modules = {
  dashboard: ValueDashboard,
  management: ValueManagement,
  personnel: PersonnelConfig,
}
const detailOpen = ref(false)
const current = computed(() => modules[props.section] || ValueDashboard)
</script>

<template>
  <div class="value-page">
    <main class="value-content" :class="{ 'card-container': !detailOpen }">
      <component :is="current" @detail-change="detailOpen = $event" />
    </main>
  </div>
</template>

<style scoped>
.value-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  box-sizing: border-box;
  /*
   * 页面底色按原型的 --bg(#F3F6FC) 走，深色下用 app 的深色底。
   * 之前透明时会露出 app-wrapper 的 #f5f6f7 灰底，一条灰带被上下两片白夹住，
   * 像页签栏和内容之间被切开；直接铺白又会让页签选项的下边距无处可依。
   * #F3F6FC 比灰底更接近页签栏的白，配合页签栏底部那条 1px 分隔线
   * （common.css 里 .navbar 的 border-bottom-color），
   * 页签栏 → 留白 → 卡片三层关系看得清，又不至于切一刀。
   */
  background: #f3f6fc;
}
[theme-mode='dark'] .value-page {
  background: #212938;
}
.value-content { flex: 1; min-height: 0; overflow: auto; }
@media (max-width: 700px) { .value-page { padding: 16px; } }
</style>

<style>
/* 详情态由详情页自己画卡框，返回按钮落在这层卡框之外。 */
.value-page .detail-card {
  padding: 20px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.85);
  background: linear-gradient(180deg, rgba(248, 251, 255, 0.65) 0%, rgba(248, 251, 255, 0.85) 100%);
  box-shadow: 0 4px 10px 0 rgba(0, 0, 0, 0.06);
}
[theme-mode='dark'] .value-page .detail-card {
  background: linear-gradient(180deg, rgba(33, 41, 56, 0.65) 0%, rgba(33, 41, 56, 0.85) 100%);
  border-color: var(--color-black-15);
}
/* 详情页返回：卡框外的次要操作，默认灰、悬浮变蓝。 */
.value-page .detail-back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  margin-bottom: 12px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text-hue-2, #606266);
  font: inherit;
  font-size: 14px;
  cursor: pointer;
  transition: color 0.15s ease;
}
.value-page .detail-back-link:hover { color: var(--color-primary-hue-6, #0081ff); }
.value-page .detail-back-link svg { width: 14px; height: 14px; fill: currentColor; }
/* 弹窗外壳：向导 / 分发 / 审核是子组件，父组件的 scoped 样式到不了它们的内部节点，
 * 这几条放在全局块里统一兜底，避免出现「弹窗透明、盖不住背景」的情况。 */
.value-page .modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.45);
}
.value-page .modal-backdrop > .modal {
  max-height: 90vh;
  background: var(--bg-elevated, #fff);
  color: var(--text-hue-1, #303133);
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.22);
  box-sizing: border-box;
}
/* 弹窗里的按钮：子组件拿不到父组件的 scoped .normal/.primary，这里补一份 */
.value-page .modal-backdrop .normal,
.value-page .modal-backdrop .primary {
  height: 32px;
  padding: 0 14px;
  border: 1px solid var(--input-border-hue-1, #d7dae0);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--text-hue-1, #303133);
  font-size: 14px;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}
.value-page .modal-backdrop .normal:hover:not(:disabled) { border-color: var(--color-primary-hue-4, #5caeff); color: var(--color-primary-hue-6, #0081ff); }
.value-page .modal-backdrop .primary {
  border-color: var(--color-primary-hue-6, #0081ff);
  background: var(--color-primary-hue-6, #0081ff);
  color: #fff;
}
.value-page .modal-backdrop .primary:hover:not(:disabled) { border-color: var(--color-primary-hue-7, #0072e0); background: var(--color-primary-hue-7, #0072e0); }
.value-page .modal-backdrop .normal:disabled,
.value-page .modal-backdrop .primary:disabled { opacity: 0.45; cursor: not-allowed; }

/* 统一业务价值页面及其弹窗的原生下拉图标留白。 */
.value-page select,
.personnel-overlay select,
.modal-backdrop select {
  appearance: none;
  padding-right: 32px !important;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath d='m4 6 4 4 4-4' fill='none' stroke='%23606266' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") !important;
  background-repeat: no-repeat !important;
  background-position: right 8px center !important;
  background-size: 16px 16px !important;
}
/* 暗色下 #606266 的箭头几乎看不见，换成浅色描边 */
[theme-mode='dark'] .value-page select,
[theme-mode='dark'] .personnel-overlay select,
[theme-mode='dark'] .modal-backdrop select {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath d='m4 6 4 4 4-4' fill='none' stroke='%23ffffff73' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") !important;
}
/* 弹窗面板底色：控件已经跟随主题，面板不跟随就会出现深色输入框落在白底上 */
.value-page { --bg-elevated: #fff; }
[theme-mode='dark'] .value-page { --bg-elevated: var(--color-black-hue-1, #212938); }
/*
 * 表单控件外观的唯一来源：输入框 / 下拉框 / 多行文本。
 * 取值全部走设计变量（--input-bg-hue-1 / --input-border-hue-1 / --input-focus-shadow-color），
 * 这样暗色模式自动跟随，不会再出现某个组件里写死 white 或 #e1e4eb 的浅边框。
 * 组件样式只允许改布局（宽度、flex、对齐、内部数字对齐），不要再写 border / height / background。
 */
/* 公共外观：三种控件共用一套描边 / 底色 / 字号 / 过渡 */
.value-page :is(input:where(:not([type='checkbox']):not([type='radio']):not([type='file'])), select, textarea),
.personnel-overlay :is(input:where(:not([type='checkbox']):not([type='radio'])), select, textarea),
.modal-backdrop :is(input:where(:not([type='checkbox']):not([type='radio'])), select, textarea) {
  box-sizing: border-box;
  margin: 0;
  border: 1px solid var(--input-border-hue-1, #d7dae0);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--text-hue-1, #303133);
  font: inherit;
  font-size: 14px;
  line-height: normal;
  transition: border-color .15s ease, box-shadow .15s ease;
}
/* 单行控件统一 32px 高 */
.value-page :is(input:where(:not([type='checkbox']):not([type='radio']):not([type='file'])), select),
.personnel-overlay :is(input:where(:not([type='checkbox']):not([type='radio'])), select),
.modal-backdrop :is(input:where(:not([type='checkbox']):not([type='radio'])), select) {
  height: 32px;
  padding: 0 10px;
}
/* 多行文本保留自身高度，只统一内留白与行高 */
.value-page textarea,
.personnel-overlay textarea,
.modal-backdrop textarea {
  min-height: 80px;
  padding: 8px 10px;
  line-height: 1.6;
  resize: vertical;
}
.value-page :is(input, select, textarea)::placeholder,
.personnel-overlay :is(input, select, textarea)::placeholder,
.modal-backdrop :is(input, select, textarea)::placeholder { color: var(--text-hue-3, #909399); }
.value-page :is(input, select, textarea):hover:not(:disabled):not(:focus),
.personnel-overlay :is(input, select, textarea):hover:not(:disabled):not(:focus),
.modal-backdrop :is(input, select, textarea):hover:not(:disabled):not(:focus) { border-color: var(--color-primary-hue-4, #5caeff); }
.value-page :is(input, select, textarea):focus,
.personnel-overlay :is(input, select, textarea):focus,
.modal-backdrop :is(input, select, textarea):focus {
  border-color: var(--input-border-hue-2, var(--color-primary-hue-6, #0081ff));
  outline: none;
  box-shadow: 0 0 0 2px var(--input-focus-shadow-color, var(--color-primary-hue-1, #e6f2ff));
}
.value-page :is(input, select, textarea):disabled,
.personnel-overlay :is(input, select, textarea):disabled,
.modal-backdrop :is(input, select, textarea):disabled {
  border-color: var(--divider-hue-2, #e1e4eb);
  background: var(--input-bg-hue-2, #f5f7fa);
  color: var(--text-hue-3, #909399);
  cursor: not-allowed;
}
/* 数字输入框隐藏浏览器自带上下箭头：尺寸不受字体影响，也不会在单元格里挤歪数字 */
.value-page input[type='number']::-webkit-inner-spin-button,
.value-page input[type='number']::-webkit-outer-spin-button { appearance: none; margin: 0; }
.value-page input[type='number'] { appearance: textfield; }
/*
 * 必填星号：前置 + 标红，全局唯一来源。
 * 用法：字段容器（label 或带字段名的包装层）加 class="is-required"，文案里不再手写星号。
 * 之前是各组件各写各的 `<em>*</em>`：星号跟在字段名后面，颜色靠各自的 scoped 样式，
 * 子组件里拿不到父组件的规则就退化成灰色，同一个弹窗里两种红色并存。
 * 收到这里以后，位置和颜色由这一条决定，新增必填字段只要加类名。
 */
.value-page .is-required > span::before,
.modal-backdrop .is-required > span::before,
.personnel-overlay .is-required > span::before {
  content: '*';
  margin-right: 4px;
  /* 13px 的字形星号偏小偏淡，加一档字重让它和标签文字同屏可辨，不影响行高 */
  font-weight: 600;
  color: var(--color-danger-hue-7, #bf2d1d);
}
/* 兼容 fieldset/legend 这类没有 span 包裹的场景 */
.value-page .is-required > legend::before,
.modal-backdrop .is-required > legend::before { content: '*'; margin-right: 4px; font-weight: 600; color: var(--color-danger-hue-7, #bf2d1d); }

.value-page .dashboard-heading h2, .value-page .personnel-header h2 { display:flex; align-items:center; gap:8px; color:var(--text-hue-1,#303133); }
.value-page .dashboard-heading h2::before, .value-page .personnel-header h2::before { content:''; display:block; width:4px; height:18px; background:var(--color-primary-hue-6,#0081ff); }
.value-page .panel-heading h3, .value-page .value-management h3 { color:var(--text-hue-1,#303133); }
</style>
