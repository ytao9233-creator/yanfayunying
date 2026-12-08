<template>
  <div class="boe-menu-list">
    <div v-for="node in menuData" :key="node.path || node.code" class="menu-group" data-menu-group>
      <slot name="node" :data="node" :label="node.name">
      <TinyDropdown v-if="isCollapsed && node.children?.length" trigger="click">
        <button type="button" class="menu-item" :class="{ 'is-active': isActive(node) }" :aria-label="node.name" :title="node.name">
          <component v-if="getIcon(node)" :is="getIcon(node)" class="mi-icon" aria-hidden="true" />
          <span v-else-if="node.svgIcon" class="mi-icon" v-html="node.svgIcon"></span>
          <a-icon v-else-if="node.icon" :name="node.icon" class="mi-icon" />
          <span class="mi-label">{{ node.name }}</span>
        </button>
        <template #dropdown>
          <TinyDropdownMenu class="boe-menu-flyout" placement="right-start" :visible-arrow="false">
            <li class="boe-menu-flyout-title" role="presentation">{{ node.name }}</li>
            <TinyDropdownItem v-for="child in node.children" :key="child.path" :item-data="child" :class="{ 'is-active': route.path === child.path }" @click="navigate(child)">{{ child.name }}</TinyDropdownItem>
          </TinyDropdownMenu>
        </template>
      </TinyDropdown>
      <button v-else type="button" class="menu-item" :class="{ 'is-active': !node.children?.length && isActive(node), 'is-open': node.children?.length && isOpen(node) }" :aria-label="isCollapsed ? node.name : undefined" :title="isCollapsed ? node.name : undefined" :aria-expanded="node.children?.length ? String(isOpen(node)) : undefined" :aria-current="!node.children?.length && isActive(node) ? 'page' : undefined" @click="selectNode(node)">
        <component v-if="getIcon(node)" :is="getIcon(node)" class="mi-icon" aria-hidden="true" />
        <span v-else-if="node.svgIcon" class="mi-icon" v-html="node.svgIcon"></span>
        <a-icon v-else-if="node.icon" :name="node.icon" class="mi-icon" />
        <span class="mi-label">{{ node.name }}</span>
        <svg v-if="node.children?.length" class="mi-arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
      </slot>
      <div v-if="!isCollapsed && node.children?.length && isOpen(node)" class="menu-sub is-open">
        <button v-for="child in node.children" :key="child.path || child.code" type="button" class="menu-sub-item" :class="{ 'is-active': isActive(child) }" :aria-current="isActive(child) ? 'page' : undefined" @click="navigate(child)">{{ child.name }}</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter, useRoute } from '@boe/plugin-router'
import { Dropdown as TinyDropdown, DropdownMenu as TinyDropdownMenu, DropdownItem as TinyDropdownItem } from '@opentiny/vue'
import { IconRichTextTaskList } from '@opentiny/vue-icon'
import { useStore } from '@boe/plugin-model'
import ChartLineIcon from './icons/ChartLineIcon.vue'
import ConfigIcon from './icons/ConfigIcon.vue'
import GarageIcon from './icons/GarageIcon.vue'
import PivotTableIcon from './icons/PivotTableIcon.vue'

const props = defineProps<{ menuData: any[] }>()
const store = useStore('menu')
const router = useRouter()
const route = useRoute()
const isCollapsed = computed(() => store.state.isMenuCollapsed)
const icons: Record<string, any> = {
  '/performance-planning': ChartLineIcon,
  '/center-weekly-report': IconRichTextTaskList(),
  '/center-weekly-report-2': IconRichTextTaskList(),
  '/center-weekly-report-2/business-value': ChartLineIcon,
  '/project-management': IconRichTextTaskList(),
  '/technical-management': PivotTableIcon,
  '/performance-compensation': ChartLineIcon,
  '/data-warehouse': GarageIcon,
  '/setting': ConfigIcon,
}
const getIcon = (node: any) => icons[node.path]
const keyOf = (node: any) => node.path || node.code
const storageKey = 'menu-expanded-keys'
const readExpanded = (): string[] => {
  try { const value = JSON.parse(localStorage.getItem(storageKey) || '[]'); return Array.isArray(value) ? value : [] } catch { return [] }
}
const expanded = ref<string[]>(readExpanded())
const isOpen = (node: any) => expanded.value.includes(keyOf(node))
const isActive = (node: any): boolean => node.path === route.path || Boolean(node.children?.some(isActive))
const navigate = (node: any) => {
  if (node.children?.length) { selectNode(node); return }
  if (node.path && node.path !== route.path) router.push(node.path)
}
const selectNode = (node: any) => {
  if (!node.children?.length) { navigate(node); return }
  const key = keyOf(node)
  expanded.value = isOpen(node) ? expanded.value.filter(item => item !== key) : [...expanded.value, key]
  localStorage.setItem(storageKey, JSON.stringify(expanded.value))
}
watch(() => [route.path, props.menuData] as const, () => {
  for (const node of props.menuData) {
    if (node.children?.length && isActive(node) && !isOpen(node)) expanded.value.push(keyOf(node))
  }
  localStorage.setItem(storageKey, JSON.stringify(expanded.value))
}, { immediate: true })
</script>
