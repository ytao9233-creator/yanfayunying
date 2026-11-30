import { reactive } from 'vue'

export interface IPasswordEncryptionConfig {
  publicKeyApi?: string
  staticPublicKey?: string
  cacheKey?: string
}

export interface IMenuConfig {
  showCustom?: boolean
}

export interface ILoginConfig {
  title?: string
  welcomeTitle?: string
  welcomeSubTitle?: string
  footerText?: string
  isTitlePrefix?: boolean
  titlePrefix?: string
  bgSrc?: string
  formBgSrc?: string
  logoSrc?: string
  defaultUsername?: string
  defaultPassword?: string
  usernamePlaceholder?: string
  passwordPlaceholder?: string
  verifyCodePlaceholder?: string
  isHiddenPassword?: boolean
  isShowPasswordIcon?: boolean
  isVerifyCode?: boolean
  verifyWait?: number
  isManualCountdown?: boolean
  usernameIcon?: string
  passwordIcon?: string
  verifyCodeIcon?: string
  isTabs?: boolean
  isClearTabs?: boolean
  tabs?: any[]
  showFormLogo?: boolean
  debounce?: number
  autocomplete?: boolean | string
  hasProtocol?: boolean
  protocolText?: string
  login?: (data: any) => void
  enablePasswordEncryption?: boolean
  passwordEncryption?: IPasswordEncryptionConfig
  providerId?: string
}

export interface IManualDownloadConfig {
  enabled?: boolean
  url?: string
}

export interface IUserCenterConfig {
  enabled?: boolean
}

export interface IPluginConfig {
  title?: string
  login: ILoginConfig
  maxTabs?: number
  manualDownload?: IManualDownloadConfig
  userCenter?: IUserCenterConfig
  menu?: IMenuConfig
}

const defaultPluginConfig: IPluginConfig = {
  title: '',
  login: {
    title: 'AI Agent平台',
    welcomeTitle: '欢迎进入',
    footerText: '',
    isTitlePrefix: true,
    titlePrefix: 'BOE',
    hasProtocol: false,
    protocolText: '我已阅读并同意 服务协议 隐私政策',
    isHiddenPassword: false,
    isShowPasswordIcon: true,
    isVerifyCode: false,
    verifyWait: 60,
    isManualCountdown: false,
    usernameIcon: 'icon-user',
    passwordIcon: 'icon-lock',
    verifyCodeIcon: 'icon-boe-anquan1',
    isTabs: false,
    isClearTabs: false,
    tabs: [],
    showFormLogo: true,
    debounce: 300,
    autocomplete: 'off',
    enablePasswordEncryption: false,
    passwordEncryption: {
      publicKeyApi: '/auth/login/key',
      cacheKey: 'CURRENT_PUBLIC_KEY',
    },
  },
  maxTabs: 10,
  manualDownload: {
    enabled: false,
  },
  userCenter: {
    enabled: true,
  },
  menu: {
    showCustom: false,
  },
}

const pluginConfigKey = '__BOE_TINY_UI_PLUGIN_CONFIG__'
const globalScope = globalThis as typeof globalThis & {
  [pluginConfigKey]?: IPluginConfig
}

if (!globalScope[pluginConfigKey]) {
  globalScope[pluginConfigKey] = reactive(defaultPluginConfig)
}

export const pluginConfig = globalScope[pluginConfigKey]!
