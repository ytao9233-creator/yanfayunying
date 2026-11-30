export interface BoardProject {
  name: string
  goal: string
  deliverable: string
  period: string
  grade: string
  progress: string
  risk: '' | 'normal'
  status: string
  outcome: string
  note: string
}

export interface BoardTask {
  index: string
  goal: string
  name: string
  annual: string
  cumulative: string
  level: string
  monthTarget: string
  projects: BoardProject[]
}

export const centerTitle = 'AI+产品设计中心-工业设计'
export const centerOwner = '负责人：杨** | 聚焦AI技术在产品研发全流程的应用与落地。'

export const contentTabs = ['任务项目明细', '作战地图']

export const filterLabels = ['全部风险', '全部状态', '全部级别', '全部阶段']

export const metricCards = [
  { value: '4', unit: '领导', lines: ['AI+产品设计中心-工业设计'] },
  { value: '15', unit: '任务', lines: [] as string[] },
  { value: '12', unit: '项目', lines: ['正常 11', '预警 1', '延期 0'] },
  { value: '60%', unit: '进度', lines: ['企划 0', '在研 12', '结题 0'] },
  { value: '0.90%', unit: '业务价值', lines: ['实际 83万 / 预估 9137万'] },
]

export const taskColumns = ['一级目标', '任务名称', '年度目标详情', '累计进度', '级别', '本月目标']
export const projectColumns = ['项目名称', '项目目标', '交付目标', '立项/结项', '等级', '进度', '风险', '状态', '阶段性成果', '补充说明']

/** 只收录参考图里能看清的文字。看不清的格子留空。 */
export const boardTasks: BoardTask[] = [
  {
    index: '1',
    goal: 'UI标准化覆盖率',
    name: 'UI标准化覆盖率',
    annual: 'AI+全域覆盖 85%、导航菜单提升10%、机盖领先；',
    cumulative: 'AI工厂45/50、显示22/26、运营7/10、平台8/9',
    level: 'CTO级',
    monthTarget: '装置85%、质量达标率90%、AI工厂97%、显示82%、研发75%、平台100%',
    projects: [
      {
        name: 'UI标准化',
        goal: 'B10、B17、B18、B19、B2、B3、B20、B4、B5、B6、B8、B9、BIOT、PNL产品中心、B11、B12、B16、B7、B15、LCD技术开发中心、OLED研发中心、MLED研发中心、OLED产品开发中心、CTIO、晶质中心、CHRO',
        deliverable: '',
        period: '2026-01-01 / 2026-12-31',
        grade: 'B',
        progress: '85%',
        risk: 'normal',
        status: '在研',
        outcome: '问答系统、工业AI平台',
        note: '—',
      },
    ],
  },
  {
    index: '2',
    goal: 'AI+全域实现UI标准化冲突适配、链路与交互体验达行业头部',
    name: 'AI+全域实现UI标准化冲突适配、链路与交互体验达行业头部',
    annual: '问答系统覆盖率 交互100%确认、一图两真足度100%',
    cumulative: '问答覆盖 19/26（渠道3、产品7、运营12、平台5）到实用近 34/36（通用12/12、高级12/13、聚合10/11）',
    level: '中心级',
    monthTarget: '装置90%、满足度80%',
    projects: [
      {
        name: '运用ChatBI技术研发统计设计化分计算',
        goal: '公有',
        deliverable: '',
        period: '2026-04-01 / 2026-12-30',
        grade: 'B',
        progress: '70%',
        risk: 'normal',
        status: '在研',
        outcome: '适用ChatBI技术研发交互版',
        note: '',
      },
    ],
  },
  {
    index: '3',
    goal: '一体机战略领先',
    name: '一体机战略领先',
    annual: '四维体系落地（一统）、营销线/资金之或Sprint1',
    cumulative: '利益排序：全线营销线资金交互、实用会议纪要、场地结果对齐',
    level: '中心级',
    monthTarget: '',
    projects: [
      {
        name: '一体机临临领先',
        goal: 'AI+产品设计中心',
        deliverable: '',
        period: '2026-01-26 / 2026-12-31',
        grade: '',
        progress: '63%',
        risk: '',
        status: '在研',
        outcome: 'C20特征证',
        note: 'W1第四次用',
      },
    ],
  },
]
