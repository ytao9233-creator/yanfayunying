/**
 * 环比分析报表 API
 */
import { requestClient } from '@boe/plugin-request'
import type { QoqParams, QoqAnalysisData, QoqResponse } from '../types'

/**
 * 获取环比分析数据
 * @param params 查询参数
 */
export const getQoqAnalysis = async (params: QoqParams): Promise<QoqAnalysisData> => {
  const body = await requestClient.request<QoqResponse>('/ssoAPI/api/qoq/calculate', {
    method: 'POST',
    data: params,
    responseReturn: 'body',
  })
  return body.data
}
