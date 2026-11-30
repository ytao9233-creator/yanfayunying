/**
 * 业绩补偿计划 API
 */
import { requestClient } from '@boe/plugin-request'
import type {
  CompensationPlanParams,
  CompensationPlanResponse,
  CompensationPlanData,
  AiCompensateParams,
  AiCompensateResponse,
} from '../types/compensation-plan'

/**
 * 获取业绩补偿计划表格数据
 * @param params 查询参数（vr 版本号、pageNum 页码、pageSize 每页条数）
 */
export const getCompensationPlan = async (
  params: CompensationPlanParams
): Promise<CompensationPlanData> => {
  const res = await requestClient.request<CompensationPlanResponse>(
    '/ssoAPI/api/performance-compensation/list',
    {
      method: 'GET',
      params,
      responseReturn: 'body',
    }
  )
  return (
    res.data || {
      list: [],
      total: 0,
      periods: [],
    }
  )
}

/**
 * AI 补偿
 * 根据选中的版本号触发后端 AI 补偿处理
 * @param params AI 补偿参数（vr 版本号）
 */
export const aiCompensate = async (
  params: AiCompensateParams
): Promise<Record<string, unknown>> => {
  const res = await requestClient.request<AiCompensateResponse>(
    '/ssoAPI/api/performance-compensation/ai-compensate',
    {
      method: 'POST',
      params,
      responseReturn: 'body',
    }
  )
  if (res.code !== 200) {
    throw new Error(res.msg || 'AI 补偿失败')
  }
  return res.data || {}
}
