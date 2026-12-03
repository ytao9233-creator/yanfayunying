<template>
  <div class="custom-layout flex flex-col min-h-screen">
    <!-- 自定义顶部栏 -->
    <div class="custom-header bg-purple-600 text-white p-4">
      <div class="container mx-auto flex justify-between items-center">
        <h1 class="text-xl font-bold">B20 自定义布局</h1>
        <div class="flex items-center gap-4">
          <span>自定义菜单项</span>
        </div>
      </div>
    </div>

    <!-- 主内容区域 -->
    <div class="custom-main flex-1 bg-gray-100">
      <slot>dddddd</slot>
    </div>

    <!-- 自定义底部 -->
    <div class="custom-footer bg-gray-800 text-white text-center py-4">
      <p>这是应用自定义的底部栏</p>
    </div>
  </div>
</template>

<script setup lang="ts">
console.log(useSlots())
// 这是一个自定义布局示例
// 可以根据应用需求定制样式和结构
</script>

<style scoped>
.custom-layout {
  font-family:
    -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.custom-main {
  padding: 20px;
}
</style>
