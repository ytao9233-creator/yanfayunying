import { ILoginConfig } from '../../config'
import { h } from 'vue'
import userIcon from './iconuser.svg'
import passwordIcon from './password.svg'

const UserIcon = () =>
  h('img', {
    src: userIcon,
    class: 'input-icon',
  })

const PasswordIcon = () =>
  h('img', {
    src: passwordIcon,
    class: 'input-icon',
  })

export const getLoginSchema = (config: ILoginConfig, activeTab: string) => {
  const isMessageLogin = activeTab === 'message' || activeTab === 'phone'

  const properties: any = {
    username: {
      type: 'string',
      required: true,
      'x-decorator': 'AFormItem',
      'x-component': 'AInput',
      'x-component-props': {
        placeholder: isMessageLogin ? '请输入手机号' : config.usernamePlaceholder || '请输入用户名',
        autocomplete: config.autocomplete,
      },
      'x-content': {
        prefix: UserIcon,
      },
    },
  }

  // Password for account login
  if (!isMessageLogin) {
    properties.password = {
      type: 'string',
      required: true,
      'x-decorator': 'AFormItem',
      'x-component': 'APassword',
      'x-component-props': {
        placeholder: config.passwordPlaceholder || '请输入密码',
        checkStrength: true,
        showPassword: config.isShowPasswordIcon,
        autocomplete: config.autocomplete,
      },
      'x-content': {
        prefix: PasswordIcon,
      },
    }
  }

  // Verify Code for message login OR if explicitly enabled globally
  // If tab is 'message', we force verify code.
  if (isMessageLogin || config.isVerifyCode) {
    properties.verifyCode = {
      type: 'string',
      title: '验证码',
      required: true,
      'x-decorator': 'AFormItem',
      'x-component': 'AVerifyCode', // Use custom component
      'x-component-props': {
        placeholder: config.verifyCodePlaceholder || '请输入验证码',
      },
    }
  }

  return {
    type: 'object',
    properties,
  }
}
