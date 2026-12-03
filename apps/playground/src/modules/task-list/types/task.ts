/**
 * 任务列表类型定义
 */

export interface TaskItem {
  id: string
  startDate: string
  endDate: string
  state: string
  reqHttpCode: string | null
  reqHttpException: string | null
  reqAlgoCode: string | null
  reqAlgoMessage: string | null
  reqAlgoDatetime: string | null
  taskSubmitDatetime: string
  algoResDatetime: string | null
  algoResIsException: boolean | null
  algoResAlgDesc: string | null
  algoResAlgState: number | null
  prepareDataDatetime: string
  prepareDataFinishDatetime: string
  prepareDataErrorMessage: string | null
  timeoutDatetime: string | null
  stopDatetime: string | null
  algoDataStats: string | null
  algoDataInputCheckInfo: string | null
  algoDataInputCheckError: string | null
  algoDataInputCheckSchema: string | null
}

export interface TaskJsonData {
  key: string
  inputJson: string
  outputJson: string
}

export interface TaskListParams {
  pageNum?: number
  pageSize?: number
  key?: string
}

export interface TaskListResult {
  size: number
  current: number
  records: TaskItem[]
  total: number
  pages: number
}
