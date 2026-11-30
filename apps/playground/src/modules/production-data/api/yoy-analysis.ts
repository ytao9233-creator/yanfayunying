/**
 * 同比分析报表 API
 */
import { requestClient } from '@boe/plugin-request'
import type { YoyParams, YoyAnalysisData, YoyResponse } from '../types'

/**
 * 获取同比分析数据
 * @param params 查询参数
 */
export const getYoyAnalysis = async (params: YoyParams): Promise<YoyAnalysisData> => {
  const body = await requestClient.request<YoyResponse>('/ssoAPI/api/yoy/calculate', {
    method: 'POST',
    data: params,
    responseReturn: 'body',
  })
  return body.data
}
