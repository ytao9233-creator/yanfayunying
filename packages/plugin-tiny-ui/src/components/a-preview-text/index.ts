import { defineComponent, computed, toRef, Ref, h } from 'vue'
import { createContext, useContext } from '../__builtins__/shared/create-context'
import { resolveComponent } from '../__builtins__/shared/resolve-component'
import { composeExport } from '../__builtins__/shared/utils'
import { Field } from '@formily/core'
import { observer } from '@formily/reactive-vue'
import { useField } from '@formily/vue'
import { isArr, isValid } from '@formily/shared'
import { stylePrefix } from '../__builtins__/configs'
import type { CascaderProps } from '../a-cascader'
import type { DatePickerProps } from '../a-date-picker'
import type { TimePickerProps } from '../a-time-picker'
import { ASpace } from '../a-space'
import { Tag } from '@opentiny/vue'

const prefixCls = `${stylePrefix}-preview-text`
const PlaceholderContext = createContext('N/A')

export const usePlaceholder = (value?: Ref<any>) => {
  const placeholderCtx = useContext(PlaceholderContext)
  const placeholder = computed(() => {
    return isValid(value?.value) && value?.value !== ''
      ? value?.value
      : resolveComponent(placeholderCtx.value) || 'N/A'
  })
  return placeholder
}

const AInput = defineComponent({
  name: 'FPreviewTextInput',
  props: ['value'],
  setup(props, { attrs, slots }) {
    const value = toRef(props, 'value')
    const placeholder = usePlaceholder(value)
    return () => {
      return h(
        ASpace,
        {
          class: [prefixCls],
          style: attrs.style,
        },
        {
          default: () =>
            [
              slots?.prepend?.(),
              slots?.prefix?.(),
              placeholder.value,
              slots?.suffix?.(),
              slots?.append?.(),
            ].filter((child) => !!child),
        }
      )
    }
  },
})

const ASelect = observer(
  defineComponent({
    name: 'FPreviewTextSelect',
    setup(_props, { attrs }) {
      const fieldRef = useField<Field>()
      const field = fieldRef.value
      const props = attrs as any
      const placeholder = usePlaceholder()
      const getSelected = () => {
        const value = props.value
        if (props.multiple) {
          return isArr(value) ? value.map((val) => ({ label: val, value: val })) : []
        } else {
          return isValid(value) ? [{ label: value, value }] : []
        }
      }

      const getLabels = () => {
        const selected = getSelected()
        const dataSource: any[] = field?.dataSource?.length
          ? field.dataSource
          : props?.options?.length
            ? props.options
            : []
        if (!selected.length) {
          return h(
            Tag,
            {},
            {
              default: () => placeholder.value,
            }
          )
        }
        return selected.map(({ value, label }, key) => {
          const text = dataSource?.find((item) => item.value == value)?.label || label
          return h(
            Tag,
            {
              key,
              type: 'info',
              effect: 'light',
            },
            {
              default: () => text || placeholder.value,
            }
          )
        })
      }

      return () => {
        return h(
          ASpace,
          {
            class: [prefixCls],
            style: attrs.style,
          },
          {
            default: () => getLabels(),
          }
        )
      }
    },
  })
)

const ACascader = observer(
  defineComponent<CascaderProps>({
    name: 'FPreviewTextCascader',
    setup(_props, { attrs }) {
      const fieldRef = useField<Field>()
      const field = fieldRef.value
      const props = attrs as unknown as CascaderProps
      const dataSource: any[] = field?.dataSource?.length
        ? field.dataSource
        : props?.options?.length
          ? props.options
          : []
      const placeholder = usePlaceholder()
      const valueKey = props.props?.value || 'value'
      const labelKey = props.props?.label || 'label'
      const getSelected = () => {
        return isArr(props.value) ? props.value : []
      }

      const findLabel: (value: any, dataSource: any) => any = (value, dataSource) => {
        for (let i = 0; i < dataSource?.length; i++) {
          const item = dataSource[i]
          if (item?.[valueKey] === value) {
            return item?.[labelKey]
          } else {
            const childLabel = findLabel(value, item?.children)
            if (childLabel) return childLabel
          }
        }
      }

      const getLabels = () => {
        const selected = getSelected()
        if (!selected?.length) {
          return h(
            Tag,
            {},
            {
              default: () => placeholder.value,
            }
          )
        }
        return selected.map((value, key) => {
          const text = findLabel(value, dataSource)
          return h(
            Tag,
            {
              key,
              type: 'info',
              effect: 'light',
            },
            {
              default: () => text || placeholder.value,
            }
          )
        })
      }

      return () => {
        return h(
          ASpace,
          {
            class: [prefixCls],
            style: attrs.style,
          },
          {
            default: () => getLabels(),
          }
        )
      }
    },
  })
)

const ADatePicker = defineComponent<DatePickerProps>({
  name: 'FPreviewTextDatePicker',
  setup(_props, { attrs }) {
    const props = attrs as unknown as DatePickerProps
    const placeholder = usePlaceholder()
    const getLabels = () => {
      if (isArr(props.value)) {
        const labels = (props.value as any[]).map(
          (value: string | Date) => value || placeholder.value
        )

        return labels.join('~')
      } else {
        return (props as any).value || placeholder.value
      }
    }

    return () => {
      return h(
        'div',
        {
          class: [prefixCls],
          style: attrs.style,
        },
        {
          default: () => getLabels(),
        }
      )
    }
  },
})

const ATimePicker = defineComponent<TimePickerProps>({
  name: 'FPreviewTextTimePicker',
  setup(_props, { attrs }) {
    const props = attrs as unknown as TimePickerProps
    // const format = props.pickerOptions?.format || 'HH:mm:ss'
    const placeholder = usePlaceholder()
    const getLabels = () => {
      if (isArr((props as any).value)) {
        const labels = ((props as any).value as any[]).map(
          (value: string | Date) => value || placeholder.value
        )

        return labels.join('~')
      } else {
        return (props as any).value || placeholder.value
      }
    }

    return () => {
      return h(
        'div',
        {
          class: [prefixCls],
          style: attrs.style,
        },
        {
          default: () => getLabels(),
        }
      )
    }
  },
})

const Text = defineComponent<any>({
  name: 'APreviewText',
  setup(_props, { attrs }) {
    const placeholder = usePlaceholder()

    return () => {
      return h(
        'div',
        {
          class: [prefixCls],
          style: attrs.style,
        },
        {
          default: () => placeholder.value,
        }
      )
    }
  },
})

export const APreviewText = composeExport(Text, {
  AInput,
  ASelect,
  ACascader,
  ADatePicker,
  ATimePicker,
  Placeholder: PlaceholderContext.Provider,
  usePlaceholder,
}) as any

export default APreviewText

import './style'
