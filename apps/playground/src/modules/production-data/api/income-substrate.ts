/**
 * 审视指标（销售收入）API
 */
import { requestClient } from '@boe/plugin-request'
import type { IncomeSubstrateParams, IncomeSubstrateData, IncomeSubstrateResponse } from '../types'

/**
 * 获取审视指标（销售收入）数据
 * @param params 查询参数（vr 版本号）
 */
export const getIncomeSubstrate = async (
  params: IncomeSubstrateParams
): Promise<IncomeSubstrateData> => {
  const body = await requestClient.request<IncomeSubstrateResponse>(
    '/ssoAPI/api/income-substrate/calculate',
    {
      method: 'GET',
      params,
      responseReturn: 'body',
    }
  )
  return body.data
}
