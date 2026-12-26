import { defineComponent, PropType, h, Component } from 'vue'
import { connect, mapProps, mapReadPretty } from '@formily/vue'
import { transformComponent } from '../__builtins__/shared/transform-component'
import { resolveComponent } from '../__builtins__/shared/resolve-component'
import { composeExport } from '../__builtins__/shared/utils'
import type { SlotTypes } from '../__builtins__/shared/types'

import {
  Checkbox as TinyCheckbox,
  CheckboxGroup as TinyCheckboxGroup,
  CheckboxButton as TinyCheckboxButton,
} from '@opentiny/vue'
import { APreviewText } from '../a-preview-text'

type TinyCheckboxProps = Omit<typeof TinyCheckbox, 'value'> & {
  value: TinyCheckboxProps['label']
}

export interface CheckboxProps extends TinyCheckboxProps {
  option: Omit<typeof TinyCheckbox, 'value'> & {
    value: TinyCheckboxProps['label']
    label: SlotTypes
  }
}

const CheckboxOption = defineComponent({
  name: 'ACheckbox',
  inheritAttrs: false,
  props: {
    option: {
      type: Object,
      default: null,
    },
  },
  setup(curtomProps, { attrs, slots }) {
    return () => {
      const props = attrs as unknown as CheckboxProps
      const option = curtomProps?.option
      if (option) {
        const children = {
          default: () => [resolveComponent(slots.default ?? option.label, { option })],
        }
        const newProps = {} as Partial<TinyCheckboxProps>
        Object.assign(newProps, option)
        newProps.label = option.value
        delete newProps.value

        return h(
          attrs.optionType === 'button' ? TinyCheckboxButton : TinyCheckbox,
          {
            ...newProps,
          },
          children
        )
      }

      return h(
        TinyCheckbox,
        {
          ...props,
        },
        slots
      )
    }
  },
})

export type CheckboxGroupProps = typeof TinyCheckboxGroup & {
  value: any[]
  options?: Array<CheckboxProps | string>
  optionType: 'default' | 'button'
}

const TransformTinyCheckboxGroup = transformComponent(TinyCheckboxGroup, {
  change: 'update:modelValue',
})

const CheckboxGroupOption: Component = defineComponent({
  name: 'FCheckboxGroup',
  props: {
    options: {
      type: Array,
      default: () => [],
    },
    optionType: {
      type: String as PropType<CheckboxGroupProps['optionType']>,
      default: 'default',
    },
  },
  setup(customProps, { attrs, slots }) {
    return (): any => {
      const options = customProps.options || []
      const children =
        options.length !== 0
          ? {
              default: () =>
                options.map((option) => {
                  if (typeof option === 'string') {
                    return h(
                      ACheckbox,
                      {
                        option: {
                          label: option,
                          value: option,
                        },
                        optionType: customProps.optionType,
                      },
                      slots?.option ? { default: () => slots.option({ option }) } : {}
                    )
                  } else {
                    return h(
                      ACheckbox as any,
                      {
                        option,
                        optionType: customProps.optionType,
                      },
                      slots?.option ? { default: () => slots.option({ option }) } : {}
                    )
                  }
                }),
            }
          : slots
      return h(
        TransformTinyCheckboxGroup,
        {
          ...attrs,
        },
        children
      )
    }
  },
})

const CheckboxGroup = connect(
  CheckboxGroupOption,
  mapProps({ dataSource: 'options', value: 'modelValue' }),
  mapReadPretty(APreviewText.ASelect, {
    multiple: true,
  })
)

const InnerCheckbox = connect(
  CheckboxOption,
  mapProps({
    value: 'modelValue',
  })
)

export const ACheckbox = composeExport(InnerCheckbox, {
  Group: CheckboxGroup,
})

export default ACheckbox

import './style'
