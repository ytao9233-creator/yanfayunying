/**
 * 价值计算弹窗的数据与公式引擎，对齐原型（value-dashboard）口径：
 * - 营收支撑：按系统录入明细行，金额合计（元 → 万元）作为当月填报值
 * - 降本增效：按系统挑选维度公式 / 自定义公式，内联填参数后按原型公式算万元
 */

export type CalcDimKey = 'revenue' | 'eff' | 'qual' | 'down' | 'hro' | 'oerev'

export interface CalcField {
  k: string
  label: string
  unit: string
  def: string
}

export interface CalcItem {
  k: string
  name: string
  sub: string
  dim: CalcDimKey
  calc: string
  /** 公式行：`{field}` 占位符渲染为内联输入框 */
  row: string
  example: string
  fields: CalcField[]
}

export const CALC_DIM_LABEL: Record<string, string> = {
  revenue: '营收支撑',
  eff: '效率提升',
  qual: '质量改善',
  down: '成本下降',
  hro: '人效提升',
  oerev: '其他',
}

export const CALC_ITEMS: CalcItem[] = [
  {
    k: 'cap', name: '产能提升', sub: 'Idle率、Down机率等', dim: 'eff', calc: 'cap',
    row: 'Σ 满产月份 {times} 次 × 产能提升比率 {rate} % × 瓶颈满产满量 {vol} Ksh × 综合良率 {yield} % × 产品边效 {price} ¥/sh − 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '0.96% × 120Ksh × 良率 96% × 产品边效 ¥383/sh ≈ 42.24W',
    fields: [
      { k: 'times', label: '一年满产月份次数', unit: '次', def: '1' },
      { k: 'rate', label: '产能提升比率', unit: '%', def: '0.96' },
      { k: 'vol', label: '瓶颈满产满量', unit: 'Ksh', def: '120' },
      { k: 'yield', label: '综合良率', unit: '%', def: '96' },
      { k: 'price', label: '产品边效', unit: '¥/sh', def: '383' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'yieldFull', name: '良率提升', sub: '满产 · 产成品', dim: 'qual', calc: 'yield',
    row: '（核算期间物量 {vol} Ksh × 改善良率差值 {diff} % × 等级差价 {price} ¥/sh）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '50Ksh × 5% × ¥300 = 75W',
    fields: [
      { k: 'vol', label: '核算期间物量', unit: 'Ksh', def: '50' },
      { k: 'diff', label: '改善良率差值', unit: '%', def: '5' },
      { k: 'price', label: '等级差价', unit: '¥/sh', def: '300' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'yieldUnfullProd', name: '良率提升', sub: '不满产 · 产成品', dim: 'qual', calc: 'yield',
    row: '（核算期间物量 {vol} Ksh × 改善良率差值 {diff} % × 等级差价 {price} ¥/sh）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '50Ksh × 5% × ¥300 = 75W',
    fields: [
      { k: 'vol', label: '核算期间物量', unit: 'Ksh', def: '50' },
      { k: 'diff', label: '改善良率差值', unit: '%', def: '5' },
      { k: 'price', label: '等级差价', unit: '¥/sh', def: '300' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'yieldUnfullHalf', name: '良率提升', sub: '不满产 · 半成品', dim: 'qual', calc: 'yieldHalf',
    row: '（核算期间不良物量 {vol} Ksh × 改善良率差值 {diff} % × 后段生产良率 {yield} % × 半成品BOM {bom} ¥/sh）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '50Ksh × 5% × 95% × ¥300 ≈ 71.3W',
    fields: [
      { k: 'vol', label: '核算期间不良物量', unit: 'Ksh', def: '50' },
      { k: 'diff', label: '改善良率差值', unit: '%', def: '5' },
      { k: 'yield', label: '后段生产良率', unit: '%', def: '95' },
      { k: 'bom', label: '半成品BOM', unit: '¥/sh', def: '300' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'detectProd', name: '检出率提升', sub: '产成品', dim: 'qual', calc: 'detectProd',
    row: '（核算期间检测量 {qty} sh × 改善检出率差值 {diff} % ×（单片运费金额 {freight} ¥ + sorting单耗 {sort} ¥））− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '7000sh × 0.1% ×（¥500 + ¥500）= 7,000 元',
    fields: [
      { k: 'qty', label: '核算期间检测量', unit: 'sh', def: '7000' },
      { k: 'diff', label: '改善检出率差值', unit: '%', def: '0.1' },
      { k: 'freight', label: '单片运费金额', unit: '¥/片', def: '500' },
      { k: 'sort', label: 'sorting单耗', unit: '¥/片', def: '500' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'detectHalf', name: '检出率提升', sub: '半成品', dim: 'qual', calc: 'detectHalf',
    row: '（核算期间检测量 {qty} sh × 改善检出率差值 {diff} % × 后段产品生产BOM {bom} ¥/sh）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '7000sh × 0.1% × ¥10,000 = 7W',
    fields: [
      { k: 'qty', label: '核算期间检测量', unit: 'sh', def: '7000' },
      { k: 'diff', label: '改善检出率差值', unit: '%', def: '0.1' },
      { k: 'bom', label: '后段产品生产BOM', unit: '¥/sh', def: '10000' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'repairFull', name: '维修率提升', sub: '满产 · 产成品', dim: 'qual', calc: 'repair',
    row: '（核算期间不良物量 {vol} Ksh × 维修率提升差值 {r1} % × 维修成功率提升差值 {r2} % × 等级差价 {price} ¥/sh）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '5Ksh × 20% × 10% × ¥1,000 ≈ 10W',
    fields: [
      { k: 'vol', label: '核算期间不良物量', unit: 'Ksh', def: '5' },
      { k: 'r1', label: '维修率提升差值', unit: '%', def: '20' },
      { k: 'r2', label: '维修成功率提升差值', unit: '%', def: '10' },
      { k: 'price', label: '等级差价', unit: '¥/sh', def: '1000' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'repairUnfullProd', name: '维修率提升', sub: '不满产 · 产成品', dim: 'qual', calc: 'repair',
    row: '（核算期间不良物量 {vol} Ksh × 维修率提升差值 {r1} % × 维修成功率提升差值 {r2} % × 等级差价 {price} ¥/sh）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '5Ksh × 20% × 10% × ¥300 ≈ 3W',
    fields: [
      { k: 'vol', label: '核算期间不良物量', unit: 'Ksh', def: '5' },
      { k: 'r1', label: '维修率提升差值', unit: '%', def: '20' },
      { k: 'r2', label: '维修成功率提升差值', unit: '%', def: '10' },
      { k: 'price', label: '等级差价', unit: '¥/sh', def: '300' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'repairUnfullHalf', name: '维修率提升', sub: '不满产 · 半成品', dim: 'qual', calc: 'repairHalf',
    row: '（核算期间不良物量 {vol} Ksh × 维修率提升差值 {r1} % × 维修成功率提升差值 {r2} % × 后段生产良率 {yield} % × 半成品BOM {bom} ¥/sh）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '5Ksh × 20% × 10% × 95% × ¥5,000 ≈ 47.5W',
    fields: [
      { k: 'vol', label: '核算期间不良物量', unit: 'Ksh', def: '5' },
      { k: 'r1', label: '维修率提升差值', unit: '%', def: '20' },
      { k: 'r2', label: '维修成功率提升差值', unit: '%', def: '10' },
      { k: 'yield', label: '后段生产良率', unit: '%', def: '95' },
      { k: 'bom', label: '半成品BOM', unit: '¥/sh', def: '5000' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'risk', name: '风险控制能力提升', sub: '特异性不良降低', dim: 'qual', calc: 'risk',
    row: 'Σ（本次特异不良率 {rate} % × 提效天数 {days} 天 × 天物量 {qty} sh × 后段产品生产BOM {bom} ¥/sh）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '1% × 10 天 × 200sh × ¥1,000 = 20W',
    fields: [
      { k: 'rate', label: '本次特异不良率', unit: '%', def: '1' },
      { k: 'days', label: '提效天数', unit: '天', def: '10' },
      { k: 'qty', label: '天物量', unit: 'sh', def: '200' },
      { k: 'bom', label: '后段产品生产BOM', unit: '¥/sh', def: '1000' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'revIncr', name: '增量收入', sub: '存量客户', dim: 'revenue', calc: 'revIncr',
    row: '（上线后月度营收 {after} 万元 − 基线月度营收 {base} 万元）× 归属系数 {share} % − 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '（1,100 − 900）× 80% = 160W',
    fields: [
      { k: 'after', label: '上线后月度营收', unit: '万元', def: '1100' },
      { k: 'base', label: '基线月度营收', unit: '万元', def: '900' },
      { k: 'share', label: '归属系数', unit: '%', def: '80' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'revNew', name: '增量收入', sub: '新客户拓展', dim: 'revenue', calc: 'revNew',
    row: '（新增客户数 {cust} 家 × 客户客单价 {price} 万元 × 归属系数 {share} %）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '10 家 × 5W × 80% = 40W',
    fields: [
      { k: 'cust', label: '新增客户数', unit: '家', def: '10' },
      { k: 'price', label: '客户客单价', unit: '万元', def: '5' },
      { k: 'share', label: '归属系数', unit: '%', def: '80' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'downSpare', name: '备件修理费降低', sub: '维修次数 × 平均金额', dim: 'down', calc: 'downSpare',
    row: '（核算期间的维修减少次数 {times} 次 × 此类备件维修的平均金额 {avg} 元）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '5 × ¥20,000 = 10W',
    fields: [
      { k: 'times', label: '核算期间维修减少次数（月/季度）', unit: '次', def: '5' },
      { k: 'avg', label: '此类备件维修的平均金额', unit: '元/次', def: '20000' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'downEnergy', name: '减少能源消耗', sub: '水、电、气等', dim: 'down', calc: 'downEnergy',
    row: '能耗降低差值 {diff} 万度 × 能耗单价 {price} 元/度 − 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '50 万度 × ¥0.5 = 25W',
    fields: [
      { k: 'diff', label: '能耗降低差值', unit: '万度', def: '50' },
      { k: 'price', label: '能耗单价', unit: '元/度', def: '0.5' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'downInvest', name: '减少投资金额', sub: 'Σ 投资设备 × 设备单价', dim: 'down', calc: 'downInvest',
    row: 'Σ 投资设备 {price} 万元/台 × 设备数量 {qty} 台 − 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '100W × 1 台 = 100W',
    fields: [
      { k: 'price', label: '设备单价', unit: '万元/台', def: '100' },
      { k: 'qty', label: '设备数量', unit: '台', def: '1' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'hroSave', name: '节约成本', sub: '减少编制 · IE/HR 核减', dim: 'hro', calc: 'hroSave',
    row: '改善的编制数（单班单线）{heads} 人 × 倒班系数 {shift} × 工时单价 {rate} 万元/年 − 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '3 × 2.33 × 10W/年 ≈ 70W/年',
    fields: [
      { k: 'heads', label: '改善的编制数（单班单线）', unit: '人', def: '3' },
      { k: 'shift', label: '倒班系数', unit: '倍', def: '2.33' },
      { k: 'rate', label: '工时单价', unit: '万元/年', def: '10' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'hroHours', name: '提升人效', sub: '工时改善 × 小时成本', dim: 'hro', calc: 'hroHours',
    row: '（核算期间的人员工时改善小时数 {hours} 小时（月/季度）× 小时人工成本 {rate} 元/小时）− 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '1000h × ¥40/h = 4W',
    fields: [
      { k: 'hours', label: '核算期间的人员工时改善小时数（月/季度）', unit: '小时', def: '1000' },
      { k: 'rate', label: '小时人工成本', unit: '元/小时', def: '40' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
  {
    k: 'otherGain', name: '其他收益', sub: '按量结算', dim: 'oerev', calc: 'other',
    row: '数量 {qty} × 标准单价 {price} 元 − 新增折旧 {dep} 万元 − 新增Bx {bx} 万元',
    example: '1,000 × ¥300 = 30W',
    fields: [
      { k: 'qty', label: '数量', unit: '件', def: '1000' },
      { k: 'price', label: '标准单价', unit: '元', def: '300' },
      { k: 'dep', label: '新增折旧', unit: '万元', def: '0' },
      { k: 'bx', label: '新增Bx', unit: '万元', def: '0' },
    ],
  },
]

export function calcItem(key: string): CalcItem {
  return CALC_ITEMS.find(item => item.k === key) || CALC_ITEMS[0]
}

/** 某个维度下可选的公式（「其他」组只有 otherGain 一个） */
export function dimItems(dim: string): CalcItem[] {
  return CALC_ITEMS.filter(item => item.dim === dim && dim !== 'revenue')
}

/** 添加公式面板里的分组顺序，与原型一致 */
export const CALC_GROUP_ORDER: CalcDimKey[] = ['eff', 'qual', 'down', 'hro', 'oerev']

export function calcDefaults(key: string): Record<string, string> {
  const item = calcItem(key)
  const out: Record<string, string> = {}
  item.fields.forEach(field => { out[field.k] = field.def || '0' })
  return out
}

export function calcZeroDefaults(key: string): Record<string, string> {
  const item = calcItem(key)
  const out: Record<string, string> = {}
  item.fields.forEach(field => { out[field.k] = '0' })
  return out
}

export function money2(value: number): string {
  return (Math.round((Number(value) || 0) * 100) / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

/** 千分位 + 保留两位，输入框里展示营收金额用 */
export function parseNumber(value: string): number {
  const n = Number(String(value == null ? '' : value).replace(/,/g, ''))
  return Number.isNaN(n) ? 0 : n
}

/** 按原型 `calcResultFor` 口径算某一项公式的金额（万元） */
export function calcResultFor(cat: string, box: Record<string, string> = {}) {
  const item = calcItem(cat)
  const n = (k: string) => {
    const v = Number(box[k])
    return Number.isNaN(v) ? 0 : v
  }
  const p = (k: string) => n(k) / 100
  let raw = 0
  if (item.calc === 'cap') raw = n('times') * p('rate') * n('vol') * 1000 * p('yield') * n('price')
  else if (item.calc === 'yield') raw = n('vol') * 1000 * p('diff') * n('price')
  else if (item.calc === 'yieldHalf') raw = n('vol') * 1000 * p('diff') * p('yield') * n('bom')
  else if (item.calc === 'detectProd') raw = n('qty') * p('diff') * (n('freight') + n('sort'))
  else if (item.calc === 'detectHalf') raw = n('qty') * p('diff') * n('bom')
  else if (item.calc === 'repair') raw = n('vol') * 1000 * p('r1') * p('r2') * n('price')
  else if (item.calc === 'repairHalf') raw = n('vol') * 1000 * p('r1') * p('r2') * p('yield') * n('bom')
  else if (item.calc === 'risk') raw = p('rate') * n('days') * n('qty') * n('bom')
  else if (item.calc === 'revIncr') raw = (n('after') - n('base')) * 10000 * p('share')
  else if (item.calc === 'revNew') raw = n('cust') * n('price') * 10000 * p('share')
  else if (item.calc === 'downSpare') raw = n('times') * n('avg')
  else if (item.calc === 'downEnergy') raw = n('diff') * 10000 * n('price')
  else if (item.calc === 'downInvest') raw = n('price') * n('qty') * 10000
  else if (item.calc === 'hroSave') raw = n('heads') * n('shift') * n('rate') * 10000
  else if (item.calc === 'hroHours') raw = n('hours') * n('rate')
  else if (item.calc === 'other') raw = n('qty') * n('price')
  const dep = n('dep')
  const bx = n('bx')
  return { raw, dep, bx, amount: Math.round((raw / 10000 - dep - bx) * 100) / 100 }
}

/** 营收明细一行 */
export interface RevRow {
  fgcode: string
  product: string
  customer: string
  qty: string
  revenue: string
  bu: string
}

export function emptyRevRow(): RevRow {
  return { fgcode: '', product: '', customer: '', qty: '', revenue: '', bu: '' }
}

/** 营收明细合计：元 → 万元，保留两位 */
export function revRowsSum(rows: RevRow[]): number {
  const raw = (rows || []).reduce((sum, row) => sum + parseNumber(row.revenue || ''), 0)
  return Math.round((raw / 10000) * 100) / 100
}

/** 公式行拆段：`{field}` 段渲染成内联输入框，其余是普通文本 */
export function formulaSegments(item: CalcItem): { text?: string; field?: CalcField }[] {
  return item.row.split(/(\{[a-z0-9]+\})/).map(seg => {
    const match = /^\{([a-z0-9]+)\}$/.exec(seg)
    if (!match) return { text: seg }
    const field = item.fields.find(f => f.k === match[1]) || { k: match[1], label: match[1], unit: '', def: '0' }
    return { field }
  })
}
