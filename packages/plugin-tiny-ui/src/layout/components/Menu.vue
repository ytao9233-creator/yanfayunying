<template>
  <div
    class="menu-container h-full flex flex-col transition-all duration-300"
    :class="{ 'is-collapsed': isCollapsed, 'is-presentation-hidden': isPresentationHidden }"
    :style="{ width: isPresentationHidden ? '0px' : isCollapsed ? '56px' : '168px' }"
    :aria-hidden="isPresentationHidden"
  >
    <!-- Header with Logo -->
    <div class="menu-header flex items-center justify-center">
      <div class="logo cursor-pointer flex items-center justify-center w-full" @click="onClickLogo">
        <img src="./logo.png" alt="BOE Logo" class="h-6 w-auto mx-auto" />
      </div>
    </div>

    <!-- 可滚动的菜单区域 -->
    <div class="menu-scroll-area flex-1 overflow-y-auto overflow-x-hidden">
      <!-- 自定义菜单 -->
      <slot name="custom-header" :collapsed="isCollapsed"></slot>
      <template v-if="customMenuList.length && pluginConfig?.menu?.showCustom">
        <RenderMenu :menu-data="customMenuList" class="custom-menu">
          <template #node="slotProps">
            <slot name="node" v-bind="slotProps"></slot>
          </template>
        </RenderMenu>
      </template>
      <RenderMenu :menu-data="menuData">
        <template #node="slotProps">
          <slot name="node" v-bind="slotProps"></slot>
        </template>
      </RenderMenu>
    </div>

    <!-- Footer -->
    <div class="menu-footer">
      <slot name="footer" :collapsed="isCollapsed"></slot>

      <!-- 折叠按钮 - 右侧对齐 -->
      <button
        type="button"
        class="toggle-button flex items-center justify-center cursor-pointer opacity-80 hover:opacity-100 transition-opacity"
        :aria-label="isCollapsed ? '展开导航' : '收起导航'"
        :title="isCollapsed ? '展开导航' : '收起导航'"
        @click="toggleMenu"
      >
        <component :is="isCollapsed ? IconMenuUnfold : IconMenuFold" class="text-xl text-white" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from '@boe/plugin-router'
import { IconEditorMenuLeft, IconEditorMenuRight } from '@opentiny/vue-icon'
import { useStore } from '@boe/plugin-model'
import RenderMenu from './RenderMenu.vue'

import { pluginConfig } from '../../config'

const IconMenuFold = IconEditorMenuLeft()
const IconMenuUnfold = IconEditorMenuRight()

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
}

onMounted(() => window.addEventListener('boe:presentation-mode', onPresentationModeChange))
onBeforeUnmount(() => window.removeEventListener('boe:presentation-mode', onPresentationModeChange))

const onClickLogo = () => {
  router.push('/')
}

import './Menu.css'
</script>
