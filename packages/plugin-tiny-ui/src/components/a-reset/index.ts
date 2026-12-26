import { IFieldResetOptions } from '@formily/core'
import { h, useParentForm } from '@formily/vue'
import { observer } from '@formily/reactive-vue'
import { defineComponent } from 'vue'

import { Button } from '@opentiny/vue'

export type ResetProps = IFieldResetOptions & Record<string, any>

export const AReset = observer(
  defineComponent({
    name: 'AReset',
    props: {
      forceClear: {
        type: Boolean,
        default: false,
      },
      validate: {
        type: Boolean,
        default: false,
      },
    },
    setup(props, { attrs, slots }) {
      const formRef = useParentForm()
      return () => {
        const form = formRef?.value
        return h(
          Button,
          {
            ...attrs,
            onClick: (e: MouseEvent) => {
              if (attrs?.onClick) {
                if ((attrs.onClick as (e: MouseEvent) => boolean | void)(e) === false) return
              }
              form
                ?.reset('*', {
                  forceClear: props.forceClear,
                  validate: props.validate,
                })
                .then(attrs.onResetValidateSuccess as (e: unknown) => void)
                .catch(attrs.onResetValidateFailed as (e: unknown) => void)
            },
          },
          slots
        )
      }
    },
  })
)

export default AReset

import './style'
