import { ref, onMounted } from 'vue'
import { getCompensationPlan, aiCompensate } from '../api'
import { getM0PublishedVrOptions } from '../../production-data/api/substrate'
import { exportExcel, uploadFile } from '../../common/utils/file'
import type { CompensationRow, CompensationPlanData } from '../types/compensation-plan'

/** 导出 URL */
const EXPORT_URL = '/ssoAPI/api/performance-compensation/export'
/** 上传 URL */
const UPLOAD_URL = '/ssoAPI/api/performance-compensation/upload'

/** 模块级共享状态：防止组件多次挂载时重复请求 */
const _loading = ref(false)
const _aiLoading = ref(false)
const _version = ref('')
const _versionOptions = ref<string[]>([])
const _tableData = ref<CompensationRow[]>([])
const _periods = ref<string[]>([])
const _pagination = ref({
  current: 1,
  pageSize: 10,
  total: 0,
})

/** 模块级守卫 */
let _fetchInProgress = false

/**
 * 业绩补偿计划 presenter
 */
export function useCompensationPlanPresenter() {
  const loading = _loading
  const aiLoading = _aiLoading
  const version = _version
  const versionOptions = _versionOptions
  const tableData = _tableData
  const periods = _periods
  const pagination = _pagination

  /** 操作提示 */
  const actionMessage = ref('')
  const actionError = ref('')

  /** 校验版本号是否已选择 */
  const validateVersion = (): boolean => {
    if (!version.value) {
      actionError.value = '请先选择版本号'
      return false
    }
    actionError.value = ''
    return true
  }

  /** 加载版本选项（倒序取最新 10 条） */
  const fetchVersionOptions = async () => {
    try {
      const options = await getM0PublishedVrOptions()
      const sorted = [...(options || [])].sort().reverse().slice(0, 10)
      versionOptions.value = sorted
      if (sorted.length > 0 && !version.value) {
        version.value = sorted[0]
      }
    } catch (error) {
      console.error('Failed to load version options:', error)
      versionOptions.value = []
    }
  }

  /** 加载表格数据 */
  const fetchData = async () => {
    if (!version.value) return
    if (_fetchInProgress) return
    _fetchInProgress = true
    loading.value = true
    try {
      const result: CompensationPlanData = await getCompensationPlan({
        vr: version.value,
        pageNum: pagination.value.current,
        pageSize: pagination.value.pageSize,
      })
      _tableData.value = result.list || []
      _periods.value = result.periods || []
      _pagination.value.total = result.total || 0
    } catch (error) {
      console.error('Failed to load compensation plan data:', error)
      _tableData.value = []
      _periods.value = []
      _pagination.value.total = 0
    } finally {
      _fetchInProgress = false
      loading.value = false
    }
  }

  /** 刷新（强制重新请求） */
  const refresh = () => {
    fetchData()
  }

  /** AI 补偿 */
  const handleAiCompensate = async () => {
    if (!validateVersion()) return
    aiLoading.value = true
    actionMessage.value = ''
    actionError.value = ''
    try {
      await aiCompensate({ vr: version.value })
      actionMessage.value = 'AI 补偿完成'
      await fetchData()
    } catch (e) {
      actionError.value = (e as Error)?.message || 'AI 补偿失败，请重试'
    } finally {
      aiLoading.value = false
    }
  }

  /** 配置策略（暂未开发） */
  const handleConfigStrategy = () => {
    actionMessage.value = ''
    actionError.value = ''
    alert('该功能暂未开发')
  }

  /** 导出 */
  const handleExport = async () => {
    if (!validateVersion()) return
    try {
      await exportExcel(EXPORT_URL, { vr: version.value }, '业绩补偿计划.xlsx')
      actionMessage.value = '导出成功'
    } catch {
      actionError.value = '导出失败，请重试'
    }
  }

  /** 上传文件 */
  const handleUpload = async (file: File) => {
    if (!validateVersion()) return false
    try {
      await uploadFile(UPLOAD_URL, file, { vr: version.value })
      actionMessage.value = '上传成功'
      return true
    } catch {
      actionError.value = '上传失败，请重试'
      return false
    }
  }

  /** 分页：页码变化 */
  const handlePageChange = (page: number) => {
    pagination.value.current = page
    fetchData()
  }

  /** 分页：每页条数变化 */
  const handlePageSizeChange = (size: number) => {
    pagination.value.pageSize = size
    pagination.value.current = 1
    fetchData()
  }

  /** 版本切换 */
  const handleVersionChange = () => {
    pagination.value.current = 1
    actionMessage.value = ''
    actionError.value = ''
    fetchData()
  }

  /** 格式化年月标签（如 "202606" → "202606销量"） */
  const formatPeriodLabel = (period: string): string => {
    return `${period}销量`
  }

  /** 格式化单元格值 */
  const formatCellValue = (val: string | null | undefined): string => {
    if (val === null || val === undefined || val === '') return ''
    const n = Number(val)
    if (Number.isNaN(n)) return val
    return n.toLocaleString('zh-CN', { maximumFractionDigits: 3 })
  }

  onMounted(async () => {
    await fetchVersionOptions()
    if (version.value) {
      fetchData()
    }
  })

  return {
    loading,
    aiLoading,
    version,
    versionOptions,
    tableData,
    periods,
    pagination,
    actionMessage,
    actionError,
    validateVersion,
    fetchVersionOptions,
    fetchData,
    refresh,
    handleAiCompensate,
    handleConfigStrategy,
    handleExport,
    handleUpload,
    handlePageChange,
    handlePageSizeChange,
    handleVersionChange,
    formatPeriodLabel,
    formatCellValue,
  }
}
