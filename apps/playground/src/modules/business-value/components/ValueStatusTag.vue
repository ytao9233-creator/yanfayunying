<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status: string }>()
const tone = computed(() => {
  if (['已通过', '已审核', '已完成', '已阅'].includes(props.status)) return 'success'
  if (['审核中', '会签中', '待复核', '待修改'].includes(props.status)) return 'warning'
  if (['需我审核', '待审核', '进行中', '待阅'].includes(props.status)) return 'primary'
  if (['已退回', '已终止'].includes(props.status)) return 'danger'
  return 'info'
})
</script>

<template>
  <span class="value-status-tag" :class="`value-status-tag--${tone}`">{{ status }}</span>
</template>

<style scoped>
.value-status-tag { display:inline-flex; align-items:center; justify-content:center; min-width:max-content; min-height:22px; padding:0 8px; border-radius:4px; font-size:12px; line-height:20px; font-weight:400; white-space:nowrap; box-sizing:border-box; }
.value-status-tag--primary { color:#0081ff; background:rgba(0,129,255,.15); }
.value-status-tag--success { color:#00c25b; background:rgba(33,207,114,.15); }
.value-status-tag--warning { color:#ffaa00; background:rgba(255,170,0,.15); }
.value-status-tag--danger { color:#e6412e; background:rgba(242,103,87,.15); }
.value-status-tag--info { color:#606266; background:#f0f2f5; }
</style>
