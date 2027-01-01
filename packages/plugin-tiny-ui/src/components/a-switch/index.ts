import { transformComponent } from '../__builtins__/shared/transform-component'
import { connect, mapProps } from '@formily/vue'
import { Switch as TinySwitch } from '@opentiny/vue'

export type SwitchProps = typeof TinySwitch

const TransformTinySwitch = transformComponent<SwitchProps>(TinySwitch, {
  change: 'update:modelValue',
})

export const ASwitch = connect(
  TransformTinySwitch,
  mapProps({
    value: 'modelValue',
    readOnly: 'readonly',
  })
)

export default ASwitch

import './style'
