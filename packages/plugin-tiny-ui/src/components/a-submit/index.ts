import { defineComponent, SetupContext } from 'vue'
import { h, useParentForm } from '@formily/vue'
import { IFormFeedback } from '@formily/core'
import { observer } from '@formily/reactive-vue'

import { Button } from '@opentiny/vue'

export type ISubmitProps = {
  onClick?: (e: MouseEvent) => any
  onSubmit?: (values: Record<string, unknown>) => any
  onSubmitSuccess?: (payload: Record<string, unknown>) => void
  onSubmitFailed?: (feedbacks: IFormFeedback[]) => void
} & Record<string, any>

export const ASubmit = observer(
  defineComponent({
    name: 'ASubmit',
    props: ['onClick', 'onSubmit', 'onSubmitSuccess', 'onSubmitFailed'],
    setup(props, { attrs, slots }: SetupContext) {
      const formRef = useParentForm()

      return () => {
        const {
          onClick = attrs?.onClick,
          onSubmit = attrs?.onSubmit,
          onSubmitSuccess = attrs?.onSubmitSuccess,
          onSubmitFailed = attrs?.onSubmitFailed,
        } = props

        const form = formRef?.value
        return h(
          Button,
          {
            nativeType: attrs?.submit ? 'button' : 'submit',
            type: 'primary',
            ...attrs,
            loading: attrs.loading !== undefined ? attrs.loading : form?.submitting,
            onClick: (e: any) => {
              if (onClick) {
                if (onClick(e) === false) return
              }
              if (onSubmit) {
                form
                  ?.submit(onSubmit as (e: Record<string, unknown>) => void)
                  .then(onSubmitSuccess as (payload: Record<string, unknown>) => void)
                  .catch(onSubmitFailed as (e: unknown) => void)
              }
            },
          },
          slots
        )
      }
    },
  })
)

export default ASubmit

import './style'
