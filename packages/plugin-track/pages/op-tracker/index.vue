<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { listByEventTypeIsClick, listByEventTypeIsStayTime } from '../api'

const loading = ref(false)
const tableData = ref<any[]>([])
const opTypeFilter = ref('')

const opTypeOptions = computed(() => {
  const types = new Set(tableData.value.map((item) => item.eventTitle))
  return [...types]
})

const filteredData = computed(() => {
  if (!opTypeFilter.value) return tableData.value
  return tableData.value.filter((item) => item.eventTitle === opTypeFilter.value)
})

const fetchData = async () => {
  loading.value = true
  try {
    const [clickRes, stayRes] = await Promise.all([
      listByEventTypeIsClick(),
      listByEventTypeIsStayTime(),
    ])
    const rows: any[] = [...(clickRes?.data ?? []), ...(stayRes?.data ?? [])]
    tableData.value = rows
  } finally {
    loading.value = false
  }
}

const formatDuration = (_row: any, _col: any, cellValue: number) => {
  if (!cellValue) return '-'
  const ms = Number(cellValue)
  if (ms < 1000) return `${ms}ms`
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds.toFixed(1)}s`
  const minutes = seconds / 60
  return `${minutes.toFixed(1)}min`
}

const resolveObjectType = (row: any) => {
  if (row.clickType === 'button') return '按钮'
  if (row.clickType === 'menu') return '菜单'
  if (row.eventTitle === '停留时间') return '页面'
  return row.clickType ?? '-'
}

const resolveObjectName = (row: any) => {
  return row.myfrom || row.eventCount || '-'
}

const handleReset = () => {
  opTypeFilter.value = ''
}

onMounted(fetchData)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div class="header-toolbar">
        <div class="header-left">
          <div class="filter-item">
            <a-select
              v-model="opTypeFilter"
              placeholder="请选择操作类型"
              class="search-select"
              clearable
              :show-all-option="false"
            >
              <a-option v-for="(opt, i) in opTypeOptions" :key="i" :value="opt">
                {{ opt }}
              </a-option>
            </a-select>
          </div>
          <tiny-button class="btn-normal-custom" @click="fetchData"> 查询 </tiny-button>
          <tiny-button class="btn-normal-custom" @click="handleReset"> 重置 </tiny-button>
        </div>
      </div>
    </div>

    <div class="page-content">
      <div class="card-container">
        <a-grid
          :data="filteredData"
          :loading="loading"
          border
          stripe
          class="custom-grid"
          height="auto"
        >
          <a-grid-column type="index" width="60" title="序号" fixed="left" />
          <a-grid-column field="eventTitle" title="操作类型" min-width="120" />
          <a-grid-column title="操作对象类型" min-width="120">
            <template #default="{ row }">
              {{ resolveObjectType(row) }}
            </template>
          </a-grid-column>
          <a-grid-column title="操作对象" min-width="150">
            <template #default="{ row }">
              {{ resolveObjectName(row) }}
            </template>
          </a-grid-column>
          <a-grid-column
            field="sumEventContent"
            title="停留时长"
            min-width="120"
            sortable
            :formatter="formatDuration"
          />
          <a-grid-column field="cnt" title="页面打开次数" min-width="120" />
        </a-grid>
      </div>
    </div>
  </div>
</template>
