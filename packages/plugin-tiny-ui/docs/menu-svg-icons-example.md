# 侧边栏 SVG 图标使用指南

## 方式 1: 使用 svgIcon 字段（内联 SVG）

在菜单配置中直接传入 SVG 字符串：

```javascript
const menuData = [
  {
    name: '生产数据',
    path: '/production-data',
    svgIcon: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
    </svg>`,
    children: [...]
  },
  {
    name: '物料管理',
    path: '/material',
    svgIcon: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 6h-2.18c.11-.31.18-.65.18-1a2.996 2.996 0 0 0-5.5-1.65l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM9 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 11 8.76l1-1.36 1 1.36L15.38 12 17 10.83 14.92 8H20v6z"/>
    </svg>`
  }
]
```

## 方式 2: 使用 icon 字段（图标组件）

继续使用现有的 a-icon 组件：

```javascript
const menuData = [
  {
    name: '首页',
    path: '/home',
    icon: 'icon-home',
  },
  {
    name: '设置',
    path: '/settings',
    icon: 'icon-setting',
  },
]
```

## 方式 3: 创建 SVG 图标组件（推荐用于复用）

### 1. 创建图标组件文件

```vue
<!-- packages/plugin-tiny-ui/src/icons/ChartIcon.vue -->
<template>
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
  </svg>
</template>
```

### 2. 在菜单中使用组件

修改 Menu.vue 的模板：

```vue
<template #default="{ data, label }">
  <span class="custom-menu-node">
    <!-- 使用组件 -->
    <component
      v-if="data.iconComponent"
      :is="data.iconComponent"
      class="menu-icon mr-2 align-middle"
    />
    <!-- 使用 SVG 字符串 -->
    <span v-else-if="data.svgIcon" class="menu-icon mr-2 align-middle" v-html="data.svgIcon"></span>
    <!-- 使用 icon 名称 -->
    <a-icon v-else-if="data.icon" :name="data.icon" class="mr-2 align-middle text-lg" />
    <span v-if="!isCollapsed" class="align-middle">{{ label }}</span>
  </span>
</template>
```

菜单配置：

```javascript
import ChartIcon from '@/icons/ChartIcon.vue'

const menuData = [
  {
    name: '生产数据',
    path: '/production-data',
    iconComponent: ChartIcon,
  },
]
```

## 常用 SVG 图标示例

### 仪表盘

```svg
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
</svg>
```

### 文件夹

```svg
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/>
</svg>
```

### 设置

```svg
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>
</svg>
```

### 用户

```svg
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
</svg>
```

## 注意事项

1. **SVG 尺寸**: 图标会自动适配 18x18px 的容器
2. **颜色**: SVG 使用 `fill: currentColor`，会继承文字颜色
3. **性能**: 如果图标较多，建议使用方式 3（组件方式）以便复用
4. **安全性**: 使用 `v-html` 时确保 SVG 内容来自可信源
