import { reactive } from 'vue'
import { authRequestClient } from '@boe/plugin-request'
import { getRuntimeConfig } from '../runtime'

export default function menu() {
  const state = reactive({
    activePath: '/',
    menus: [] as any[],
    tabs: [] as any[],
    currentTabPath: '',
    isMenuCollapsed: true,
    maxTabs: 10,
  })

  const setMenus = (menus: any[]) => {
    state.menus = menus
  }

  const shouldUseBackendMenu = () => getRuntimeConfig()?.menu?.useBackendMenu !== false

  const loadMenu = async () => {
    if (!shouldUseBackendMenu()) {
      state.menus = []
      return
    }

    try {
      const res = await authRequestClient.request('/authAPI/auth/account/menu', {
        method: 'GET',
        params: {
          type: 'tree',
          app_id: (import.meta as any).env.VITE_APP_ID,
        },
      })
      if (res && res.children) {
        state.menus = res.children
      }
    } catch (e) {
      console.error('loadMenu failed', e)
    }
  }

  const setActivePath = (path: string) => {
    state.activePath = path
  }

  const toggleMenu = () => {
    state.isMenuCollapsed = !state.isMenuCollapsed
  }

  const addTab = (tab: any) => {
    if (!state.tabs.some((t: any) => t.path === tab.path)) {
      if (state.maxTabs > 0 && state.tabs.length >= state.maxTabs) {
        state.tabs.shift()
      }
      state.tabs.push(tab)
    }
    state.currentTabPath = tab.path
  }

  const closeTab = (path: string) => {
    const idx = state.tabs.findIndex((t: any) => t.path === path)
    if (idx > -1) {
      state.tabs.splice(idx, 1)
      if (state.currentTabPath === path) {
        const nextTab = state.tabs[idx] || state.tabs[idx - 1]
        state.currentTabPath = nextTab ? nextTab.path : '/'
      }
    }
  }

  const setMaxTabs = (max: number) => {
    state.maxTabs = max
    while (state.tabs.length > state.maxTabs) {
      state.tabs.shift()
    }
  }

  return {
    state,
    setMenus,
    loadMenu,
    setActivePath,
    toggleMenu,
    addTab,
    closeTab,
    setMaxTabs,
  }
}
