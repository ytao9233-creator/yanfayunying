/**
 * 目标GAP审视 API
 */
import { requestClient } from '@boe/plugin-request'
import type { TargetGapResponse } from '../types'

/**
 * 查询目标GAP审视数据
 * @param year 年份
 * @param quarter 季度
 */
export const getTargetGap = async (year: number, quarter: number): Promise<TargetGapResponse> => {
  const res = await requestClient.request<{ code: number; msg: string; data: TargetGapResponse }>(
    '/ssoAPI/api/target-gap/query',
    {
      method: 'GET',
      params: { year, quarter },
      responseReturn: 'body',
    }
  )
  return res.data
}
