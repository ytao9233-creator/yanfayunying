<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { getOpLogPage } from '../api'

const loading = ref(false)
const tableData = ref<any[]>([])

const form = reactive({
  userName: '',
  startDate: formatDate(startOfDay()),
  endDate: formatDate(endOfDay()),
  pageNum: 1,
  pageSize: 20,
  total: 0,
})

function startOfDay(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function endOfDay(): Date {
  const d = new Date()
  d.setHours(23, 59, 59, 999)
  return d
}

/** Format Date to 'yyyy-MM-dd HH:mm:ss' */
function formatDate(d: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** Format timestamp/string to display string */
const formatTimestamp = (time: string | number | Date): string => {
  if (!time) return ''
  let date: Date
  if (typeof time === 'object') {
    date = time
  } else {
    let t: string | number = time
    if (typeof t === 'string') {
      t = /^[0-9]+$/.test(t) ? parseInt(t) : t.replace(/-/g, '/')
    }
    if (typeof t === 'number' && t.toString().length === 10) t *= 1000
    date = new Date(t)
  }
  return formatDate(date)
}

/** 操作类型映射 */
const operateTypeMap: Record<number, string> = {
  0: '新增',
  1: '删除',
  2: '修改',
  3: '查询',
  4: '登录',
}

const resolveOperateType = (type: number) => {
  return operateTypeMap[type] ?? '-'
}

const fetchData = async () => {
  loading.value = true
  try {
    const res: any = await getOpLogPage({
      userName: form.userName || undefined,
      startDate: form.startDate || undefined,
      endDate: form.endDate || undefined,
      pageNum: form.pageNum,
      pageSize: form.pageSize,
    })
    const records: any[] = res?.data?.records ?? []
    tableData.value = records
    form.total = res?.data?.total ?? 0
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  form.pageNum = 1
  fetchData()
}

const handleReset = () => {
  form.userName = ''
  form.startDate = formatDate(startOfDay())
  form.endDate = formatDate(endOfDay())
  form.pageNum = 1
  form.pageSize = 20
  fetchData()
}

const handlePageChange = ({ currentPage }: any) => {
  form.pageNum = currentPage
  fetchData()
}

const handleSizeChange = ({ pageSize }: any) => {
  form.pageSize = pageSize
  form.pageNum = 1
  fetchData()
}

onMounted(fetchData)
</script>

<template>
  <div class="page-container">
    <div class="page-content card-container">
      <div class="filter-container">
        <div class="filter-group">
          <div class="filter-item">
            <tiny-input
              v-model="form.userName"
              placeholder="请输入用户名搜索"
              class="filter-select"
              clearable
            />
          </div>
          <div class="filter-item">
            <a-date-picker
              v-model="form.startDate"
              type="datetime"
              placeholder="开始时间"
              class="filter-date"
              value-format="yyyy-MM-dd HH:mm:ss"
              format="yyyy-MM-dd HH:mm:ss"
            />
          </div>
          <div class="filter-item">
            <a-date-picker
              v-model="form.endDate"
              type="datetime"
              placeholder="结束时间"
              class="filter-date"
              value-format="yyyy-MM-dd HH:mm:ss"
              format="yyyy-MM-dd HH:mm:ss"
            />
          </div>
        </div>

        <div class="toolbar-actions">
          <div class="flex gap-2">
            <tiny-button class="btn-normal-custom" @click="handleSearch"> 查询 </tiny-button>
            <tiny-button class="btn-normal-custom" @click="handleReset"> 重置 </tiny-button>
          </div>
        </div>
      </div>

      <div class="flex-1 min-h-0 overflow-hidden">
        <a-grid
          :data="tableData"
          :loading="loading"
          border
          stripe
          class="custom-grid"
          :pager="{
            current: form.pageNum,
            pageSize: form.pageSize,
            total: form.total,
            layout: 'total, sizes, prev, pager, next, jumper',
            pageSizes: [10, 20, 30, 40],
          }"
          @page-change="handlePageChange"
          @size-change="handleSizeChange"
        >
          <a-grid-column type="index" width="60" title="序号" fixed="left" />
          <a-grid-column field="userName" title="用户名" min-width="120" />
          <a-grid-column field="moduleName" title="模块名称" min-width="140" />
          <a-grid-column title="操作类型" min-width="100">
            <template #default="{ row }">
              {{ resolveOperateType(row.operateType) }}
            </template>
          </a-grid-column>
          <a-grid-column field="operateContent" title="操作内容" min-width="200" />
          <a-grid-column title="操作时间" min-width="180">
            <template #default="{ row }">
              {{ formatTimestamp(row.createTime) }}
            </template>
          </a-grid-column>
          <a-grid-column field="ip" title="IP地址" min-width="140" />
          <a-grid-column title="操作状态" min-width="100">
            <template #default="{ row }">
              {{ row.status === 0 ? '正常' : '异常' }}
            </template>
          </a-grid-column>
        </a-grid>
      </div>
    </div>
  </div>
</template>
