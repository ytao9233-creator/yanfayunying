<template>
  <div class="app-wrapper flex h-screen overflow-hidden bg-[#f5f6f7]">
    <!-- Left Sidebar -->
    <LayoutMenu>
      <template #custom-header="{ collapsed }">
        <slot name="custom-menu-header" :collapsed="collapsed" />
      </template>
      <template #footer="{ collapsed }">
        <slot name="menu-footer" :collapsed="collapsed" />
      </template>
    </LayoutMenu>

    <!-- Right Content Area with Background -->
    <div class="right-container flex flex-col flex-1 min-w-0 overflow-hidden">
      <!-- Top Header with Tabs in Center -->
      <LayoutNavBar>
        <template #tabs>
          <LayoutTabs />
        </template>
      </LayoutNavBar>

      <!-- Main Content Area -->
      <div class="content-wrapper flex-1 overflow-hidden flex flex-col">
        <!-- Page View Area -->
        <div class="flex-1 overflow-hidden bg-transparent">
          <!-- Wrapped Page View with Transition -->
          <transition v-if="$slots.default" name="fade-transform" mode="out-in">
            <div :key="route.fullPath" class="h-full bg-transparent"><slot /></div>
          </transition>

          <router-view v-else v-slot="{ Component }">
            <transition name="fade-transform" mode="out-in">
              <keep-alive>
                <component :is="Component" :key="route.fullPath" class="h-full" />
              </keep-alive>
            </transition>
          </router-view>
        </div>

        <!-- Footer (Optional) -->
        <!-- <div
          class="layout-footer text-center text-gray-400 text-xs py-2 bg-white/80 backdrop-blur-sm border-t border-gray-100"
        >
          Copyright © 2024 BOE Technology Group Co., Ltd.
        </div> -->
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from '@boe/plugin-router'
import LayoutNavBar from './components/NavBar.vue'
import LayoutMenu from './components/Menu.vue'
import LayoutTabs from './components/Tabs.vue'
import './DefaultLayout.less'

const route = useRoute()
</script>
