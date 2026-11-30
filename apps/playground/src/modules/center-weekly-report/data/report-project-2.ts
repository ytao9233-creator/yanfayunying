/** 第 2 个项目的中心周报数据。初始内容与第 1 个项目一致，后续局部修改只改这一份。 */
export type ReportStatus = 'completed' | 'active' | 'planned'

export const STATUS_LABELS: Record<ReportStatus, string> = {
  completed: '已完成',
  active: '进行中',
  planned: '未开始',
}

export const organizations = [
  'B10',
  'B17',
  'B18',
  'B19',
  'B2',
  'B20',
  'B3',
  'B4',
  'B5',
  'B6',
  'B8',
  'B9',
  'BIOT',
  'PNL中心',
  'B11',
  'B12',
  'B16',
  'B7',
  'B15',
  'LCD产品开发中心',
  'LCD技术开发中心',
  'MLED研发中心',
  'OLED产品开发中心',
  'OLED技术开发中心',
  'CTIO',
]

export const milestones = [
  {
    title: '自动化规格测试点',
    date: '2026-10-07',
    value: '已完成',
    status: 'completed' as ReportStatus,
  },
  {
    title: '数据采集与标注',
    date: '2026-10-01',
    value: '已完成',
    status: 'completed' as ReportStatus,
  },
  {
    title: '模型调优与优化',
    date: '2026-10-01',
    value: '已完成',
    status: 'completed' as ReportStatus,
  },
  {
    title: '系统集成测试',
    date: '2026-10-07',
    value: '已完成',
    status: 'completed' as ReportStatus,
  },
  {
    title: '缺陷闭环与质量提升',
    date: '2026-10-14',
    value: '进行中',
    status: 'active' as ReportStatus,
  },
  {
    title: 'B11产线辅助分析',
    date: '2026-10-21',
    value: '未开始',
    status: 'planned' as ReportStatus,
  },
  {
    title: '多产线数据分析',
    date: '2026-10-27',
    value: '未开始',
    status: 'planned' as ReportStatus,
  },
  {
    title: '正式发布验证',
    date: '2026-11-06',
    value: '未开始',
    status: 'planned' as ReportStatus,
  },
  { title: '需求分析', date: '2026-10-08', value: '未开始', status: 'planned' as ReportStatus },
  {
    title: 'B7产线试运行',
    date: '2026-10-08',
    value: '未开始',
    status: 'planned' as ReportStatus,
  },
  {
    title: '边缘计算架构升级',
    date: '2027-01-03',
    value: '未开始',
    status: 'planned' as ReportStatus,
  },
  {
    title: '区/厂数据打通',
    date: '2027-01-03',
    value: '未开始',
    status: 'planned' as ReportStatus,
  },
]

export const aiApplications = [
  {
    index: 1,
    title: '界面AI绘制辅助',
    description: '界面AI绘制辅助及设计规范推荐',
    status: 'active' as ReportStatus,
  },
  {
    index: 2,
    title: '基于质量评测的设计改进',
    description: '基于质量评测的页面设计自动改进',
    status: 'active' as ReportStatus,
  },
  {
    index: 3,
    title: '基于AI产出自动评测',
    description: '基于AI评估结果进行设计辅助与优化',
    status: 'active' as ReportStatus,
  },
  {
    index: 4,
    title: '人工辅助AI自动编排',
    description: '人工辅助完成AI场景和流程编排',
    status: 'planned' as ReportStatus,
  },
  {
    index: 5,
    title: '数据质量监测与评估',
    description: '数据质量监测、分布分析与问题闭环',
    status: 'active' as ReportStatus,
  },
]

export const metricCards = [
  {
    subject: 'AI判图模型',
    category: '业务指标',
    title: '检测速度',
    value: '115',
    unit: '次/分钟',
    target: '目标 120',
    benchmark: '竞品 90',
    color: 'danger',
  },
  {
    subject: '维修策略设计',
    category: '业务指标',
    title: '误报率',
    value: '0.45',
    unit: '%',
    target: '目标 0.3',
    benchmark: '竞品 1.2',
    color: 'danger',
  },
  {
    subject: '自动维修模块',
    category: '业务指标',
    title: '自动化检测率',
    value: '98.8',
    unit: '%',
    target: '目标 99.5',
    benchmark: '竞品 97',
    color: 'success',
  },
]

export const developmentSections = [
  {
    title: '业务模块',
    count: '4/6 (67%)',
    rows: [
      { name: '运营应用', value: 100 },
      { name: '数据采集', value: 100 },
      { name: '平台能力', value: 100 },
      { name: '显示分析', value: 50 },
    ],
  },
  {
    title: '平台能力',
    count: '4/4 (100%)',
    rows: [
      { name: 'UI评审标准', value: 100 },
      { name: 'AI标识应用', value: 100 },
      { name: '组件变量', value: 100 },
      { name: '图表效果', value: 60 },
    ],
  },
  {
    title: '专项能力',
    count: '2/4 (50%)',
    rows: [
      { name: '页面生成', value: 100 },
      { name: '语义识别', value: 60 },
      { name: '插件能力', value: 100 },
    ],
  },
]

export const technicalRows = [
  {
    title: 'YOLOV8检测',
    project: 'ADM-06 Cav-MD玻璃缺陷检测',
    value: '自动缺陷识别与质量追溯',
    date: '2026/10/01',
    status: 'completed' as ReportStatus,
  },
  {
    title: 'YOLOV8检测',
    project: 'OLED缺陷检测系统',
    value: '为制造过程提供检测能力',
    date: '2026/10/08',
    status: 'active' as ReportStatus,
  },
  {
    title: '多设备协同检测',
    project: 'ADM-06 Cav-MD智能检测',
    value: '检测、追溯与数据分析闭环',
    date: '2026/10/01',
    status: 'completed' as ReportStatus,
  },
  {
    title: '边缘计算架构',
    project: '组件系统升级',
    value: '提升采集效率并降低延迟',
    date: '2027/01/03',
    status: 'planned' as ReportStatus,
  },
  {
    title: '产线数据监控',
    project: 'AOI智能平台',
    value: '检测结果实时看板与质量预警',
    date: '2026/10/01',
    status: 'completed' as ReportStatus,
  },
]

export const nextPlans = [
  { item: '推广计划', current: '完成B11产线', next: '推动AYM落地，提升完成率', date: '2026-09-30' },
  { item: '推广计划', current: '推广至B11产线', next: '计划B4全部完成', date: '2026-10-01' },
  { item: '计算规划', current: '引入设备模型', next: '建设统一数据采集服务', date: '2026-09-30' },
  { item: '类型完善', current: '支持新增类型', next: '支持新增检测场景', date: '2026-09-23' },
]

export const risks = [
  { level: 'high', text: '产线联调因设备排期冲突，整体进度滞后' },
  { level: 'medium', text: 'GPU算力不足可能影响检测速度达标' },
  { level: 'low', text: '模型迭代按计划推进，当前准确率98.8%' },
]

export const innovations = [
  {
    rank: 'Top1',
    category: '产品',
    content: 'TF标法内模型工艺变更',
    status: 'planned' as ReportStatus,
  },
  {
    rank: 'Top3',
    category: '系统',
    content: '物理缺陷AI模型与平台联动',
    status: 'active' as ReportStatus,
  },
  {
    rank: 'Top5',
    category: '工具',
    content: 'AOI缺陷智能分析系统',
    status: 'completed' as ReportStatus,
  },
  {
    rank: 'Top5',
    category: '智能体',
    content: '产线自适应学练模型',
    status: 'active' as ReportStatus,
  },
  {
    rank: 'Top5',
    category: '技术',
    content: '小样本缺陷检测与模型迁移',
    status: 'completed' as ReportStatus,
  },
  {
    rank: 'Top5',
    category: '技术',
    content: '模型推理服务与平台联动',
    status: 'active' as ReportStatus,
  },
  {
    rank: 'Top5',
    category: '方法',
    content: '对标样本库与闭环分析',
    status: 'completed' as ReportStatus,
  },
  {
    rank: 'Top5',
    category: '技术',
    content: '产线数据监控与质量预警',
    status: 'completed' as ReportStatus,
  },
]

export const projectIntro =
  '构建B7产线AI缺陷检测能力，实现12类缺陷自动识别与分类，检测准确率≥99.5%，人工评审效率提升60%。'

export const projectMetadata = [
  { label: '业务领域', value: '生产制造' },
  { label: '落地组织', value: 'AI+产品应用中心、B10' },
  { label: '立项组织', value: '工程应用技术中心' },
  { label: '立项时间', value: '2026-09-10' },
  { label: '结项时间', value: '2026-09-15' },
  { label: '交付时间', value: '2026-10-01' },
  { label: 'PM', value: '巩婉楠' },
  { label: '项目等级', value: '' },
]

export const capabilityCards = [
  { index: 1, title: 'AI检测能力', text: '覆盖缺陷识别、质量评测、异常追踪等核心能力。' },
  { index: 2, title: '数据采集能力', text: '统一接入多产线、多设备和多来源数据。' },
  { index: 3, title: '模型服务能力', text: '支持模型训练、调优、发布和持续评估。' },
  { index: 4, title: '业务协同能力', text: '连接研发、制造、质量和运营协同流程。' },
  { index: 5, title: '质量闭环能力', text: '实现问题定位、整改跟踪和结果复盘。' },
]

export const applicationMatrix = [
  { name: '速度评估', type: '业务模块', ai: '1312313', comparison: '13123131', progress: '进行中' },
  {
    name: '误报率评估',
    type: '业务模块',
    ai: '32123123',
    comparison: '13123131',
    progress: '进行中',
  },
  {
    name: '自动化测试',
    type: '技术指标',
    ai: '13123131',
    comparison: '13123131',
    progress: '已完成',
  },
  {
    name: '缺陷类型分析',
    type: '模型能力',
    ai: '1312313',
    comparison: '13123131',
    progress: '进行中',
  },
]

export const progressTimeline = [
  { title: '需求分析', date: '2026-09-01', status: '已完成' },
  { title: '数据采集', date: '2026-09-10', status: '已完成' },
  { title: '模型训练', date: '2026-09-24', status: '进行中' },
  { title: '系统集成', date: '2026-10-21', status: '未开始' },
]

export const progressSummary = [
  { title: '开发任务总数', value: '16', color: 'blue' },
  { title: '已完成', value: '10', color: 'green' },
  { title: '进行中', value: '6', color: 'orange' },
  { title: '未开始', value: '0', color: 'gray' },
]

export const progressModules = [
  { title: 'AI开发模块', value: 10, tone: 'blue' },
  { title: '缺陷检测系统模块', value: 100, tone: 'green' },
  { title: '自动化测试模块', value: 1, tone: 'blue' },
  { title: '指标监控模块', value: 100, tone: 'green' },
]

export const keyIndicatorRows = [
  {
    title: '总体达成情况',
    value: '4/11',
    rate: '36.4%',
    detail: '已完成 4 项 · 进行中 3 · 未开始 4',
  },
  { title: '核心指标达成（Top3）', value: '3/5', rate: '60.0%', detail: '核心指标持续追踪中' },
  { title: '缺陷检测准确率', value: '98.8%', rate: '99.3%', detail: '距目标仍有提升空间' },
]

export const allIndicators = [
  { name: '检测速度', definition: '检测效率（次/分钟）', category: '业务', target: '120 次/分钟', current: '115 次/分钟', benchmark: '90 次/分钟', completion: '95.8%', gap: '检测速度仍需提升', status: 'active' as ReportStatus },
  { name: '误报率', definition: '误报率（%）', category: '业务', target: '0.3%', current: '0.45%', benchmark: '1.2%', completion: '66.7%', gap: '误报率偏高', status: 'active' as ReportStatus },
  { name: '自动化检测率', definition: '自动化检测率（%）', category: '业务', target: '99.5%', current: '98.8%', benchmark: '97%', completion: '99.3%', gap: '接近目标值', status: 'active' as ReportStatus },
  { name: '缺陷识别覆盖率', definition: '覆盖缺陷类型（类）', category: '业务', target: '12 类', current: '11 类', benchmark: '10 类', completion: '91.7%', gap: '新增缺陷样本仍在标注', status: 'active' as ReportStatus },
  { name: '数据采集完整性', definition: '有效数据采集率（%）', category: '业务', target: '99%', current: '95%', benchmark: '96%', completion: '96.0%', gap: '部分产线数据待补采', status: 'active' as ReportStatus },
  { name: '模型训练周期', definition: '单轮训练时长（天）', category: '技术', target: '7 天', current: '10 天', benchmark: '7 天', completion: '71.4%', gap: '训练样本量持续增加', status: 'planned' as ReportStatus },
  { name: '模型推理时延', definition: '单张图片推理时延（ms）', category: '技术', target: '100ms', current: '120ms', benchmark: '90ms', completion: '83.3%', gap: 'GPU 算力需要扩容', status: 'planned' as ReportStatus },
  { name: 'GPU算力利用率', definition: 'GPU 利用率（%）', category: '技术', target: '80%', current: '76%', benchmark: '70%', completion: '95.0%', gap: '资源调度仍需优化', status: 'active' as ReportStatus },
  { name: '人工评审效率', definition: '人工评审效率提升（%）', category: '业务', target: '60%', current: '45%', benchmark: '40%', completion: '75.0%', gap: '评审流程正在切换', status: 'planned' as ReportStatus },
  { name: '系统稳定性', definition: '系统可用性（%）', category: '技术', target: '99.9%', current: '99.5%', benchmark: '99%', completion: '99.6%', gap: '边缘节点仍需观察', status: 'active' as ReportStatus },
  { name: '质量闭环完成率', definition: '问题闭环完成率（%）', category: '业务', target: '100%', current: '80%', benchmark: '90%', completion: '80.0%', gap: '跨组织问题待确认', status: 'planned' as ReportStatus },
]

export const projectLocations = [
  { index: 1, name: 'B7产线', type: '生产线', content: 'ADM-06 Cav-MD玻璃缺陷检测', owner: 'AI+产品应用中心', status: 'active' as ReportStatus },
  { index: 2, name: 'B10产线', type: '生产线', content: 'OLED缺陷检测系统', owner: '工程应用技术中心', status: 'planned' as ReportStatus },
  { index: 3, name: 'AI+产品应用中心', type: '组织点位', content: '模型训练、数据采集与质量闭环', owner: 'B10', status: 'active' as ReportStatus },
]

export const expandedStrategyRows = [
  {
    index: 1,
    title: '数据采集',
    project: '111',
    value: '传感器数据接入',
    date: '2026/09/16',
    status: 'completed' as ReportStatus,
  },
  {
    index: 2,
    title: '模型训练',
    project: '3213123123',
    value: '缺陷样本训练',
    date: '2026/09/09',
    status: 'active' as ReportStatus,
  },
  {
    index: 3,
    title: '平台服务',
    project: '1312',
    value: '统一模型服务',
    date: '2026/09/01',
    status: 'active' as ReportStatus,
  },
]

export const yearDistribution = [{ year: '2026年', q1: 0, q2: 0, q3: 0, q4: 4 }]

export const businessLanding = {
  stats: [
    { key: 'heat', label: '热力图', value: '100%' },
    { key: 'bar', label: '条形图', value: '222' },
    { key: 'column', label: '柱状图', value: '33' },
    { key: 'funnel', label: '图表4', value: '—' },
  ],
  columns: ['Ar', '列2', '列3', '列4'],
  rows: [
    { name: 'B4', values: [76, 66, 34, 46] },
    { name: '行2', values: [81, 25, 75, 35] },
    { name: '行3', values: [11, 67, 32, 68] },
  ],
  bars: [
    { name: 'LCD', actual: 30, target: 90 },
    { name: 'LCD2', actual: 13, target: 100 },
  ],
  columnsChart: [
    { actual: 11, target: 100, value: '111' },
    { actual: 22, target: 100, value: '222' },
    { actual: 33, target: 100, value: '333' },
  ],
  funnel: [
    { index: '1', value: '11', label: '基数', color: 'var(--color-primary-hue-9)' },
    { index: '2', value: '22', label: '200.0%', color: 'var(--color-primary-hue-6)' },
    { index: '3', value: '33', label: '150.0%', color: 'var(--color-primary-hue-4)' },
    { index: '4', value: '44', label: '133.3%', color: 'var(--color-primary-hue-3)' },
  ],
  funnelCards: [
    { rate: '70%', title: '2/1', detail: '22 / 11' },
    { rate: '100.0%', title: '3/2', detail: '33 / 22' },
    { rate: '100.0%', title: '4/3', detail: '44 / 33' },
    null,
  ],
}

export const businessValue = {
  revenue: {
    label: '营收支撑达成率',
    rate: 9,
    detailRate: '9.1%',
    target: '目标 11万元',
    achieved: '1万元',
    name: '营收支撑',
    bar: 16,
  },
  savingRate: { label: '降本增效达成率', rate: 37 },
  savingTarget: { label: '降本增效目标值', value: '38万元' },
  savingActual: { label: '降本增效实际值', value: '14万元' },
  detail: {
    timeProgress: '时间进度 64%',
    revenueDelta: '-55 pt',
    savingDelta: '-27 pt',
    totalTarget: { label: '总目标值', value: '38', unit: '万元', caption: '年度目标', bar: 37 },
    totalActual: { label: '总实际值', value: '14', unit: '万元', bar: 37, captions: ['5个方向', '占目标 37%'] },
    gap: { label: '目标缺口', value: '24', unit: '万元', bar: 63, captions: ['进度 64%', '占目标 63%', '剩余指标'] },
  },
  items: [
    { name: '效率提升', rate: '18.2%', target: '目标 11万元', achieved: '4万元', bar: 34 },
    { name: '质量改善', rate: '25.1%', target: '目标 15万元', achieved: '4万元', bar: 34 },
    { name: '成本下降', rate: '33.8%', target: '目标 12万元', achieved: '4万元', bar: 34 },
    { name: '人效提升', rate: '100.0%', target: '目标 1万元', achieved: '0万元', bar: 18 },
    { name: '其他', rate: '100.0%', target: '目标 0万元', achieved: '0万元', bar: 18 },
  ],
}
