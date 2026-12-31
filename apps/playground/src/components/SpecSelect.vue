<script setup lang="ts">
import { computed } from 'vue'
import BoeSelect from './BoeSelect.vue'

export interface SpecOption {
  label: string
  value: string | number
  disabled?: boolean
}

const props = withDefaults(
  defineProps<{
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
  }>(),
  {
    modelValue: '',
    options: undefined,
    values: () => [],
    allLabel: '',
    placeholder: '请选择',
    disabled: false,
    ariaLabel: '',
    size: 'default',
    panelMinWidth: 120,
  }
)

const emit = defineEmits<{
  'update:modelValue': [string | number | undefined]
  change: [string | number | undefined]
}>()

const normalized = computed<SpecOption[]>(() => {
  const list: SpecOption[] = []
  if (props.allLabel) list.push({ label: props.allLabel, value: '全部' })
  for (const item of props.options ?? props.values) {
    if (typeof item === 'object' && item !== null) list.push(item as SpecOption)
    else list.push({ label: String(item), value: item as string | number })
  }
  return list
})

function select(value: string | number | undefined) {
  emit('update:modelValue', value)
  emit('change', value)
}
</script>
<template>
  <BoeSelect
    class="spec-select"
    :class="'is-' + size"
    :model-value="modelValue ?? ''"
    :options="normalized"
    :aria-label="ariaLabel"
    :disabled="disabled"
    :placeholder="placeholder"
    :panel-min-width="panelMinWidth"
    @update:model-value="select"
  />
</template>
