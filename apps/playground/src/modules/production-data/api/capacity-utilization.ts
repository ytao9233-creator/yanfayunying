/**
 * 稼动率报表 API
 */
import { requestClient } from '@boe/plugin-request'
import type {
  CapacityUtilParams,
  CapacityUtilResponse,
  CapacityUtilRow,
  CapacityUtilCell,
  CapacityUtilGroup,
} from '../types'

/** 接口原始行数据 */
interface RawLineData {
  lineName: string
  factoryGroup: string
  capacityUtilRateMap: Record<string, string>
  capaAIMap: Record<string, string>
  enPmMap: Record<string, string>
  aiMap: Record<string, string>
}

/** 接口原始返回结构 */
interface RawCapacityUtilResponse {
  version: string
  months: string[]
  lineDataList: RawLineData[]
  groupData: Record<string, RawLineData[]>
}

/**
 * 将接口原始数据转换为前端使用的 rows + groups 结构
 */
function transformRawData(raw: RawCapacityUtilResponse): CapacityUtilResponse {
  const months = raw.months || []

  const rows: CapacityUtilRow[] = (raw.lineDataList || []).map((line) => {
    const cells: Record<string, CapacityUtilCell> = {}
    for (const month of months) {
      cells[month] = {
        capacityUtilRate: line.capacityUtilRateMap?.[month] ?? '',
        capaAI: line.capaAIMap?.[month] ?? '',
        enPm: line.enPmMap?.[month] ?? '',
        ai: line.aiMap?.[month] ?? '',
        output: '',
      }
    }
    return {
      lineName: line.lineName,
      factoryGroup: line.factoryGroup,
      cells,
    }
  })

  const groups: CapacityUtilGroup[] = []
  if (raw.groupData) {
    for (const [groupName, lines] of Object.entries(raw.groupData)) {
      groups.push({
        groupName,
        lines: (lines || []).map((l) => l.lineName),
      })
    }
  }

  return {
    version: raw.version,
    months,
    rows,
    groups,
  }
}

/**
 * 获取稼动率报表数据
 * @param params 查询参数（version 版本号）
 */
export const getCapacityUtilization = async (
  params: CapacityUtilParams
): Promise<CapacityUtilResponse> => {
  const raw = await requestClient.request<RawCapacityUtilResponse>(
    '/ssoAPI/api/v1/sso/capacity-utilization',
    {
      method: 'GET',
      params,
      responseReturn: 'body',
    }
  )
  return transformRawData(raw)
}

/**
 * 获取最新5个版本号
 */
export const getCapacityVersions = async (): Promise<string[]> => {
  return await requestClient.request<string[]>('/ssoAPI/api/v1/sso/capacity-utilization/versions', {
    method: 'GET',
    responseReturn: 'body',
  })
}
