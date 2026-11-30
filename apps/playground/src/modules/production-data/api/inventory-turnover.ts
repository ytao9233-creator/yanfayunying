/**
 * 库存周转天数 API
 */
import { requestClient } from '@boe/plugin-request'
import { exportExcel } from '../../common/utils/file'
import type {
  InventoryTurnoverParams,
  InventoryTurnoverResponse,
  InventoryTurnoverQueryResponse,
} from '../types'

/**
 * 查询库存周转天数数据
 */
export const getInventoryTurnover = async (
  params: InventoryTurnoverParams
): Promise<InventoryTurnoverResponse> => {
  const res = await requestClient.request<InventoryTurnoverQueryResponse>(
    '/ssoAPI/api/inventory-turnover/query',
    {
      method: 'GET',
      params,
      responseReturn: 'body',
    }
  )
  return res.data
}

/**
 * 导出库存周转天数数据
 */
export const exportInventoryTurnover = async (
  params: Omit<InventoryTurnoverParams, 'pageNum' | 'pageSize'>,
  filename: string
): Promise<void> => {
  await exportExcel('/ssoAPI/api/inventory-turnover/export', params, filename)
}
