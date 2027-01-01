/**
 * 业务价值的派生数据源。
 *
 * 2026 年 Q3 继续沿用原型里的锚点值，保证既有截图不被改数；
 * 其他项目 / 周期按「项目名 + 年份」做确定性派生：
 * 同一个项目无论渲染多少次、刷新多少遍，算出来的数字都一致，
 * 接入真实接口后，把这里的函数整体替换成请求即可，调用方不用改。
 */

export interface PeriodValue {
  revenue: number
  savings: number
}

export interface MonthlySeries {
  revenue: number[]
  savings: number[]
}

export interface ValueSystem {
  name: string
  /** 上线时间，形如 2026-05 */
  start: string
  /** 上线至今的月数 */
  duration: number
}

interface Anchor extends PeriodValue {
  approvedRevenue: number
  approvedSavings: number
}

/** 原型 Q3 锚点：既有的填报 / 审核数值，保持原样 */
const anchors: Record<string, Anchor> = {
  智慧园区能耗管理平台: { revenue: 128, savings: 79, approvedRevenue: 120, approvedSavings: 74 },
  '产线质检 AI 升级': { revenue: 86, savings: 53, approvedRevenue: 81, approvedSavings: 50 },
  城市交通信号优化: { revenue: 205, savings: 127, approvedRevenue: 193, approvedSavings: 119 },
  医院智慧后勤平台: { revenue: 74, savings: 46, approvedRevenue: 70, approvedSavings: 43 },
  零售会员数据中台: { revenue: 56, savings: 35, approvedRevenue: 53, approvedSavings: 33 },
}

/** 月度权重：项目价值随交付推进逐月爬坡，年末放量最大 */
const monthWeights = [0.58, 0.66, 0.74, 0.84, 0.92, 0.98, 1.06, 1.12, 1.2, 1.28, 1.36, 1.44]

/** 降本增效的五个细分维度，权重之和为 1 */
export const costDimensions = [
  { key: 'efficiency', label: '效率提升', weight: 0.34 },
  { key: 'quality', label: '质量改善', weight: 0.26 },
  { key: 'costDown', label: '成本下降', weight: 0.22 },
  { key: 'labor', label: '人效提升', weight: 0.12 },
  { key: 'other', label: '其他', weight: 0.06 },
] as const

/** 创新价值的六个计量项，单位统一为「个」 */
export const innovationItems = [
  { key: 'patent', label: '专利数量' },
  { key: 'patentQuality', label: '专利质量' },
  { key: 'software', label: '软著' },
  { key: 'paper', label: '论文' },
  { key: 'standard', label: '标准' },
  { key: 'award', label: '奖项' },
] as const

const systemDefaults = ['核心业务系统', '数据中台']

function round2(value: number) {
  return Math.round(value * 100) / 100
}

function sum(values: number[]) {
  return round2(values.reduce((total, value) => total + value, 0))
}

/** FNV-1a：把项目名折叠成一个稳定的整数种子 */
function hashText(text: string) {
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** mulberry32：同一种子产出同一条随机序列 */
function seeded(seed: number) {
  let state = seed || 1
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let step = Math.imul(state ^ (state >>> 15), 1 | state)
    step = (step + Math.imul(step ^ (step >>> 7), 61 | step)) ^ step
    return ((step ^ (step >>> 14)) >>> 0) / 4294967296
  }
}

/** 项目年度营收支撑基数与降本增效比例 */
function annualBase(name: string) {
  const seed = hashText(name)
  return {
    revenue: 320 + (seed % 28) * 24,
    ratio: 0.58 + ((seed >>> 8) % 9) / 100,
  }
}

function yearOf(period: string) {
  return Number(period.match(/^\d{4}/)?.[0]) || 2026
}

function quarterOf(period: string) {
  return Number(period.match(/Q([1-4])$/)?.[1]) || 4
}

function startYearOf(start?: string) {
  return Number(start?.slice(0, 4)) || 2026
}

function startMonthOf(start?: string) {
  return Number(start?.slice(5, 7)) || 1
}

/**
 * 让季度合计精确等于锚点。
 * 先把整年按同一比例缩放（保持月度曲线平滑），再让季度最后一格吸收四舍五入的差额。
 */
function applyAnchor(values: number[], target: number, from: number) {
  const quarter = [6, 7, 8]
  const raw = quarter.reduce((total, index) => total + values[index], 0)
  if (raw <= 0) return
  const factor = target / raw
  for (let index = from; index < values.length; index += 1) values[index] *= factor
  const head = round2(values[6]) + round2(values[7])
  values[6] = round2(values[6])
  values[7] = round2(values[7])
  values[8] = round2(target - head)
}

/** 单个年度的 12 个月序列；立项之前和立项当月之前都为 0 */
function seriesFor(name: string, year: number, start?: string): MonthlySeries {
  const revenue = monthWeights.map(() => 0)
  const savings = monthWeights.map(() => 0)
  const startYear = startYearOf(start)
  if (year < startYear) return { revenue, savings }

  const base = annualBase(name)
  const random = seeded(hashText(`${name}#${year}`))
  const weights = monthWeights.map(weight => weight * (0.86 + random() * 0.28))
  const from = year === startYear ? startMonthOf(start) - 1 : 0
  const active = weights.slice(from).reduce((total, weight) => total + weight, 0) || 1
  // 越早的年份规模越小，形成逐年增长的走势
  const growth = 1 - (2026 - year) * 0.22

  weights.forEach((weight, index) => {
    if (index < from) return
    revenue[index] = (base.revenue * growth * weight) / active
    savings[index] = (base.revenue * base.ratio * growth * weight) / active
  })

  const anchor = year === 2026 ? anchors[name] : undefined
  if (anchor && from <= 6) {
    applyAnchor(revenue, anchor.revenue, from)
    applyAnchor(savings, anchor.savings, from)
  }

  return { revenue: revenue.map(round2), savings: savings.map(round2) }
}

/** 某年度的完整月序列，供详情页的年度页签使用 */
export function monthlySeries(name: string, year: number, start?: string): MonthlySeries {
  return seriesFor(name, year, start)
}

/** 某个填报周期的营收支撑 / 降本增效合计 */
export function periodValue(name: string, period: string, start?: string): PeriodValue {
  const series = seriesFor(name, yearOf(period), start)
  const from = (quarterOf(period) - 1) * 3
  return {
    revenue: sum(series.revenue.slice(from, from + 3)),
    savings: sum(series.savings.slice(from, from + 3)),
  }
}

/** 当年 1 月至填报季度末的累计值 */
export function yearToDateValue(name: string, period: string, start?: string): PeriodValue {
  const series = seriesFor(name, yearOf(period), start)
  const end = quarterOf(period) * 3
  return {
    revenue: sum(series.revenue.slice(0, end)),
    savings: sum(series.savings.slice(0, end)),
  }
}

/** 立项年份至填报季度末的累计值；立项当年即填报年时与「当年」相等 */
export function cumulativeValue(name: string, period: string, start?: string): PeriodValue {
  const year = yearOf(period)
  const quarter = quarterOf(period)
  const startYear = startYearOf(start)
  const result: PeriodValue = { revenue: 0, savings: 0 }
  for (let current = Math.min(startYear, year); current <= year; current += 1) {
    const series = seriesFor(name, current, start)
    const end = current === year ? quarter * 3 : 12
    result.revenue += sum(series.revenue.slice(0, end))
    result.savings += sum(series.savings.slice(0, end))
  }
  return { revenue: round2(result.revenue), savings: round2(result.savings) }
}

/** 审核确认值：除原型锚点外，按填报值的 94% 认定 */
export function approvedValue(name: string, period: string, start?: string): PeriodValue {
  const anchor = yearOf(period) === 2026 && quarterOf(period) === 3 ? anchors[name] : undefined
  if (anchor) return { revenue: anchor.approvedRevenue, savings: anchor.approvedSavings }
  const reported = periodValue(name, period, start)
  return { revenue: round2(reported.revenue * 0.94), savings: round2(reported.savings * 0.94) }
}

/** 降本增效按五个维度拆分，每列之和还原该月的降本增效总额 */
export function costSeries(name: string, year: number, start?: string) {
  const totals = seriesFor(name, year, start).savings
  return costDimensions.map((dimension, order) => ({
    key: dimension.key,
    label: dimension.label,
    months: totals.map(total => {
      if (order === costDimensions.length - 1) {
        const head = costDimensions
          .slice(0, -1)
          .reduce((acc, item) => acc + round2(total * item.weight), 0)
        return round2(Math.max(total - head, 0))
      }
      return round2(total * dimension.weight)
    }),
  }))
}

/** 系统信息：默认两个系统，上线时间从立项月往后每两个月上一个 */
export function systemsOf(start?: string, period?: string): ValueSystem[] {
  const startYear = startYearOf(start)
  const startMonth = startMonthOf(start)
  const reference = period ? yearOf(period) * 12 + quarterOf(period) * 3 - 1 : 2026 * 12 + 11
  return systemDefaults.map((name, index) => {
    const offset = startMonth - 1 + index * 2
    const year = startYear + Math.floor(offset / 12)
    const month = (offset % 12) + 1
    const duration = reference - (year * 12 + month - 1) + 1
    return {
      name,
      start: `${year}-${String(month).padStart(2, '0')}`,
      duration: Math.max(duration, 0),
    }
  })
}

/** 创新价值的六项数量，单位个 */
export function innovationValue(name: string, period: string) {
  const random = seeded(hashText(`${name}#innovation#${period}`))
  return innovationItems.map(item => ({
    key: item.key,
    label: item.label,
    count: Math.floor(random() * 7) + (item.key === 'patent' ? 1 : 0),
  }))
}
