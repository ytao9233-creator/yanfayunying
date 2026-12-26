import { reactive } from 'vue'
import { authRequestClient } from '@boe/plugin-request'
import { Modal } from '@opentiny/vue'
import { useRouter } from '@boe/plugin-router'

export default function user() {
  const state = reactive({
    name: '' as string,
    roles: [] as string[],
    token: sessionStorage.getItem('token') || '',
    userInfo: null as any,
  })

  const setLoginInfo = (data: any) => {
    state.token = data.token || data.data?.token
    const info = data.userInfo || data.user || data.data?.userInfo || data.data
    state.userInfo = info
    state.name =
      info?.name ||
      info?.username ||
      info?.account ||
      info?.userName ||
      (typeof info === 'string' ? info : '')
    state.roles = info?.roles || []

    // Persistence: ONLY token in sessionStorage
    if (state.token) {
      sessionStorage.setItem('token', state.token)
    }
  }

  const fetchUserInfo = async () => {
    if (!state.token) return
    try {
      const data = await authRequestClient.request('/authAPI/auth/account/profile', {
        method: 'GET',
        params: { token: state.token },
      })

      // If data is null or undefined, or return null explicitly, trigger logout/redirect
      if (!data) {
        handleAuthFailure()
        return
      }

      state.userInfo = data
      state.name =
        data.name ||
        data.username ||
        data.account ||
        data.userName ||
        (typeof data === 'string' ? data : '')
      state.roles = data.roles || []
    } catch (e) {
      console.error('fetchUserInfo failed', e)
      handleAuthFailure()
    }
  }

  const handleAuthFailure = () => {
    Modal.message({
      message: '登录已过期，请重新登录',
      status: 'error',
    })
    logout()

    // Use useRouter from the framework
    const router = useRouter()
    if (router) {
      router.push('/login')
    } else {
      window.location.hash = '/login'
    }
  }

  const login = (name: string) => {
    state.name = name
    if (name === 'admin') {
      state.roles = ['admin']
    } else {
      state.roles = ['user']
    }
  }

  const logout = () => {
    state.name = ''
    state.roles = []
    state.token = ''
    state.userInfo = null

    sessionStorage.removeItem('token')
  }

  return {
    state,
    setLoginInfo,
    fetchUserInfo,
    login,
    logout,
  }
}
