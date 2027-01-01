/**
 * 业绩目标规划数据源
 * 数据与达成率口径均来自「业绩目标规划跟踪表」原型
 */

export const METRICS = ['覆盖率', '高价值应用数（个）', '行业排名'] as const

export type Metric = (typeof METRICS)[number]

export const METRIC_META: Record<
  Metric,
  { kind: 'numeric' | 'qualitative'; unit: string; label: string }
> = {
  覆盖率: { kind: 'numeric', unit: '%', label: '覆盖率' },
  '高价值应用数（个）': { kind: 'numeric', unit: '个', label: '高价值应用数' },
  行业排名: { kind: 'qualitative', unit: '名次', label: '行业排名' },
}

export const MONTHS = [
  '1月',
  '2月',
  '3月',
  '4月',
  '5月',
  '6月',
  '7月',
  '8月',
  '9月',
  '10月',
  '11月',
  '12月',
]

export const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const

export type Quarter = (typeof QUARTERS)[number]

export const QUARTER_MONTHS: Record<Quarter, number[]> = {
  Q1: [1, 2, 3],
  Q2: [4, 5, 6],
  Q3: [7, 8, 9],
  Q4: [9, 10, 11, 12],
}

export type ManagementMajor = '阶段任务' | '业务规划' | '其他'

export const MANAGEMENT_CATEGORIES: Record<ManagementMajor, string[]> = {
  阶段任务: ['CXO交办', '集团任务'],
  业务规划: ['行业动向', '业务联动', '业务提案', '需求决策'],
  其他: ['外部合作', '配合协同', '建言献策', '其他'],
}

export const MANAGEMENT_MAJORS = Object.keys(MANAGEMENT_CATEGORIES) as ManagementMajor[]

export const MANAGEMENT_DECISIONS: string[] = ['知悉', '决策']

export const MANAGEMENT_NOTE =
  '① 数量：没有可不报，只汇报重要事项，建议不超过 3 条；② 范围：非项目类事项，每个业务方向 1 页；③ 分类：大类下拉选择，分类随大类联动；④ 保密：遵循 “充分且必要” 原则，不在集体会议上披露尚处保密阶段的敏感信息，包括不限于产品定价、成本预估、供应商信息等。'

export const ATTACHMENT_HINT = '支持上传图片、PPT、excel、Word、HTML格式文件（PPT、Excel、Word需解密）'

export type MonthValues = Record<number, string>

export type MetricMonthValues = Record<Metric, MonthValues>

export type CtoLevel = 'CTO级' | '非CTO级'

export interface PlanningFile {
  name: string
  type: string
  size: number
  lastModified: number
  dataUrl: string
}

export interface PlanningDetail {
  annual: Record<Metric, string>
  quarter: Record<Metric, string[]>
  month: MetricMonthValues
}

export interface PlanningTask {
  name: string
  title: string
  desc: string
  focus: string
  cto: CtoLevel
  hidePage: boolean
  hideRows: boolean[]
  qNote: string
  files: PlanningFile[]
  detail: PlanningDetail
  annual: Record<Metric, string>
  quarter: Record<Metric, string[]>
  target: MetricMonthValues
  real: MetricMonthValues
  gap: MetricMonthValues
  plan: MetricMonthValues
  decision: string
}

export type PlanningData = Record<string, Record<string, PlanningTask>>

function seedMonths(): MonthValues {
  const row: MonthValues = {}
  for (let month = 1; month <= 12; month += 1) row[month] = ''
  return row
}

function seedMetricMonths(): MetricMonthValues {
  return Object.fromEntries(METRICS.map((metric) => [metric, seedMonths()])) as MetricMonthValues
}

function seedDetail(): PlanningDetail {
  return {
    annual: Object.fromEntries(METRICS.map((metric) => [metric, ''])) as Record<Metric, string>,
    quarter: Object.fromEntries(METRICS.map((metric) => [metric, ['', '', '', '']])) as Record<
      Metric,
      string[]
    >,
    month: seedMetricMonths(),
  }
}

function seedTask(
  name: string,
  title: string,
  desc: string,
  annual: Record<Metric, string>,
  coverage: string[],
  leads: string[],
  ranks: string[]
): PlanningTask {
  return {
    name,
    title,
    desc,
    focus: '关键应用覆盖率过半',
    cto: 'CTO级',
    hidePage: false,
    hideRows: [false, false, false],
    qNote: '',
    files: [],
    detail: seedDetail(),
    annual,
    quarter: {
      覆盖率: coverage,
      '高价值应用数（个）': leads,
      行业排名: ranks,
    },
    target: seedMetricMonths(),
    real: seedMetricMonths(),
    gap: seedMetricMonths(),
    plan: seedMetricMonths(),
    decision: '',
  }
}

export function createPlanningData(): PlanningData {
  const data: PlanningData = {
    产品中心: {
      任务一: seedTask(
        '任务一',
        '任务一：用户增长',
        '产品中心 · 用户增长目标',
        {
          覆盖率: '全年目标 ≥30%',
          '高价值应用数（个）': '全年线索 ≥5（个）',
          行业排名: '行业第一',
        },
        ['≥6%', '≥6%', '≥17%', '≥30%'],
        ['线索≥1个', '线索≥2', '线索≥3', '线索≥5'],
        ['//', '第三', '第二', '第一']
      ),
      任务二: seedTask(
        '任务二',
        '任务二：商业化变现',
        '产品中心 · 商业化目标',
        {
          覆盖率: '全年目标 ≥20%',
          '高价值应用数（个）': '全年线索 ≥4（个）',
          行业排名: '行业前三',
        },
        ['≥4%', '≥5%', '≥9%', '≥20%'],
        ['线索≥1个', '线索≥1', '线索≥2', '线索≥4'],
        ['//', '前六', '前三', '前三']
      ),
    },
    研发中心: {
      任务一: seedTask(
        '任务一',
        '任务一：核心产品迭代',
        '研发中心 · 产品交付',
        {
          覆盖率: '全年目标 ≥90%',
          '高价值应用数（个）': '全年版本 ≥12（个）',
          行业排名: '行业领先',
        },
        ['≥20%', '≥20%', '≥25%', '≥90%'],
        ['2个', '3个', '3个', '12个'],
        ['//', '良好', '领先', '领先']
      ),
      任务二: seedTask(
        '任务二',
        '任务二：技术架构升级',
        '研发中心 · 技术治理',
        {
          覆盖率: '全年目标 ≥85%',
          '高价值应用数（个）': '全年专项 ≥6（个）',
          行业排名: '行业标杆',
        },
        ['≥15%', '≥20%', '≥25%', '≥85%'],
        ['1个', '1个', '2个', '6个'],
        ['//', '达标', '标杆', '标杆']
      ),
    },
    运营中心: {
      任务一: seedTask(
        '任务一',
        '任务一：客户成功',
        '运营中心 · 客户运营',
        {
          覆盖率: '全年目标 ≥95%',
          '高价值应用数（个）': '全年客户 ≥50（个）',
          行业排名: '行业最佳',
        },
        ['≥15%', '≥20%', '≥30%', '≥95%'],
        ['8个', '10个', '12个', '50个'],
        ['//', '良好', '最佳', '最佳']
      ),
      任务二: seedTask(
        '任务二',
        '任务二：市场活动',
        '运营中心 · 品牌推广',
        {
          覆盖率: '全年目标 ≥70%',
          '高价值应用数（个）': '全年活动 ≥8（个）',
          行业排名: '行业前列',
        },
        ['≥10%', '≥15%', '≥20%', '≥70%'],
        ['1个', '2个', '2个', '8个'],
        ['//', '前五', '前三', '前三']
      ),
    },
  }

  Object.values(data).forEach((center) => {
    Object.values(center).forEach((task) => {
      task.target['覆盖率'][7] = '≥5%'
      task.target['覆盖率'][8] = '≥6%'
      task.target['覆盖率'][9] = '≥8%'
      task.target['高价值应用数（个）'][7] = '1'
      task.target['高价值应用数（个）'][8] = '2'
      task.target['高价值应用数（个）'][9] = '3'
      task.real['覆盖率'][7] = '4.2%'
      task.real['覆盖率'][8] = '4.8%'
      task.real['高价值应用数（个）'][7] = '1'
      task.real['高价值应用数（个）'][8] = '1'
      task.real['行业排名'][7] = '前八'
      task.real['行业排名'][8] = '第七'
      task.gap['覆盖率'][8] = '渠道转化低于预期'
      task.plan['覆盖率'][8] = '加大头部渠道投放'
    })
  })

  applyMultilineSample(data['产品中心']['任务一'])

  return data
}

/** 产品中心任务一：用两行、三行文案检查表格行高是否跟着长。 */
function applyMultilineSample(task: PlanningTask) {
  task.annual = {
    覆盖率: '全年目标 ≥30%\n关键应用先过半',
    '高价值应用数（个）': '全年线索 ≥5（个）\n头部客户优先落地',
    行业排名: '行业第一\n对标两家头部',
  }
  task.quarter = {
    覆盖率: ['≥6%', '≥6%', '≥17%<br>补齐华东缺口<br>按周跟踪转化', '≥30%<br>四季度集中突破'],
    '高价值应用数（个）': ['线索≥1个', '线索≥2', '线索≥3<br>含在谈 1 个', '线索≥5<br>含已立项 2 个'],
    行业排名: ['//', '第三', '第二<br>稳住不掉队', '第一<br>维持到年底'],
  }
  task.target['覆盖率'][9] = '≥8%'
  task.target['覆盖率'][10] = '≥10%<br>当月冲刺头部渠道'
  task.target['覆盖率'][11] = '≥12%<br>目标月加密拜访<br>补齐两个城市'
  task.target['覆盖率'][12] = '≥15%'
  task.target['高价值应用数（个）'][9] = '3'
  task.target['高价值应用数（个）'][10] = '4<br>新增立项 1 个'
  task.target['高价值应用数（个）'][11] = '4'
  task.target['高价值应用数（个）'][12] = '5<br>完成年度收口<br>线索转立项'
  task.target['行业排名'][10] = '第二<br>缩小与第一的差距'
  task.target['行业排名'][12] = '第一'
  task.real['覆盖率'][10] = '4.8%'
  task.real['覆盖率'][11] = '9.6%'
  task.real['高价值应用数（个）'][10] = '2'
  task.real['高价值应用数（个）'][11] = '3'
  task.real['行业排名'][10] = '第四'
  task.real['行业排名'][11] = '第三'
  task.gap['覆盖率'][10] = '渠道转化低于预期。\n华东区缺口约 2 个百分点，头部客户决策周期拉长。'
  task.plan['覆盖率'][10] = '本周补齐两家头部渠道投放。\n拆到城市负责人按周跟进。'
  task.gap['高价值应用数（个）'][10] = '立项评审排期后移，10 月只落地 2 个。'
  task.plan['高价值应用数（个）'][10] = '把已过会的 1 个提前到本月立项。\n同步催办两家客户的预算确认。'
  task.gap['行业排名'][10] = '竞品在华东连签两单，名次暂落在第四。'
  task.plan['行业排名'][10] =
    '锁定两家摇摆客户。\n11 月目标月前完成签约。\n每周复盘与第一名的差距。'
}

export function isNumericMetric(metric: Metric) {
  return METRIC_META[metric].kind === 'numeric'
}

/** 9 月同时出现在 Q3 与 Q4，按原型顺序先命中 Q3。 */
export function quarterOfForward(month: number): Quarter {
  for (const quarter of QUARTERS) {
    if (QUARTER_MONTHS[quarter].includes(month)) return quarter
  }
  return 'Q4'
}

export function nextMeetingMonth(month: number) {
  return month === 12 ? 1 : month + 1
}

/**
 * 只展示当前选中季度的月份。
 * 看的是 N+1 所在季度，且 N 为 3、6、9、12 月时，前插 N，这一季显示 4 个月。
 */
export function displayMonths(quarter: Quarter, meetMonth: number) {
  const focusQuarter = quarterOfForward(nextMeetingMonth(meetMonth))
  if (quarter === focusQuarter && meetMonth % 3 === 0) {
    return [0, 1, 2, 3].map((offset) => {
      const value = meetMonth + offset
      return value > 12 ? value - 12 : value
    })
  }
  return [...QUARTER_MONTHS[quarter]]
}

export function extractNumber(value: string) {
  if (!value) return null
  const plain = String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/,/g, '')
  const match = plain.match(/-?\d+(\.\d+)?/)
  return match ? Number.parseFloat(match[0]) : null
}

export function sumReal(task: PlanningTask, metric: Metric, upto: number) {
  if (!isNumericMetric(metric)) return null
  let sum = 0
  let hit = false
  for (let month = 1; month <= upto; month += 1) {
    const value = extractNumber(task.real[metric][month])
    if (value != null) {
      sum += value
      hit = true
    }
  }
  return hit ? sum : null
}

/** 当月达成率 = 当月实绩 / 当月目标 */
export function monthRate(task: PlanningTask, metric: Metric, month: number) {
  if (!isNumericMetric(metric)) return ''
  const real = extractNumber(task.real[metric][month])
  const target = extractNumber(task.target[metric][month])
  if (real == null || target == null || target <= 0) return ''
  return `${Math.round((real / target) * 100)}%`
}

/** 累计达成率 = 累计实绩 / 年度目标 */
export function cumulativeRate(task: PlanningTask, metric: Metric, month: number) {
  if (!isNumericMetric(metric)) return ''
  const cumulative = sumReal(task, metric, month)
  const annual = extractNumber(task.annual[metric])
  if (cumulative == null || annual == null || annual <= 0) return ''
  return `${Math.round((cumulative / annual) * 100)}%`
}

export function cumulativeText(task: PlanningTask, metric: Metric, month: number) {
  const cumulative = sumReal(task, metric, month)
  return cumulative == null ? '' : String(Math.round(cumulative * 10) / 10)
}
