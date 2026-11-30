import { transformComponent } from '../__builtins__/shared/transform-component'
import { connect, mapProps, mapReadPretty } from '@formily/vue'
import { Numeric } from '@opentiny/vue'
import { APreviewText } from '../a-preview-text'

export type InputNumberProps = typeof Numeric

const TransformTinyInputNumber = transformComponent<InputNumberProps>(Numeric, {
  change: 'update:modelValue',
})

export const AInputNumber = connect(
  TransformTinyInputNumber,
  mapProps(
    {
      value: 'modelValue',
      readOnly: 'readonly',
    },
    (props) => {
      let controlsPosition = 'right'
      if (props.controlsPosition) {
        controlsPosition = props.controlsPosition
      }
      return {
        controlsPosition,
        modelValue: props.modelValue,
      }
    }
  ),
  mapReadPretty(APreviewText.AInput)
)

export default AInputNumber

import './style'
