<template>
  <nav
    class="boe-menu theme-blue menu-container h-full flex flex-col transition-all duration-300"
    :class="{ 'is-collapsed': isCollapsed, 'is-presentation-hidden': isPresentationHidden }"
    :aria-hidden="isPresentationHidden"
    aria-label="主导航"
    data-boe-component="menu"
  >
    <div class="menu-logo menu-header">
      <button type="button" class="logo" aria-label="返回首页" @click="onClickLogo">
        <span class="boe-logo-mark" role="img" aria-label="BOE"></span>
      </button>
    </div>

    <div class="menu-scroll menu-scroll-area">
      <slot name="custom-header" :collapsed="isCollapsed"></slot>
      <template v-if="customMenuList.length && pluginConfig?.menu?.showCustom">
        <RenderMenu :menu-data="customMenuList" class="custom-menu">
          <template v-if="$slots.node" #node="slotProps">
            <slot name="node" v-bind="slotProps"></slot>
          </template>
        </RenderMenu>
      </template>
      <RenderMenu :menu-data="menuData">
        <template v-if="$slots.node" #node="slotProps">
          <slot name="node" v-bind="slotProps"></slot>
        </template>
      </RenderMenu>
    </div>

    <div class="menu-collapse menu-footer">
      <slot name="footer" :collapsed="isCollapsed"></slot>

      <button
        type="button"
        class="toggle-button flex items-center justify-center cursor-pointer opacity-80 hover:opacity-100 transition-opacity"
        :aria-label="isCollapsed ? '展开导航' : '收起导航'"
        :title="isCollapsed ? '展开导航' : '收起导航'"
        :aria-expanded="String(!isCollapsed)"
        @click="toggleMenu"
      >
        <span class="side-nav-collapse-icon" aria-hidden="true"></span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from '@boe/plugin-router'
import { useStore } from '@boe/plugin-model'
import RenderMenu from './RenderMenu.vue'

import { pluginConfig } from '../../config'


const router = useRouter()
const store = useStore('menu')

const isCollapsed = computed(() => store.state.isMenuCollapsed)
const isPresentationHidden = ref(false)
const onPresentationModeChange = (event: Event) => {
  isPresentationHidden.value = Boolean(
    (event as CustomEvent<{ enabled?: boolean }>).detail?.enabled
  )
}

const mapMenuData = (nodes: any[]): any[] => {
  return nodes.map((node) => ({
    ...node,
    label: node.name,
    children: node.children ? mapMenuData(node.children) : null,
  }))
}

const customMenuList = computed(() => {
  if (!pluginConfig.menu || !pluginConfig.menu.showCustom) {
    return []
  }
  if (!menuData.value) {
    return []
  }
  const list = localStorage.getItem('quickMenu')
    ? JSON.parse(localStorage.getItem('quickMenu'))?.splice(-3)
    : []
  // 业务要求前三个菜单放使用最频繁的三个菜单。
  const hotMenuRouteList = []
  if (list && list.length) {
    list.map((item) => {
      const menuItem = getMenuTreeNode(menuData.value, item)
      if (menuItem) {
        hotMenuRouteList.push(menuItem)
      }
    })
  }
  return hotMenuRouteList
})

const getMenuTreeNode = (list, menuName) => {
  let ret = null
  if (!list) return []
  if (!Array.isArray(list)) return []
  for (let i = 0; i < list.length; i++) {
    let item = list[i]
    if (item.children && item.children.length > 0) {
      let children = getMenuTreeNode(item.children, menuName)
      if (children) {
        ret = children
        break
      }
    } else {
      if (item.name == menuName && item.visible) {
        ret = Object.assign({}, item)
        ret.icon = 'menu-home'
        break
      }
    }
  }
  return ret
}

const menuData = computed(() => {
  const list = store.state.menuList || store.state.menus || []
  if (list.length === 0) return []

  if (list.length === 1 && list[0].children && (list[0].root || list[0].code === 'b20-fps')) {
    return mapMenuData(list[0].children)
  }
  return mapMenuData(list)
})

const toggleMenu = () => {
  store.toggleMenu()
  try { localStorage.setItem('boe-side-menu-collapsed', String(store.state.isMenuCollapsed)) } catch {}
}

onMounted(() => {
  try {
    const saved = localStorage.getItem('boe-side-menu-collapsed')
    if (saved !== null && (saved === 'true') !== store.state.isMenuCollapsed) store.toggleMenu()
  } catch {}
  window.addEventListener('boe:presentation-mode', onPresentationModeChange)
})
onBeforeUnmount(() => window.removeEventListener('boe:presentation-mode', onPresentationModeChange))

const onClickLogo = () => {
  router.push('/')
}

import './Menu.css'
</script>
