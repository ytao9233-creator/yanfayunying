<script setup lang="ts">
import { useRouter } from 'boe'

const router = useRouter()

const goHome = () => {
  router.push('/technical-management/technical-list')
}
</script>

<template>
  <div class="error-page">
    <div class="error-content">
      <h1 class="error-code">404</h1>
      <h2 class="error-title">页面未找到</h2>
      <p class="error-desc">抱歉，您访问的页面不存在</p>
      <a-button type="primary" @click="goHome"> 返回首页 </a-button>
    </div>
  </div>
</template>

<route>
{
  "path": "/:pathMatch(.*)*",
  "name": "NotFound",
  "meta": {
    "requiresAuth": false,
    "title": "404"
  }
}
</route>

<style scoped>
.error-page {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  background: transparent;
}

.error-content {
  text-align: center;
}

.error-code {
  font-size: 120px;
  font-weight: bold;
  color: #409eff;
  line-height: 1;
  margin-bottom: 20px;
}

.error-title {
  font-size: 32px;
  color: #303133;
  margin-bottom: 16px;
}

.error-desc {
  font-size: 16px;
  color: #909399;
  margin-bottom: 32px;
}
</style>
