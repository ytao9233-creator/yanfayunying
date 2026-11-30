/**
 * 基板数据生成 API
 */
import { requestClient } from '@boe/plugin-request'
import type { FactoryBenchmarkDto } from '../types'

/**
 * 查询草稿中可用的年月列表
 */
export const getMonthOptions = async (): Promise<string[]> => {
  const res = await requestClient.request<{ code: number; msg: string; data: string[] }>(
    '/ssoAPI/api/m0-p0-edit/month-options',
    {
      method: 'GET',
      responseReturn: 'body',
    }
  )
  return res.data || []
}

/**
 * 查询所有销售计划版本号（下拉搜索用）
 */
export const getSalesPlnVrOptions = async (): Promise<string[]> => {
  const res = await requestClient.request<{ code: number; msg: string; data: string[] }>(
    '/ssoAPI/api/substrate/sales-pln-vr-options',
    {
      method: 'GET',
      responseReturn: 'body',
    }
  )
  return res.data || []
}

/**
 * 查询M0P0正式版中的M0销售计划版本号（下拉搜索用）
 */
export const getM0PublishedVrOptions = async (): Promise<string[]> => {
  const res = await requestClient.request<{ code: number; msg: string; data: string[] }>(
    '/ssoAPI/api/substrate/m0-published-vr-options',
    {
      method: 'GET',
      responseReturn: 'body',
    }
  )
  return res.data || []
}

/**
 * 查询所有业绩A1版本号（下拉搜索用）
 */
export const getBakVrOptions = async (): Promise<string[]> => {
  const res = await requestClient.request<{ code: number; msg: string; data: string[] }>(
    '/ssoAPI/api/substrate/bak-vr-options',
    {
      method: 'GET',
      responseReturn: 'body',
    }
  )
  return res.data || []
}

/**
 * 生成SBU-产线别基板数据
 * 实绩版本由计划版本自动推导，年月由计划版本自动查询
 * @param salesPlnVr 计划版本号
 * @param mode       生成模式：overwrite-覆盖，incremental-增量
 */
export const generateSbu = async (
  salesPlnVr: string,
  mode: string = 'overwrite'
): Promise<FactoryBenchmarkDto[]> => {
  const res = await requestClient.request<{
    code: number
    message: string
    data: FactoryBenchmarkDto[]
  }>('/ssoAPI/api/substrate/generate-sbu', {
    method: 'POST',
    params: { salesPlnVr, mode },
    responseReturn: 'body',
  })
  if (res.code !== 200) {
    throw new Error(res.message)
  }
  return res.data || []
}

/**
 * 生成SBU-客户维度基板数据
 * 实绩版本由计划版本自动推导，年月由计划版本自动查询
 * @param salesPlnVr 计划版本号
 * @param mode       生成模式：overwrite-覆盖，incremental-增量
 */
export const generateCust = async (
  salesPlnVr: string,
  mode: string = 'overwrite'
): Promise<FactoryBenchmarkDto[]> => {
  const res = await requestClient.request<{
    code: number
    message: string
    data: FactoryBenchmarkDto[]
  }>('/ssoAPI/api/substrate/generate-cust', {
    method: 'POST',
    params: { salesPlnVr, mode },
    responseReturn: 'body',
  })
  if (res.code !== 200) {
    throw new Error(res.message)
  }
  return res.data || []
}

/**
 * 查询最新业绩A1版本号
 */
export const getLatestBakVr = async (): Promise<string> => {
  const res = await requestClient.request<{ code: number; msg: string; data: string }>(
    '/ssoAPI/api/inventory/latest-bak-vr',
    {
      method: 'GET',
      responseReturn: 'body',
    }
  )
  return res.data || ''
}

/**
 * 生成库存月底数据（自动计算，无需传参）
 * @returns 入库记录数
 */
export const generateInventory = async (): Promise<number> => {
  const res = await requestClient.request<{ code: number; msg: string; data: number }>(
    '/ssoAPI/api/inventory/generate',
    {
      method: 'POST',
      responseReturn: 'body',
    }
  )
  return res.data || 0
}

/**
 * 初始化历史实绩基板数据
 * 遍历所有A1版本，将历史实绩数据批量计算入库
 * @param mode 生成模式：overwrite-覆盖，incremental-增量
 * @returns 入库总条数
 */
export const initHistoricalActual = async (mode: string = 'overwrite'): Promise<number> => {
  const res = await requestClient.request<{
    code: number
    message: string
    data: number
  }>('/ssoAPI/api/substrate/init-historical', {
    method: 'POST',
    params: { mode },
    responseReturn: 'body',
  })
  if (res.code !== 200) {
    throw new Error(res.message)
  }
  return res.data || 0
}
