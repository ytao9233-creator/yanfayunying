export type MonthValues = number[]
export type CostKey = 'eff' | 'qual' | 'down' | 'hro' | 'other'

export interface FillDraft {
  hasValue: boolean
  revenue: MonthValues
  cost: Record<CostKey, MonthValues>
  innovation: Record<string, number>
  texts: { strategy: string; market: string; risk: string }
  updatedAt?: string
}

export const COST_ROWS: { key: CostKey; label: string }[] = [
  { key: 'eff', label: '效率提升' },
  { key: 'qual', label: '质量改善' },
  { key: 'down', label: '成本下降' },
  { key: 'hro', label: '人效提升' },
  { key: 'other', label: '其他' },
]

export const INNOVATION_ROWS = [
  { key: 'patNum', label: '专利数量' },
  { key: 'patQual', label: '专利质量' },
  { key: 'soft', label: '软著' },
  { key: 'paper', label: '论文' },
  { key: 'std', label: '标准' },
  { key: 'award', label: '奖项' },
]

export function emptyMonths(): MonthValues {
  return Array.from({ length: 12 }, () => 0)
}

export function emptyFillDraft(): FillDraft {
  return {
    hasValue: true,
    revenue: emptyMonths(),
    cost: { eff: emptyMonths(), qual: emptyMonths(), down: emptyMonths(), hro: emptyMonths(), other: emptyMonths() },
    innovation: Object.fromEntries(INNOVATION_ROWS.map(row => [row.key, 0])),
    texts: { strategy: '', market: '', risk: '' },
  }
}

export function sumMonths(values: MonthValues, onlyMonths?: Set<number>) {
  return values.reduce((total, value, index) => (onlyMonths && !onlyMonths.has(index) ? total : total + (Number(value) || 0)), 0)
}
