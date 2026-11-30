import { defineRuntimeConfig } from 'boe'
import { runtime } from '@boe/runtime'
import { requestClient, authRequestClient } from '@boe/plugin-request'
import { getModel } from '@boe/plugin-model'

const loginLogoSrc = new URL('../assets/logo.png', import.meta.url).href

// ────────────────────────────────────────────────────────────
// 登录失效处理（统一在 runtime config 文件里配置）
//
// 两条互补防线：
// 1) 401 响应拦截器（reactive 兜底）：运行中任意接口返回 401 即视为登录
//    失效，统一走 user.handleAuthFailure() —— 清 token + 提示 + 跳登录页。
//    这是 LDAP 不透明 token 唯一可靠的失效检测点。
// 2) 路由守卫（proactive 本地校验）：跳转前若 token 本地已过期（仅 JWT 可
//    判定）则提前拦截。不透明 token 解析不出 exp 时优雅放行，交给第 1 条。
// ────────────────────────────────────────────────────────────

const handleUnauthorized = {
  rejected: (error: any) => {
    const status = error?.response?.status
    const userStore: any = getModel('user')
    // 仅在“此前已登录（有 token）”时才按失效处理，避免登录接口本身
    // 返回 401（如账号密码错误）被误判为登录过期。
    if (status === 401 && userStore?.state?.token) {
      userStore.handleAuthFailure()
    }
    return Promise.reject(error)
  },
}

// 请求拦截器：所有请求自动携带 token（从 sessionStorage 读取，与 user model 一致）
const tokenRequestInterceptor = {
  fulfilled: (config: any) => {
    const token = sessionStorage.getItem('token')
    if (token) {
      config.headers = config.headers || {}
      config.headers['token'] = token
    }
    return config
  },
}

requestClient.addRequestInterceptor(tokenRequestInterceptor)
authRequestClient.addRequestInterceptor(tokenRequestInterceptor)

requestClient.addResponseInterceptor(handleUnauthorized)
authRequestClient.addResponseInterceptor(handleUnauthorized)

// main.ts 在 entry.ts 中先于 createApp 求值，runtime 是 @boe/runtime 的单例
// hooks 对象，故此处注册的 onRouterCreated 会与各插件钩子一起在路由创建时触发。
const isSkipLogin =
  (import.meta.env.DEV && import.meta.env.VITE_SKIP_LOGIN !== 'false') ||
  import.meta.env.VITE_DEMO_MODE === 'true'

runtime.hook('onRouterCreated', ({ router }) => {
  router.beforeEach((to) => {
    if (isSkipLogin && to.path === '/login') {
      return { path: '/' }
    }

    const requiresAuth = (to.meta as any)?.requiresAuth !== false
    if (!requiresAuth || to.path === '/login') return true

    const userStore: any = getModel('user')
    if (userStore?.state?.token && userStore.isTokenExpiredLocally?.()) {
      userStore.handleAuthFailure()
      return false
    }
    return true
  })
})

export default defineRuntimeConfig({
  title: '产供销协同智能体',
  login: {
    isTitlePrefix: false,
    title: '产供销协同智能体',
    welcomeTitle: '欢迎进入',
    logoSrc: loginLogoSrc,
    usernamePlaceholder: '请输入工号',
    providerId: '1463586834120704',
  },
  request: {
    timeout: 150000,
  },
  access: {
    roles: {
      admin: ['*'],
      user: ['10', '1001', '1002', '1003', '1004', '1005', '1006', '1007', '20'],
    },
  },
})
