import { connect, mapProps } from '@formily/vue'
import { transformComponent } from '../__builtins__/shared/transform-component'
import { Transfer as TinyTransfer } from '@opentiny/vue'

export type TransferProps = typeof TinyTransfer

const TransformTinyTransfer = transformComponent<TransferProps>(TinyTransfer, {
  change: 'update:modelValue',
})

export const ATransfer = connect(
  TransformTinyTransfer,
  mapProps({ dataSource: 'data', value: 'modelValue' })
)

export default ATransfer

import './style'
