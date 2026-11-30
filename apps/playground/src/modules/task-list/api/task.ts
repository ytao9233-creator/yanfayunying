/**
 * 任务列表 API
 */
import { requestClient } from '@boe/plugin-request'
import type { TaskListParams, TaskListResult, TaskJsonData } from '../types'

export const getTaskList = (params: TaskListParams) => {
  return requestClient.request<TaskListResult>('/api/plan/task/list', {
    method: 'GET',
    responseReturn: 'body',
    params,
  })
}

export const getTaskJson = (key: string) => {
  return requestClient.request<TaskJsonData>(`/api/plan/task/json/${key}`, {
    method: 'GET',
    responseReturn: 'body',
  })
}
