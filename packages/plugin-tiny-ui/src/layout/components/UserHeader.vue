<template>
  <div class="user-header-container flex items-center h-full">
    <template v-if="pluginConfig.manualDownload?.enabled">
      <button class="manual-icon-btn" title="用户手册" @click="handleDownload">
        <img src="./boe-manual.png" alt="用户手册" />
      </button>
      <span class="manual-text text-sm cursor-pointer ml-2" @click="handleDownload">
        用户手册
      </span>
      <div class="divider h-4 w-px bg-gray-300"></div>
    </template>
    <tiny-dropdown trigger="click" @item-click="handleItemClick">
      <div class="flex items-center gap-2 pr-3 py-1 cursor-pointer">
        <div
          class="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-semibold shadow-sm"
        >
          {{ initials }}
        </div>
        <span class="manual-text text-sm hidden sm:inline">
          {{ userName }}
        </span>
      </div>
      <template #dropdown>
        <tiny-dropdown-menu class="user-dropdown-menu">
          <div class="user-info-section">
            <div class="user-name">{{ userName }}</div>
            <div class="user-email">{{ userEmail }}</div>
          </div>
          <div class="menu-divider"></div>
          <template v-if="showUserCenter">
            <tiny-dropdown-item :item-data="{ label: 'profile' }">
              <div class="menu-item-content">
                <span class="menu-item-icon">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                  </svg>
                </span>
                <span>个人中心</span>
              </div>
            </tiny-dropdown-item>
            <div class="theme-setting-item">
              <span class="menu-item-icon">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <circle cx="12" cy="12" r="5"></circle>
                  <path
                    d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
                  ></path>
                </svg>
              </span>
              <span>主题设置</span>
            </div>
            <div class="theme-options">
              <button
                class="theme-btn"
                :class="{ active: currentTheme === 'blue' }"
                @click.stop="setTheme('blue')"
              >
                <div class="theme-circle blue-circle"></div>
                <span>蓝色</span>
              </button>
              <!-- <button
                class="theme-btn"
                :class="{ active: currentTheme === 'light' }"
                @click.stop="setTheme('light')"
              >
                <div class="theme-circle light-circle"></div>
                <span>浅色</span>
              </button> -->
              <button
                class="theme-btn"
                :class="{ active: currentTheme === 'dark' }"
                @click.stop="setTheme('dark')"
              >
                <div class="theme-circle dark-circle"></div>
                <span>深色</span>
              </button>
            </div>
          </template>
          <div v-if="showUserCenter" class="menu-divider"></div>
          <tiny-dropdown-item :item-data="{ label: 'logout' }">
            <div class="menu-item-content logout-item">
              <span>退出</span>
            </div>
          </tiny-dropdown-item>
        </tiny-dropdown-menu>
      </template>
    </tiny-dropdown>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRouter } from '@boe/plugin-router'
import {
  Dropdown as TinyDropdown,
  DropdownMenu as TinyDropdownMenu,
  DropdownItem as TinyDropdownItem,
} from '@opentiny/vue'
import { IconExport } from '@opentiny/vue-icon'
import { useStore } from '@boe/plugin-model'
import { pluginConfig } from '../../config'
import './UserHeader.css'

const userStore = useStore('user')
const router = useRouter()

const isDark = ref(false)
const currentTheme = ref('blue')
const showUserCenter = computed(() => {
  return pluginConfig?.userCenter?.enabled !== false
})

const initTheme = () => {
  const savedTheme = localStorage.getItem('theme-mode')
  if (savedTheme) {
    isDark.value = savedTheme === 'dark'
    currentTheme.value = savedTheme
  } else {
    isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches
    currentTheme.value = isDark.value ? 'dark' : 'blue'
  }
  applyTheme()
}

const setTheme = (theme: 'blue' | 'light' | 'dark') => {
  currentTheme.value = theme
  isDark.value = theme === 'dark'
  applyTheme()
}

const applyTheme = () => {
  const mode = isDark.value ? 'dark' : 'light'
  document.documentElement.setAttribute('theme-mode', mode)
  localStorage.setItem('theme-mode', mode)
}

const toggleTheme = () => {
  isDark.value = !isDark.value
  applyTheme()
}

const handleDownload = () => {
  const url = pluginConfig.manualDownload?.url
  if (url) {
    const link = document.createElement('a')
    link.href = url
    link.download = url.split('/').pop() || 'manual.pdf'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
}

onMounted(() => {
  initTheme()
})

const userName = computed(() => userStore?.state?.userInfo?.name || 'Guest')
const userEmail = computed(() => userStore?.state?.userInfo?.email || '')
const initials = computed(() => {
  const name = userName.value || 'G'
  return name.charAt(0).toUpperCase()
})

const handleItemClick = (data: any) => {
  const label = data?.itemData?.label
  if (label === 'logout') {
    handleLogout()
  } else if (label === 'theme') {
    toggleTheme()
  } else if (label === 'manual') {
    handleDownload()
  } else if (label === 'profile') {
    // 个人中心逻辑
  }
}

const handleLogout = () => {
  if (userStore) {
    userStore.logout()
    router.push('/login')
  }
}
</script>
