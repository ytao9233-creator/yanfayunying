<template>
  <tiny-tree-menu
    ref="treeMenuRef"
    :data="menuData"
    :show-filter="false"
    node-key="path"
    :expand-on-click-node="false"
    :only-check-children="false"
    :current-node-key="currentPath"
    :default-expanded-keys="initialExpandedKeys"
    :collapse="isCollapsed"
    wrap
    @current-change="onCurrentChange"
    @node-expand="onNodeExpand"
    @node-collapse="onNodeCollapse"
  >
    <template #default="{ data, label }">
      <slot name="node" :data="data" :label="label">
        <tiny-dropdown
          v-if="isCollapsed && data.children && data.children.length > 0"
          trigger="hover"
          placement="right-start"
          :hide-after="0"
          :popper-options="{ modifiers: [{ name: 'offset', options: { offset: [4, -8] } }] }"
        >
          <span
            class="custom-menu-node"
            :class="{ 'is-active-parent': isNodeActive(data), 'is-collapsed': isCollapsed }"
            :title="isCollapsed ? label : undefined"
            :aria-label="isCollapsed ? label : undefined"
          >
            <svg
              v-if="isBusinessValueNode(data)"
              class="menu-root-icon mr-4 align-middle"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <rect x="2.5" y="1.5" width="11" height="13" rx="1" />
              <path d="M5 5h6M5 8h6M5 11h4" />
            </svg>
            <component
              :is="getRootMenuIcon(data)"
              v-else-if="getRootMenuIcon(data)"
              :class="[
                'menu-root-icon',
                'mr-4',
                'align-middle',
                { 'menu-root-icon--chart-line': getRootMenuIcon(data) === ChartLineIcon },
                { 'menu-root-icon--pivot-table': getRootMenuIcon(data) === PivotTableIcon },
                {
                  'menu-root-icon--center-maintenance':
                    getRootMenuIcon(data) === CenterMaintenanceIcon,
                },
              ]"
              aria-hidden="true"
            />
            <span
              v-else-if="data.svgIcon"
              class="menu-icon mr-4 align-middle"
              :class="{ 'collapsed-icon': isCollapsed }"
              v-html="data.svgIcon"
            ></span>
            <template v-else-if="data.icon">
              <a-icon
                v-show="!isNodeActive(data)"
                :name="data.icon"
                class="mr-4 align-middle"
                :class="{ 'collapsed-icon': isCollapsed }"
              />
              <a-icon
                v-if="data.needIconS"
                v-show="isNodeActive(data)"
                :name="data.icon + '-s'"
                class="mr-4 align-middle"
                :class="{ 'collapsed-icon': isCollapsed }"
              />
            </template>
            <span class="align-middle" :class="{ 'collapsed-text': isCollapsed }">{{ isCollapsed && label.length > 4 ? label.slice(0, 4) + '…' : label }}</span>
          </span>
          <template #dropdown>
            <tiny-dropdown-menu placement="right-start" class="menu-submenu-dropdown">
              <tiny-dropdown-item
                v-for="item in data.children"
                :key="item.path"
                :item-data="item"
                :class="{ 'is-active': currentPath === item.path }"
                @click="handleSubmenuClick(item)"
              >
                {{ item.name }}
              </tiny-dropdown-item>
            </tiny-dropdown-menu>
          </template>
        </tiny-dropdown>

        <span
          v-else
          class="custom-menu-node"
          :class="{ 'is-active-parent': isNodeActive(data), 'is-collapsed': isCollapsed }"
          :title="isCollapsed ? label : undefined"
          :aria-label="isCollapsed ? label : undefined"
        >
          <svg
            v-if="isBusinessValueNode(data)"
            class="menu-root-icon mr-4 align-middle"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <rect x="2.5" y="1.5" width="11" height="13" rx="1" />
            <path d="M5 5h6M5 8h6M5 11h4" />
          </svg>
          <component
            :is="getRootMenuIcon(data)"
            v-else-if="getRootMenuIcon(data)"
            :class="[
              'menu-root-icon',
              'mr-4',
              'align-middle',
              { 'menu-root-icon--chart-line': getRootMenuIcon(data) === ChartLineIcon },
              { 'menu-root-icon--pivot-table': getRootMenuIcon(data) === PivotTableIcon },
              {
                'menu-root-icon--center-maintenance':
                  getRootMenuIcon(data) === CenterMaintenanceIcon,
              },
            ]"
            aria-hidden="true"
          />
          <span
            v-else-if="data.svgIcon"
            class="menu-icon mr-4 align-middle"
            :class="{ 'collapsed-icon': isCollapsed }"
            v-html="data.svgIcon"
          ></span>
          <template v-else-if="data.icon">
            <a-icon
              v-show="!isNodeActive(data)"
              :name="data.icon"
              class="mr-4 align-middle"
              :class="{ 'collapsed-icon': isCollapsed }"
            />
            <a-icon
              v-if="data.needIconS"
              v-show="isNodeActive(data)"
              :name="data.icon + '-s'"
              class="mr-4 align-middle"
              :class="{ 'collapsed-icon': isCollapsed }"
            />
          </template>
          <span class="align-middle" :class="{ 'collapsed-text': isCollapsed }">{{ isCollapsed && label.length > 4 ? label.slice(0, 4) + '…' : label }}</span>
        </span>
      </slot>
    </template>
  </tiny-tree-menu>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from '@boe/plugin-router'
import {
  TreeMenu as TinyTreeMenu,
  Dropdown as TinyDropdown,
  DropdownMenu as TinyDropdownMenu,
  DropdownItem as TinyDropdownItem,
} from '@opentiny/vue'
import ChartLineIcon from './icons/ChartLineIcon.vue'
import PivotTableIcon from './icons/PivotTableIcon.vue'
import CenterMaintenanceIcon from './icons/CenterMaintenanceIcon.vue'
import { IconRichTextTaskList, IconStatistics } from '@opentiny/vue-icon'
import { useStore } from '@boe/plugin-model'

const props = defineProps<{
  menuData: any[]
}>()

const router = useRouter()
const route = useRoute()
const store = useStore('menu')

const currentPath = computed(() => route.path)

const treeMenuRef = ref<any>(null)

const isCollapsed = computed(() => store.state.isMenuCollapsed)

const ROOT_MENU_ICONS: Record<string, any> = {
  '/performance-planning': ChartLineIcon,
  '/center-weekly-report': IconRichTextTaskList(),
  '/center-weekly-report-2': IconRichTextTaskList(),
  '/task-list': IconRichTextTaskList(),
  '/dashboard': IconStatistics(),
  '/project-management': IconRichTextTaskList(),
  '/technical-management': PivotTableIcon,
  '/center-maintenance': CenterMaintenanceIcon,
}

/**
 * 业务价值用的是自定义 svg 图标，不跟着 ROOT_MENU_ICONS 走。
 * 这条菜单改成一级分组后 path 变成了 /business-value，老 path 一并兼容。
 */
const BUSINESS_VALUE_PATHS = new Set(['/business-value', '/center-weekly-report-2/business-value'])
const isBusinessValueNode = (data: any) => Boolean(data?.path) && BUSINESS_VALUE_PATHS.has(data.path)

const getRootMenuIcon = (data: any) =>
  data?.path && ROOT_MENU_ICONS[data.path] ? ROOT_MENU_ICONS[data.path] : null

const handleSubmenuClick = (item: any) => {
  if (item.disabled) return
  let targetPath = item.path
  if (targetPath) {
    router.push(targetPath).catch((err) => {
      console.warn('Navigation failed', err)
    })
  }
}

const isChildActive = (children: any[] | null, currentPath: string): boolean => {
  if (!children || !children.length) return false
  return children.some((child) => {
    if (child.path === currentPath) return true
    if (child.children && child.children.length) {
      return isChildActive(child.children, currentPath)
    }
    return false
  })
}

const findMenuNode = (menuList: any[], targetPath: string): any | null => {
  for (const item of menuList || []) {
    if (item.path === targetPath) return item
    if (item.children?.length) {
      const matchedNode = findMenuNode(item.children, targetPath)
      if (matchedNode) return matchedNode
    }
  }
  return null
}

const isNodeActive = (data: any): boolean => {
  if (!data?.path) return false
  const sourceNode = findMenuNode(props.menuData, data.path) || data
  const hasChildren = sourceNode.children && sourceNode.children.length > 0
  return hasChildren
    ? sourceNode.path === currentPath.value || isChildActive(sourceNode.children, currentPath.value)
    : sourceNode.path === currentPath.value
}

const STORAGE_KEY = 'menu-expanded-keys'

const loadExpandedKeys = (): string[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

const saveExpandedKeys = (keys: string[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys))
  } catch (e) {
    console.warn('Failed to save expanded keys', e)
  }
}

const initialExpandedKeys = ref<string[]>(loadExpandedKeys())

const expandedKeys = ref<string[]>(loadExpandedKeys())

const findParentPath = (
  menuList: any[],
  targetPath: string,
  parentPath: string | null = null
): string | null => {
  for (const item of menuList) {
    if (item.path === targetPath) {
      return parentPath
    }
    if (item.children && item.children.length > 0) {
      const found = findParentPath(item.children, targetPath, item.path)
      if (found !== null) {
        return found
      }
    }
  }
  return null
}

const isPathInMenu = (menuList: any[], targetPath: string): boolean => {
  if (!menuList || !menuList.length) return false
  for (const item of menuList) {
    if (item.path === targetPath) return true
    if (item.children && item.children.length > 0) {
      if (isPathInMenu(item.children, targetPath)) return true
    }
  }
  return false
}

const expandNodeByKey = (key: string) => {
  const tree = treeMenuRef.value?.getTree?.()
  if (!tree) return
  const node = tree.getNode(key)
  if (node && !node.expanded) {
    node.expand(null, true)
    if (!expandedKeys.value.includes(key)) {
      expandedKeys.value.push(key)
      saveExpandedKeys(expandedKeys.value)
    }
  }
}

const collapseNodeByKey = (key: string) => {
  const tree = treeMenuRef.value?.getTree?.()
  if (!tree) return
  const node = tree.getNode(key)
  if (node && node.expanded) {
    node.collapse()
    const index = expandedKeys.value.indexOf(key)
    if (index > -1) {
      expandedKeys.value.splice(index, 1)
      saveExpandedKeys(expandedKeys.value)
    }
  }
}

const getNodeKey = (data: any): string => data.path || data.id || data.code

const findFirstNavigableChild = (children: any[] | null | undefined): any | null => {
  if (!children?.length) return null
  for (const child of children) {
    if (child.path && !child.disabled) return child
    const nestedChild = findFirstNavigableChild(child.children)
    if (nestedChild) return nestedChild
  }
  return null
}

const selectMenuPath = (path: string) => {
  router.push(path).catch((err) => {
    console.warn('Navigation failed', err)
  })
}

const syncCurrentMenuKey = (path: string) => {
  nextTick(() => {
    if (treeMenuRef.value && typeof treeMenuRef.value.setCurrentKey === 'function') {
      treeMenuRef.value.setCurrentKey(path)
    }
  })
}

/**
 * 复用 sidebar-menu-vue-kit 的一级菜单交互：
 * - 收起的一级菜单：首次点击只展开
 * - 已展开的一级菜单：点击选中首个可导航的二级项
 * - 首个二级项已经选中时，再次点击收起一级菜单
 */
const toggleMenuGroup = (data: any) => {
  const key = getNodeKey(data)
  if (!key) return

  const firstChild = findFirstNavigableChild(data.children)
  const isOpen = expandedKeys.value.includes(key)

  if (!isOpen) {
    expandNodeByKey(key)
    syncCurrentMenuKey(currentPath.value)
    return
  }

  if (!firstChild?.path) {
    collapseNodeByKey(key)
    return
  }

  const wasFirstChildSelected = currentPath.value === firstChild.path
  selectMenuPath(firstChild.path)

  if (wasFirstChildSelected) {
    collapseNodeByKey(key)
  }

  syncCurrentMenuKey(firstChild.path)
}

const handleMenuNodeClick = (data: any) => {
  if (data.disabled) return
  if (data.children && data.children.length > 0) {
    toggleMenuGroup(data)
    return
  }

  if (data.path) {
    selectMenuPath(data.path)
  }
}

const onNodeExpand = (nodeData: any) => {
  const key = nodeData.path || nodeData.id || nodeData.code
  if (key && !expandedKeys.value.includes(key)) {
    expandedKeys.value.push(key)
    saveExpandedKeys(expandedKeys.value)
  }
}

const onNodeCollapse = (nodeData: any) => {
  const key = nodeData.path || nodeData.id || nodeData.code
  const index = expandedKeys.value.indexOf(key)
  if (index > -1) {
    expandedKeys.value.splice(index, 1)
    saveExpandedKeys(expandedKeys.value)
  }
}

watch(
  () => route.path,
  (newPath) => {
    const parentPath = findParentPath(props.menuData, newPath)
    if (parentPath) {
      expandNodeByKey(parentPath)
    }

    nextTick(() => {
      if (treeMenuRef.value && typeof treeMenuRef.value.setCurrentKey === 'function') {
        //先取消当前选中 主要解决当前菜单渲染了多个时，选中状态无法联动问题
        treeMenuRef.value.setCurrentKey(null)
        treeMenuRef.value.setCurrentKey(newPath)
      }
    })
  },
  { immediate: true }
)

/**
 * 菜单是异步加载的：路由监听在 immediate 时树还没渲染，expandNodeByKey 会空跑，
 * 导致刷新后落在某个二级页时，它所属的一级分组是收起的、看不到当前选中项。
 * 这里在菜单数据到位后再补一次展开。
 */
watch(
  () => props.menuData,
  (menuData) => {
    if (!menuData?.length) return
    const parentPath = findParentPath(menuData, currentPath.value)
    if (!parentPath) return
    if (!initialExpandedKeys.value.includes(parentPath)) {
      initialExpandedKeys.value = [...initialExpandedKeys.value, parentPath]
    }
    // 树在拿到 data 后还会重建一次，必须等它建完再展开
    nextTick(() => setTimeout(() => expandNodeByKey(parentPath), 0))
  },
  { immediate: true, deep: false }
)

watch(isCollapsed, (collapsed) => {
  if (collapsed) {
    const tree = treeMenuRef.value?.getTree?.()
    if (tree) {
      tree.expandAllNodes(false)
    }
    expandedKeys.value = []
    saveExpandedKeys(expandedKeys.value)
  }
})

const onCurrentChange = (data: any) => {
  handleMenuNodeClick(data)
}

onMounted(() => {
  nextTick(() => {
    if (treeMenuRef.value && typeof treeMenuRef.value.setCurrentKey === 'function') {
      treeMenuRef.value.setCurrentKey(route.path)
    }
  })
})
</script>
