/**
 * M0_P0 数据底仓编辑表 API
 */

import { requestClient } from '@boe/plugin-request'
import type {
  M0P0EditResponse,
  M0P0SaveRequest,
  M0P0PublishRequest,
  M0P0VersionVO,
  M0P0FilterOptionsResponse,
  M0P0EditSummaryRow,
} from '../types'

/**
 * 查询草稿数据（分页+筛选）
 */
export const getDraft = async (
  pageNum?: number,
  pageSize?: number,
  sbu?: string,
  companyDesc?: string,
  cstDesc?: string
): Promise<M0P0EditResponse> => {
  const res = await requestClient.request<{ code: number; msg: string; data: M0P0EditResponse }>(
    '/ssoAPI/api/m0-p0-edit/draft',
    {
      method: 'GET',
      params: { pageNum, pageSize, sbu, companyDesc, cstDesc },
      responseReturn: 'body',
    }
  )
  return res.data
}

/**
 * 从 SOP 源表初始化草稿
 * @param sourceVr 源表版本号（可选，不传则后端拉取最新 SOP 版本）
 */
export const initFromSop = async (sourceVr?: string): Promise<void> => {
  await requestClient.request('/ssoAPI/api/m0-p0-edit/init', {
    method: 'POST',
    params: sourceVr ? { sourceVr } : undefined,
    responseReturn: 'body',
  })
}

/**
 * 保存草稿（更新 obj_qty）
 */
export const saveDraft = async (data: M0P0SaveRequest): Promise<void> => {
  await requestClient.request('/ssoAPI/api/m0-p0-edit/save', {
    method: 'POST',
    data,
    responseReturn: 'body',
  })
}

/**
 * 发版（草稿→正式版）
 */
export const publish = async (data: M0P0PublishRequest): Promise<void> => {
  await requestClient.request('/ssoAPI/api/m0-p0-edit/publish', {
    method: 'POST',
    data,
    responseReturn: 'body',
  })
}

/**
 * 查询所有正式版本列表
 */
export const getVersions = async (): Promise<M0P0VersionVO[]> => {
  const res = await requestClient.request<{ code: number; msg: string; data: M0P0VersionVO[] }>(
    '/ssoAPI/api/m0-p0-edit/versions',
    {
      method: 'GET',
      responseReturn: 'body',
    }
  )
  return res.data || []
}

/**
 * 查询指定正式版本数据（分页+筛选）
 */
export const getVersionByNo = async (
  vrNo: string,
  pageNum?: number,
  pageSize?: number,
  sbu?: string,
  companyDesc?: string,
  cstDesc?: string
): Promise<M0P0EditResponse> => {
  const res = await requestClient.request<{ code: number; msg: string; data: M0P0EditResponse }>(
    `/ssoAPI/api/m0-p0-edit/version/${vrNo}`,
    {
      method: 'GET',
      params: { pageNum, pageSize, sbu, companyDesc, cstDesc },
      responseReturn: 'body',
    }
  )
  return res.data
}

/**
 * 查询草稿中可用的筛选下拉选项
 */
export const getFilterOptions = async (): Promise<M0P0FilterOptionsResponse> => {
  const res = await requestClient.request<{
    code: number
    msg: string
    data: M0P0FilterOptionsResponse
  }>('/ssoAPI/api/m0-p0-edit/filter-options', {
    method: 'GET',
    responseReturn: 'body',
  })
  return res.data
}

/**
 * 查询草稿分组汇总数据（按16个维度字段+dn_month分组，SUM obj_qty）
 */
export const getDraftSummary = async (
  sbu?: string,
  companyDesc?: string,
  cstDesc?: string,
  editVrNo?: string,
  salesPlnVr?: string
): Promise<M0P0EditSummaryRow[]> => {
  const res = await requestClient.request<{
    code: number
    msg: string
    data: M0P0EditSummaryRow[]
  }>('/ssoAPI/api/m0-p0-edit/draft-summary', {
    method: 'GET',
    params: { sbu, companyDesc, cstDesc, editVrNo, salesPlnVr },
    responseReturn: 'body',
  })
  return res.data || []
}

/**
 * 查询正式版分组汇总数据
 */
export const getPublishedSummary = async (
  vrNo: string,
  sbu?: string,
  companyDesc?: string,
  cstDesc?: string,
  editVrNo?: string,
  salesPlnVr?: string
): Promise<M0P0EditSummaryRow[]> => {
  const res = await requestClient.request<{
    code: number
    msg: string
    data: M0P0EditSummaryRow[]
  }>(`/ssoAPI/api/m0-p0-edit/published-summary/${vrNo}`, {
    method: 'GET',
    params: { sbu, companyDesc, cstDesc, editVrNo, salesPlnVr },
    responseReturn: 'body',
  })
  return res.data || []
}
