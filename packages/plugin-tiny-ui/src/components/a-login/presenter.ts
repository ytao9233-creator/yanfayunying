import { createForm } from '@formily/core'
import { reactive, ref, computed } from 'vue'
import { loginApi, LoginParams } from './api'
import { pluginConfig } from '../../config'
import { getLoginSchema } from './schema'
import { Modal } from '@opentiny/vue'
import { useStore } from '@boe/plugin-model'
import { getPublicKey, encryptPassword } from './crypto'

import { useRouter } from '@boe/plugin-router'

export function useLoginPresenter() {
  const router = useRouter()
  const userStore = useStore('user')
  const form = createForm({
    initialValues: {
      username: pluginConfig.login.defaultUsername,
      password: pluginConfig.login.defaultPassword,
    },
  })
  const loading = ref(false)
  const activeTab = ref('account')
  const isAgreed = ref(false) // Protocol agreement state

  const schema = computed(() => getLoginSchema(pluginConfig.login, activeTab.value))

  // Use config tabs if enabled, otherwise default
  const tabs =
    pluginConfig.login.isTabs && pluginConfig.login.tabs?.length
      ? pluginConfig.login.tabs
      : [{ name: 'account', label: '账号登录' }]

  let debounceTimer: any = null

  const handleSubmit = async () => {
    if (debounceTimer) clearTimeout(debounceTimer)

    debounceTimer = setTimeout(async () => {
      try {
        const values = (await form.submit()) as LoginParams
        loading.value = true

        const submitData: LoginParams & Record<string, any> = {
          ...values,
          loginType: activeTab.value,
          providerId: pluginConfig.login.providerId,
        }

        if (pluginConfig.login.enablePasswordEncryption && submitData.password) {
          const publicKey = await getPublicKey(pluginConfig.login)
          submitData.password = encryptPassword(submitData.password, publicKey)
        }

        const res = await loginApi(submitData).catch((err) => {
          Modal.message({ message: err.message, status: 'error' })
          throw err
        })

        // Sync to user store
        if (userStore) {
          userStore.setLoginInfo(res)
          await userStore.fetchUserInfo()
        }

        const menuStore = useStore('menu')
        if (menuStore) {
          await menuStore.loadMenu()
        }

        // Redirect to home page
        if (router) {
          router.push('/')
        } else {
          window.location.href = '/'
        }
      } catch (e) {
        console.error('Login failed', e)
      } finally {
        loading.value = false
      }
    }, pluginConfig.login.debounce || 300)
  }

  const handleTabChange = (name: string) => {
    activeTab.value = name
    if (pluginConfig.login.isClearTabs) {
      form.reset()
    }
  }

  return {
    form,
    loading,
    activeTab,
    tabs,
    handleSubmit,
    handleTabChange,
    config: pluginConfig.login,
    schema,
    isAgreed,
  }
}
