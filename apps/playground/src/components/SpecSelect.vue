<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

/**
 * 规范下拉框。
 *
 * 为什么不用原生 <select>：展开后的选项列表是浏览器/操作系统绘制的，截图里那个
 * 蓝底勾选、圆角浮层的样式改不了（CSS 只能改闭合态的外观），和页面其余控件的
 * 设计语言对不上。这里用 button + 浮层自己画，闭合态复用模块里表单控件的统一规则
 * （height 32 / 1px 边 / 4px 圆角 / 聚焦 2px 光晕），展开态也按同一套 token 画。
 *
 * 用法三种，按需要选最省事的一种：
 *   <SpecSelect v-model="x" :values="['A','B']" />                      纯字符串选项
 *   <SpecSelect v-model="x" all-label="全部状态" :values="statusList" /> 带「全部」项（value 固定为「全部」）
 *   <SpecSelect v-model="x" :options="people.map(p => ({ label: personLabel(p), value: p }))" /> 标签与值不同
 */
export interface SpecOption {
  label: string
  value: string | number
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  modelValue?: string | number | null
  /** 完整选项：{label, value}，标签与取值可以不同 */
  options?: (string | number | SpecOption)[]
  /** 简写：只有取值的选项，标签等于取值 */
  values?: (string | number)[]
  /** 传了就自动在最前面加一项「全部」，value 固定为「全部」（筛选区的约定） */
  allLabel?: string
  placeholder?: string
  disabled?: boolean
  ariaLabel?: string
  /** default 32 / cell 30（表格单元格内）/ sm 28（密集工具条） */
  size?: 'default' | 'cell' | 'sm'
  /** 浮层最小宽度：放进多选输入框这类窄容器时，面板要比触发器宽才看得全选项 */
  panelMinWidth?: number
}>(), {
  modelValue: '',
  options: undefined,
  values: () => [],
  allLabel: '',
  placeholder: '请选择',
  disabled: false,
  ariaLabel: '',
  size: 'default',
  panelMinWidth: 120,
})

const emit = defineEmits<{
  'update:modelValue': [string | number]
  change: [string | number]
}>()

const root = ref<HTMLElement | null>(null)
const open = ref(false)
const activeIndex = ref(-1)
const panelStyle = ref<Record<string, string>>({})

const normalized = computed<SpecOption[]>(() => {
  const list: SpecOption[] = []
  if (props.allLabel) list.push({ label: props.allLabel, value: '全部' })
  for (const item of props.options ?? props.values) {
    if (typeof item === 'object' && item !== null) list.push(item as SpecOption)
    else list.push({ label: String(item), value: item as string | number })
  }
  return list
})

/** 取值可能是 ''（未选）/ undefined，统一按「没有匹配项」处理 */
const selected = computed(() => normalized.value.find(item => String(item.value) === String(props.modelValue ?? '')) || null)
const displayText = computed(() => {
  if (selected.value) return selected.value.label
  // 值不在选项里（例如后端返回的系统名不在候选列表）时原样显示，不要显示成「请选择」
  if (props.modelValue !== '' && props.modelValue !== null && props.modelValue !== undefined) return String(props.modelValue)
  return ''
})

/** 浮层挂在 body 上：表格 / 滚动容器都设了 overflow，留在原地会被裁掉 */
function updatePosition() {
  const el = root.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const gap = 4
  const maxPanel = 244
  const spaceBelow = window.innerHeight - rect.bottom - 8
  const spaceAbove = rect.top - 8
  const up = spaceBelow < Math.min(maxPanel, normalized.value.length * 32 + 12) && spaceAbove > spaceBelow
  const width = Math.max(rect.width, props.panelMinWidth)
  panelStyle.value = {
    left: `${Math.min(rect.left, window.innerWidth - width - 8)}px`,
    width: `${width}px`,
    ...(up
      ? { bottom: `${window.innerHeight - rect.top + gap}px` }
      : { top: `${rect.bottom + gap}px` }),
  }
}

function openPanel() {
  if (props.disabled) return
  updatePosition()
  open.value = true
  const index = normalized.value.findIndex(item => !item.disabled && String(item.value) === String(props.modelValue ?? ''))
  activeIndex.value = index
  nextTick(() => {
    const el = document.getElementById(panelId)
    const active = el?.querySelector<HTMLElement>('.is-active')
    active?.scrollIntoView({ block: 'nearest' })
  })
}

function closePanel() {
  open.value = false
  activeIndex.value = -1
}

function toggle() {
  if (open.value) closePanel()
  else openPanel()
}

function choose(option: SpecOption) {
  if (option.disabled) return
  emit('update:modelValue', option.value)
  emit('change', option.value)
  closePanel()
  root.value?.querySelector<HTMLElement>('.spec-select-trigger')?.focus()
}

function move(step: number) {
  if (!open.value) { openPanel(); return }
  const total = normalized.value.length
  if (!total) return
  let next = activeIndex.value
  for (let i = 0; i < total; i += 1) {
    next = (next + step + total) % total
    if (!normalized.value[next].disabled) break
  }
  activeIndex.value = next
  nextTick(() => {
    document.getElementById(panelId)?.querySelector<HTMLElement>('.is-active')?.scrollIntoView({ block: 'nearest' })
  })
}

function onKeydown(event: KeyboardEvent) {
  switch (event.key) {
    case 'ArrowDown': event.preventDefault(); move(1); break
    case 'ArrowUp': event.preventDefault(); move(-1); break
    case 'Enter':
    case ' ':
    case 'Spacebar':
      event.preventDefault()
      if (!open.value) openPanel()
      else if (activeIndex.value >= 0) choose(normalized.value[activeIndex.value])
      else closePanel()
      break
    case 'Escape': if (open.value) { event.preventDefault(); closePanel() } break
    case 'Tab': if (open.value) closePanel(); break
  }
}

function onDocPointerDown(event: MouseEvent) {
  const target = event.target as Node
  if (root.value?.contains(target)) return
  if ((target as HTMLElement)?.closest?.(`[data-spec-select-panel="${panelId}"]`)) return
  closePanel()
}

const panelId = `spec-select-${Math.random().toString(36).slice(2, 9)}`

function bind() {
  document.addEventListener('mousedown', onDocPointerDown, true)
  window.addEventListener('scroll', updatePosition, true)
  window.addEventListener('resize', updatePosition)
}
function unbind() {
  document.removeEventListener('mousedown', onDocPointerDown, true)
  window.removeEventListener('scroll', updatePosition, true)
  window.removeEventListener('resize', updatePosition)
}

watch(open, value => (value ? bind() : unbind()))
watch(() => props.disabled, value => { if (value) closePanel() })
onBeforeUnmount(unbind)
</script>

<template>
  <div ref="root" class="spec-select" :class="`is-${size}`">
    <button
      type="button"
      class="spec-select-trigger"
      role="combobox"
      :aria-label="ariaLabel || undefined"
      :aria-expanded="open"
      aria-haspopup="listbox"
      :disabled="disabled"
      @click="toggle"
      @keydown="onKeydown"
    >
      <span class="spec-select-text" :class="{ 'is-placeholder': !displayText }">{{ displayText || placeholder }}</span>
      <svg class="spec-select-caret" :class="{ 'is-open': open }" viewBox="0 0 16 16" aria-hidden="true">
        <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>

    <Teleport to="body">
      <div
        v-if="open"
        class="spec-select-panel"
        :style="panelStyle"
        :data-spec-select-panel="panelId"
        role="listbox"
        :aria-label="ariaLabel || undefined"
        @mousedown.prevent
      >
        <button
          v-for="(option, index) in normalized"
          :key="`${option.value}-${index}`"
          type="button"
          class="spec-select-option"
          :class="{ 'is-selected': String(option.value) === String(modelValue ?? ''), 'is-active': index === activeIndex, 'is-disabled': option.disabled }"
          role="option"
          :aria-selected="String(option.value) === String(modelValue ?? '')"
          :disabled="option.disabled"
          @click="choose(option)"
          @mouseenter="activeIndex = index"
        >{{ option.label }}</button>
        <p v-if="!normalized.length" class="spec-select-empty">无可选项</p>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
/*
 * 闭合态直接对齐 BusinessValueView.vue 里那套「表单控件外观唯一来源」：
 * 同样的边框、底色、圆角、字号、hover 与聚焦光晕，所以和旁边的输入框并排看不出差别。
 */
.spec-select {
  --spec-select-h: 32px;
  position: relative;
  display: inline-block;
  min-width: 0;
  vertical-align: middle;
}
/* 尺寸分档：外部可用 --spec-select-h 覆盖（例如人员配置弹窗的 34px 输入框） */
.spec-select.is-cell { --spec-select-h: 30px; }
.spec-select.is-sm { --spec-select-h: 28px; }
.spec-select-trigger {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: var(--spec-select-h, 32px);
  padding: 0 8px 0 10px;
  border: 1px solid var(--input-border-hue-1, #d7dae0);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--text-hue-1, #303133);
  font: inherit;
  font-size: 14px;
  line-height: normal;
  text-align: left;
  cursor: pointer;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.spec-select-trigger:hover:not(:disabled):not([aria-expanded='true']) { border-color: var(--color-primary-hue-4, #5caeff); }
.spec-select-trigger[aria-expanded='true'],
.spec-select-trigger:focus-visible {
  border-color: var(--color-primary-hue-6, #0081ff);
  outline: none;
  box-shadow: 0 0 0 2px var(--input-focus-shadow-color, var(--color-primary-hue-1, #e6f2ff));
}
.spec-select-trigger:disabled {
  border-color: var(--divider-hue-2, #e1e4eb);
  background: var(--input-bg-hue-2, #f5f7fa);
  color: var(--text-hue-3, #909399);
  cursor: not-allowed;
}
.spec-select-text { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.spec-select-text.is-placeholder { color: var(--text-hue-3, #909399); }
.spec-select-caret {
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--text-hue-2, #606266);
  transition: transform .15s ease;
}
.spec-select-caret.is-open { transform: rotate(180deg); }
/* 表格单元格 / 密集工具条里的字号跟同行文字走 */
.spec-select.is-cell .spec-select-trigger,
.spec-select.is-sm .spec-select-trigger { font-size: 12.5px; padding: 0 6px 0 8px; }

.spec-select-panel {
  position: fixed;
  /* 必须高于模块里所有浮层：弹窗 1000 / 填报提交 1100 / 人员配置 2000。
   * 低于它们时面板会被弹窗遮罩盖住，看起来像「点了没反应」。 */
  z-index: 2200;
  max-height: 244px;
  overflow-y: auto;
  padding: 4px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 4px;
  background: var(--bg-elevated, #fff);
  box-shadow: 0 6px 16px rgba(15, 23, 42, .12);
  box-sizing: border-box;
}
.spec-select-option {
  display: block;
  width: 100%;
  height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: 2px;
  background: transparent;
  color: var(--text-hue-1, #303133);
  font: inherit;
  font-size: 14px;
  line-height: 32px;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.spec-select-option.is-active { background: var(--bg-card-hue-1, #f5f7fa); }
.spec-select-option.is-selected {
  background: var(--color-primary-hue-1, #e6f2ff);
  color: var(--color-primary-hue-6, #0081ff);
  font-weight: 600;
}
.spec-select-option.is-disabled { color: var(--text-hue-3, #909399); cursor: not-allowed; }
.spec-select-empty { margin: 0; padding: 8px 10px; color: var(--text-hue-3, #909399); font-size: 13px; }
</style>
