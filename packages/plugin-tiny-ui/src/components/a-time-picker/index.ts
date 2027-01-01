import { transformComponent } from '../__builtins__/shared/transform-component'
import { connect, mapProps, mapReadPretty } from '@formily/vue'
import { APreviewText } from '../a-preview-text'
import { TimePicker as TinyTimePicker } from '@opentiny/vue'

export type TimePickerProps = typeof TinyTimePicker

const TransformTinyTimePicker = transformComponent<TimePickerProps>(TinyTimePicker, {
  change: 'update:modelValue',
})

export const ATimePicker = connect(
  TransformTinyTimePicker,
  mapProps({ readOnly: 'readonly', value: 'modelValue' }),
  mapReadPretty(APreviewText.ATimePicker)
)

export default ATimePicker

import './style'
