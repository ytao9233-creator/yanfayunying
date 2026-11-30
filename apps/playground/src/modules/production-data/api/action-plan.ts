/**
 * 行动方案页面 API
 */
import { requestClient } from '@boe/plugin-request'
import type { ActionPlanResponse, ActionPlanSaveRequest } from '../types'

/**
 * 查询行动方案表
 * @param year 年份
 * @param quarter 季度：1-4
 */
export const getActionPlan = async (year: number, quarter: number): Promise<ActionPlanResponse> => {
  const res = await requestClient.request<{ code: number; msg: string; data: ActionPlanResponse }>(
    '/ssoAPI/api/action-plan/query',
    {
      method: 'GET',
      params: { year, quarter },
      responseReturn: 'body',
    }
  )
  return res.data
}

/**
 * 保存行动方案数据
 * @param data 保存请求
 */
export const saveActionPlan = async (data: ActionPlanSaveRequest): Promise<void> => {
  await requestClient.request('/ssoAPI/api/action-plan/save', {
    method: 'POST',
    data,
    responseReturn: 'body',
  })
}

/**
 * 初始化行动方案数据
 * 后端计算目标/计划/Gap并入库，行动方案字段留空
 */
export const initActionPlan = async (year: number, quarter: number): Promise<void> => {
  await requestClient.request('/ssoAPI/api/action-plan/init', {
    method: 'POST',
    params: { year, quarter },
    responseReturn: 'body',
  })
}
