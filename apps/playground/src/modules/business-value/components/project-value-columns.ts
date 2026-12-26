export interface ProjectValueRow {
  id: number
  name: string
  code: string
  organization: string
  direction: string
  detail: string
  field: string
  subdivision: string
  pm: string
  start: string | undefined
  end: string | undefined
  lifecycle: string | undefined
  period: string
  reporter: string | undefined
  reportedRevenue?: number
  reportedSavings?: number
  approvedRevenue?: number
  approvedSavings?: number
  status: string
}

export const projectValueColumns: { key: keyof ProjectValueRow; label: string; amount?: boolean }[] = [
  { key: 'name', label: '项目名称' },
  { key: 'organization', label: '落地组织' },
  { key: 'direction', label: 'AI+方向' },
  { key: 'detail', label: 'AI+细分方向' },
  { key: 'field', label: '业务领域' },
  { key: 'subdivision', label: '业务细分领域' },
  { key: 'pm', label: 'PM' },
  { key: 'start', label: '立项时间' },
  { key: 'end', label: '结项时间' },
  { key: 'lifecycle', label: '项目状态' },
  { key: 'period', label: '填报周期' },
  { key: 'reporter', label: '填报人' },
  { key: 'reportedRevenue', label: '填报价值–营收支撑', amount: true },
  { key: 'reportedSavings', label: '填报价值–降本增效', amount: true },
  { key: 'approvedRevenue', label: '审核价值–营收支撑', amount: true },
  { key: 'approvedSavings', label: '审核价值–降本增效', amount: true },
  { key: 'status', label: '状态' },
]

const amountFormatter = new Intl.NumberFormat('zh-CN')

export function displayProjectValue(value: string | number | undefined) {
  if (typeof value === 'number') return amountFormatter.format(value)
  return value || '—'
}
