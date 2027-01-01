import { transformComponent } from '../__builtins__/shared/transform-component'
import { composeExport } from '../__builtins__/shared/utils'
import { connect, mapProps, mapReadPretty } from '@formily/vue'
import { APreviewText } from '../a-preview-text'
import { Input as TinyInput } from '@opentiny/vue'

export type InputProps = typeof TinyInput

const TransformTinyInput = transformComponent<InputProps>(TinyInput, {
  change: 'update:modelValue',
})

const InnerInput = connect(
  TransformTinyInput,
  mapProps({
    value: 'modelValue',
    readOnly: 'readonly',
  }),
  mapReadPretty(APreviewText.AInput)
)

const TextArea = connect(
  InnerInput,
  mapProps((props) => {
    return {
      ...props,
      type: 'textarea',
    }
  }),
  mapReadPretty(APreviewText.AInput)
)

export const AInput = composeExport(InnerInput, {
  TextArea,
})

export default AInput

import './style'
