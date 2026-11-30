/**
 * 任务列表业务逻辑
 */
import { ref, reactive, onMounted } from 'vue'
import { getTaskList, getTaskJson } from '../api'
import type { TaskItem, TaskJsonData, TaskListParams } from '../types'
import { Modal } from '@opentiny/vue'

export interface TaskIdOption {
  value: string
  label: string
}

export function useTaskListPresenter() {
  const loading = ref(false)
  const detailLoading = ref(false)
  const tableData = ref<TaskItem[]>([])
  const pagination = reactive({
    current: 1,
    pageSize: 10,
    total: 0,
  })
  const searchKey = ref('')
  const taskIdOptions = ref<TaskIdOption[]>([])
  const currentTaskDetail = ref<TaskJsonData | null>(null)
  const detailDialogVisible = ref(false)

  const fetchData = async () => {
    loading.value = true
    try {
      const params: TaskListParams = {
        pageNum: pagination.current,
        pageSize: pagination.pageSize,
        key: searchKey.value || undefined,
      }
      const res = await getTaskList(params)
      if (res?.data) {
        tableData.value = res.data.records || []
        pagination.total = res.data.total || 0
        updateTaskIdOptions()
      }
    } catch (error) {
      Modal.message({ message: error, status: 'error' })
    } finally {
      loading.value = false
    }
  }

  const fetchAllTaskIds = async () => {
    try {
      const params: TaskListParams = {
        pageNum: 1,
        pageSize: 1000,
      }
      const res = await getTaskList(params)
      if (res?.data?.records) {
        taskIdOptions.value = res.data.records.map((item: TaskItem) => ({
          value: item.id,
          label: item.id,
        }))
      }
    } catch (error) {
      Modal.message({ message: error, status: 'error' })
    }
  }

  const updateTaskIdOptions = () => {
    const existingIds = taskIdOptions.value.map((opt) => opt.value)
    const newOptions = tableData.value
      .filter((item) => !existingIds.includes(item.id))
      .map((item) => ({
        value: item.id,
        label: item.id,
      }))
    taskIdOptions.value = [...taskIdOptions.value, ...newOptions]
  }

  const handleSearch = () => {
    pagination.current = 1
    fetchData()
  }

  const handleRefresh = () => {
    searchKey.value = ''
    pagination.current = 1
    fetchData()
  }

  const handlePageChange = (page: number) => {
    pagination.current = page
    fetchData()
  }

  const handlePageSizeChange = (size: number) => {
    pagination.pageSize = size
    pagination.current = 1
    fetchData()
  }

  const handleViewDetail = async (row: TaskItem) => {
    if (!row.id) return
    detailLoading.value = true
    detailDialogVisible.value = true
    try {
      const res = await getTaskJson(row.id)
      if (res?.data) {
        currentTaskDetail.value = res.data
      } else {
        Modal.message({ message: res.message, status: 'error' })
        currentTaskDetail.value = null
      }
    } catch (error) {
      Modal.message({ message: error, status: 'error' })
      currentTaskDetail.value = null
    } finally {
      detailLoading.value = false
    }
  }

  const closeDetailDialog = () => {
    detailDialogVisible.value = false
    currentTaskDetail.value = null
  }

  onMounted(() => {
    fetchAllTaskIds()
    fetchData()
  })

  return {
    loading,
    detailLoading,
    tableData,
    pagination,
    searchKey,
    taskIdOptions,
    currentTaskDetail,
    detailDialogVisible,
    fetchData,
    handleSearch,
    handleRefresh,
    handlePageChange,
    handlePageSizeChange,
    handleViewDetail,
    closeDetailDialog,
  }
}
