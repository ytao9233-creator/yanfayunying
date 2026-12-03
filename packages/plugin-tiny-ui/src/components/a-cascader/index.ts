import { defineComponent, h } from 'vue'
import { useField } from '@formily/vue'
import { observer } from '@formily/reactive-vue'
import { isVoidField, Field } from '@formily/core'
import { Cascader as TinyCascader } from '@opentiny/vue'

import { APreviewText } from '../a-preview-text'

export type CascaderProps = typeof TinyCascader

export const ACascader = observer(
  defineComponent({
    name: 'ACascader',
    props: ['onChange'],
    setup(props, { attrs, slots }: { [key: string]: any }) {
      const fieldRef = useField()
      return () => {
        const field = fieldRef.value as Field
        const Comp =
          field && !isVoidField(field) && field.pattern === 'readPretty'
            ? APreviewText.ACascader
            : TinyCascader
        return h(
          Comp,
          {
            ...attrs,
            options: field?.dataSource,
            modelValue: field?.value,
            'onUpdate:modelValue': (...args: any[]) => {
              props.onChange(...args)
            },
          },
          slots
        )
      }
    },
  })
)

export default ACascader

import './style'
