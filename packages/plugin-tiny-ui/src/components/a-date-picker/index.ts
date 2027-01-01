import { transformComponent } from '../__builtins__/shared/transform-component'
import { connect, mapProps, mapReadPretty } from '@formily/vue'
import { DatePicker as TinyDatePicker } from '@opentiny/vue'

import { APreviewText } from '../a-preview-text'

export type DatePickerProps = typeof TinyDatePicker

const TransformTinyDatePicker = transformComponent<DatePickerProps>(TinyDatePicker, {
  change: 'update:modelValue',
})

const getDefaultFormat = (props: DatePickerProps, formatType = 'format') => {
  const type = props.type

  if (type === 'week' && formatType === 'format') {
    return '[Week] ww'
  } else if (type === 'month') {
    return 'YYYY-MM'
  } else if (type === 'year') {
    return 'YYYY'
  } else if (type === 'datetime' || type === 'datetimerange') {
    return 'YYYY-MM-DD HH:mm:ss'
  }

  return 'YYYY-MM-DD'
}

export const ADatePicker = connect(
  TransformTinyDatePicker,
  mapProps(
    {
      value: 'modelValue',
      readOnly: 'readonly',
    },
    (props: any) => {
      return {
        ...props,
        format: props.format || getDefaultFormat(props),
        valueFormat: props.valueFormat || getDefaultFormat(props, 'valueFormat'),
      }
    }
  ),
  mapReadPretty(APreviewText.ADatePicker)
)

export default ADatePicker

import './style'
