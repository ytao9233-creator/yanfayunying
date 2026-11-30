import { Component, VNode, defineComponent } from 'vue'
import type { SetupContext } from 'vue'
import { Form as FormType, IFormFeedback } from '@formily/core'
import { FormProvider as _FormProvider, useForm, h } from '@formily/vue'

import { APreviewText } from '../a-preview-text'
import { AFormLayout, FormLayoutProps } from '../a-form-layout'

const FormProvider = _FormProvider as unknown as Component

export interface FormProps extends FormLayoutProps {
  form?: FormType
  component?: Component
  previewTextPlaceholder: string | (() => VNode)
  onAutoSubmit?: (values: any) => any
  onAutoSubmitFailed?: (feedbacks: IFormFeedback[]) => void
}

export const AForm = defineComponent({
  name: 'AForm',
  props: ['form', 'component', 'previewTextPlaceholder', 'onAutoSubmit', 'onAutoSubmitFailed'],
  setup(props: FormProps, { attrs, slots }: SetupContext) {
    const top = useForm()

    return () => {
      const {
        form,
        component = 'form',
        onAutoSubmit = attrs.onAutoSubmit,
        onAutoSubmitFailed = attrs.autoSubmitFailed,
        previewTextPlaceholder = slots?.previewTextPlaceholder,
      } = props

      const renderContent = (form: FormType) => {
        return h(
          APreviewText.Placeholder,
          {
            value: previewTextPlaceholder,
          },
          {
            default: () => [
              h(
                AFormLayout,
                { attrs },
                {
                  default: () => [
                    h(
                      component,
                      {
                        onSubmit: (e: Event) => {
                          e?.stopPropagation?.()
                          e?.preventDefault?.()
                          form
                            .submit(onAutoSubmit as (e: any) => void)
                            .catch(onAutoSubmitFailed as (e: any) => void)
                        },
                      },
                      slots
                    ),
                  ],
                }
              ),
            ],
          }
        )
      }

      if (form) {
        return h(
          FormProvider,
          { form },
          {
            default: () => renderContent(form),
          }
        )
      }

      if (!top.value) throw new Error('must pass form instance by createForm')

      return renderContent(top.value)
    }
  },
})

export default AForm

import './style'
