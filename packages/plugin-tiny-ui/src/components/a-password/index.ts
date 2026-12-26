import { connect, mapProps } from '@formily/vue'
import { Input as TinyInput } from '@opentiny/vue'
import { AInput } from '../a-input'

export type PasswordProps = typeof TinyInput

export const APassword = connect(
  AInput,
  mapProps((props) => ({
    ...props,
    showPassword: true,
  }))
)

export default APassword

import './style'
