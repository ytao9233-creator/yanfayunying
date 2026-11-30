import { Field } from '@formily/core'
import { defineComponent, h } from 'vue'
import { connect, mapProps, useField, FragmentComponent } from '@formily/vue'
import {
  iconCloudUpload as UploadFilled,
  iconUpload as UploadIcon,
  iconPlus as Plus,
} from '@opentiny/vue-icon'
import { TinyUpload, TinyButton } from '@opentiny/vue'
// import type { UploadFile } from '@opentiny/vue'

export type UploadProps = typeof TinyUpload & {
  textContent?: string
  errorAdaptor?: (error?: ErrorEvent) => string
}

const UploadWrapper = defineComponent({
  name: 'AUpload',
  props: {
    textContent: {
      type: String,
      default: '',
    },
    errorAdaptor: {
      type: Function,
      default(error?: ErrorEvent) {
        return error?.message || ''
      },
    },
    fileList: {
      type: Array,
    },
  },
  emits: ['change'],
  setup(curProps, { slots, attrs, emit }) {
    const fieldRef = useField<Field>()

    return () => {
      // Safe access to field, useField might return undefined/null if outside Formily context
      const field = fieldRef?.value

      const setFeedBack = (error?: ErrorEvent) => {
        const message = curProps.errorAdaptor(error)
        if (field) {
          field.setFeedback({
            type: 'error',
            code: 'UploadError',
            messages: message ? [message] : [],
          })
        }
      }

      type Fn = (...args: unknown[]) => unknown
      const props = {
        ...attrs,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onChange(file: any, fileList: any[]) {
          ;(attrs.onChange as Fn)?.(file, fileList)
          setFeedBack()
          emit('change', fileList)
        },

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onRemove(file: any, fileList: any[]) {
          ;(attrs.onRemove as Fn)?.(file, fileList)
          setFeedBack()
          emit('change', fileList)
        },

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError(error: ErrorEvent, file: any, fileList: any[]) {
          ;(attrs.onError as Fn)?.(error, file, fileList)

          setTimeout(() => {
            setFeedBack(error)
          }, 0)
        },
      }
      const children = {
        ...slots,
      } as any
      if (!slots.default) {
        children.default = () => {
          const listType = attrs.listType
          const drag = attrs.drag

          if (drag) {
            return h(
              FragmentComponent,
              {},
              {
                default: () => [
                  h(
                    UploadFilled,
                    {
                      style: { fontSize: '60px', margin: '40px 0 16px' },
                      color: 'gray',
                    },
                    {}
                  ),
                  h(
                    'div',
                    { staticClass: 'tiny-upload__text' },
                    { default: () => [curProps.textContent] }
                  ),
                ],
              }
            )
          }

          if (listType === 'picture-card') {
            return h(
              Plus,
              {
                style: {
                  width: '28px',
                  height: '28px',
                  marginTop: '60px',
                  color: 'gray',
                },
              },
              {}
            )
          }

          return h(
            TinyButton,
            {},
            {
              default: () => [
                h(UploadIcon, { style: { width: '12px', height: '12px' } }),
                curProps.textContent,
              ],
            }
          )
        }
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return h(TinyUpload as any, { ...props, ...attrs }, children)
    }
  },
})

export const AUpload = connect(UploadWrapper, mapProps({ readOnly: 'readonly', value: 'fileList' }))

export default AUpload

import './style'
