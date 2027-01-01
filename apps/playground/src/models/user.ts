import { reactive } from 'vue'
import { authRequestClient } from '@boe/plugin-request'
import { Modal } from '@opentiny/vue'
import { getModel } from '@boe/plugin-model'

const isSkipLogin =
  (import.meta.env.DEV && import.meta.env.VITE_SKIP_LOGIN !== 'false') ||
  import.meta.env.VITE_DEMO_MODE === 'true'

const DEV_USER = {
  username: 'dev',
  name: '开发用户',
  email: 'dev@local',
  roles: ['admin'],
}

interface UserProfileResponse {
  name?: string
  username?: string
  account?: string
  userName?: string
  roles?: string[]
}

export default function user() {
  const state = reactive({
    name: '' as string,
    roles: [] as string[],
    // 开发环境默认跳过登录；仅显式启用 VITE_DEMO_MODE 的演示构建也使用本地预览身份。
    token: sessionStorage.getItem('token') || (isSkipLogin ? 'dev-skip-login' : ''),
    userInfo: null as any,
  })

  // 多个并发请求同时返回 401 时，避免重复弹窗 / 重复跳转登录页
  let isHandlingAuthFailure = false

  /**
   * 根据用户角色设置菜单访问权限
   * 登录成功 / 获取用户信息后调用
   */
  const applyAccess = () => {
    const accessModel: any = getModel('access')
    if (!accessModel) return
    // 设置当前角色
    const roleId = state.roles?.[0] || 'user'
    accessModel.setRole(roleId)
    // admin 角色拥有所有权限
    if (roleId === 'admin') {
      accessModel.setAccess(['*'])
    } else {
      // 从 main.ts access.roles 配置中获取该角色的权限编码
      accessModel.setAccess([])
    }
  }

  const applyDevSkipLogin = () => {
    state.token = 'dev-skip-login'
    state.name = DEV_USER.name
    state.roles = [...DEV_USER.roles]
    state.userInfo = { ...DEV_USER }
    sessionStorage.setItem('token', state.token)
    applyAccess()
  }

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

    // 登录成功后重置标记，允许后续会话再次处理登录失效
    isHandlingAuthFailure = false

    // 设置访问权限
    applyAccess()
  }

  const fetchUserInfo = async () => {
    if (isSkipLogin) {
      applyDevSkipLogin()
      return
    }
    if (!state.token) return
    try {
      const data = await authRequestClient.request<UserProfileResponse>(
        '/authAPI/auth/account/profile',
        {
          method: 'GET',
          params: { token: state.token },
        }
      )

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

      // 获取用户信息后设置访问权限
      applyAccess()
    } catch (e) {
      console.error('fetchUserInfo failed', e)
      handleAuthFailure()
    }
  }

  const handleAuthFailure = () => {
    if (isSkipLogin) return
    // 去重：一次失效只提示并跳转一次
    if (isHandlingAuthFailure) return
    isHandlingAuthFailure = true

    Modal.message({
      message: '登录已过期，请重新登录',
      status: 'error',
    })
    logout()

    // Use window.location for navigation (useRouter cannot be called outside setup)
    window.location.hash = '/login'
  }

  // 本地（不调服务端）判断 token 是否已过期。
  // 仅当 token 是带 exp 的 JWT 时可判定；非 JWT（如 LDAP 不透明 token）
  // 或无 exp 一律返回 false（= 无法本地判定，不拦截），真正的失效仍依赖
  // 401 响应拦截器兜底。
  const isTokenExpiredLocally = (): boolean => {
    const token = state.token
    if (!token) return false
    const parts = token.split('.')
    if (parts.length !== 3) return false // 非标准 JWT
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
      const json = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join('')
      )
      const payload = JSON.parse(json)
      if (typeof payload.exp !== 'number') return false
      // JWT exp 为秒级时间戳
      return payload.exp * 1000 <= Date.now()
    } catch {
      return false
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

  if (isSkipLogin) {
    applyDevSkipLogin()
  } else if (isTokenExpiredLocally()) {
    // 冷启动 / 刷新：sessionStorage 里的 token 若本地已过期，直接清理，
    // 让 plugin-access 的路由守卫在首次导航时按“无 token”跳转登录页。
    logout()
  }

  return {
    state,
    setLoginInfo,
    fetchUserInfo,
    login,
    logout,
    handleAuthFailure,
    isTokenExpiredLocally,
  }
}
