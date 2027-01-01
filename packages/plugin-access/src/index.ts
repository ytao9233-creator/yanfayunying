import type { RuntimePlugin } from '@boe/runtime'
import { reactive, computed, unref } from 'vue'
import type { Router, RouteLocationNormalized } from 'vue-router'
import { useStore } from '@boe/plugin-model'

const state = reactive({
  roles: {} as Record<string, string[]>,
  currentRoleId: '',
  currentAccessIds: [] as string[],
})

// --- State Management ---
export const access = {
  state,
  setRole(roleId: string) {
    state.currentRoleId = roleId
  },
  setAccess(accessIds: string[]) {
    state.currentAccessIds = accessIds
  },
  getRole() {
    return state.currentRoleId
  },
  getAccess() {
    const result = [...state.currentAccessIds]
    const roleAccessIds = state.roles[state.currentRoleId]
    if (Array.isArray(roleAccessIds)) {
      result.push(...roleAccessIds)
    }
    return result
  },
  hasAccess(path: string) {
    return match(path, access.getAccess())
  },
}

// --- Matching Logic ---
function match(path: string | undefined | null, accessIds: string[]) {
  if (!path) return false
  if (!Array.isArray(accessIds) || accessIds.length === 0) return false

  const cleanPath = path.split('?')[0] || '/'

  for (const id of accessIds) {
    if (cleanPath === id) return true
    // Support wildcard matching: "admin/*" -> "admin/.+"
    const reg = new RegExp(`^${id.replace(/\*/g, '.+')}$`)
    if (reg.test(cleanPath)) return true
  }
  return false
}

// --- Composable ---
export const useAccess = (path: string) => {
  const hasPermission = computed(() => {
    return access.hasAccess(unref(path))
  })
  return hasPermission
}

// --- Runtime Plugin ---
export default () =>
  ({
    onAppCreated({ config }) {
      if (config?.access?.roles) {
        state.roles = config.access.roles
      }
    },
    onRouterCreated({ router }) {
      router.beforeEach(async (to: RouteLocationNormalized) => {
        const userStore = useStore('user')
        const token = userStore?.state?.token

        // 1. Check if login is required
        // Default to true if not explicitly set to false
        const requiresAuth = to.meta?.requiresAuth !== false

        if (requiresAuth && !token && to.path !== '/login') {
          return {
            path: '/login',
            query: { redirect: to.fullPath },
          }
        }

        return true
      })
    },
    exports: ['access', 'useAccess'],
  }) as RuntimePlugin
