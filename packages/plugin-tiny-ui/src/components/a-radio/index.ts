import { connect, mapProps, mapReadPretty } from '@formily/vue'
import { defineComponent, PropType, h } from 'vue'
import { transformComponent } from '../__builtins__/shared/transform-component'
import { resolveComponent } from '../__builtins__/shared/resolve-component'
import { composeExport } from '../__builtins__/shared/utils'
import type { SlotTypes } from '../__builtins__/shared/types'
import { APreviewText } from '../a-preview-text'

import {
  Radio as TinyRadio,
  RadioGroup as TinyRadioGroup,
  RadioButton as TinyRadioButton,
} from '@opentiny/vue'

export type TinyRadioProps = typeof TinyRadio
export type RadioGroupProps = typeof TinyRadioGroup & {
  value: any
  options?: (
    | (Omit<TinyRadioProps, 'value'> & {
        value: TinyRadioProps['label']
        label: SlotTypes
      })
    | string
  )[]
  optionType: 'defalt' | 'button'
}

const RadioGroupOption = defineComponent({
  name: 'FRadioGroup',
  props: {
    options: {
      type: Array as PropType<RadioGroupProps['options']>,
      default: () => [],
    },
    optionType: {
      type: String as PropType<RadioGroupProps['optionType']>,
      default: 'default',
    },
  },
  setup(customProps, { attrs, slots }) {
    return () => {
      const options = customProps.options || []
      const OptionType = customProps.optionType === 'button' ? TinyRadioButton : TinyRadio
      const children =
        options.length !== 0
          ? {
              default: () =>
                options.map((option) => {
                  if (typeof option === 'string') {
                    return h(
                      OptionType,
                      { label: option },
                      {
                        default: () => [resolveComponent(slots?.option ?? option, { option })],
                      }
                    )
                  } else {
                    return h(
                      OptionType,
                      {
                        ...option,
                        value: undefined,
                        label: option.value,
                      },
                      {
                        default: () => [
                          resolveComponent(slots?.option ?? option.label, {
                            option,
                          }),
                        ],
                      }
                    )
                  }
                }),
            }
          : slots
      return h(
        TinyRadioGroup,
        {
          ...attrs,
          'onUpdate:modelValue': attrs.onChange,
        },
        children
      )
    }
  },
})

const RadioGroup = connect(
  RadioGroupOption,
  mapProps({ dataSource: 'options', value: 'modelValue' }),
  mapReadPretty(APreviewText.ASelect)
)
export const ARadio = composeExport(TinyRadio, {
  Group: RadioGroup,
})

export default ARadio

import './style'
