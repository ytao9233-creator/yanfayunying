/**
 * 角色识别规则的数据模型（对齐原型 STAFF_ROLES / STAFF_METHODS）。
 *
 * 人员配置不是一张平面表：同一个「负责人」角色可以用四种方式识别到人——
 * 按项目、按业务方向、按工厂、全局默认。前三种是一对多规则表，
 * 全局默认是兜底的单条，所以 rules 在 global 方式下只允许一条。
 */
export type StaffMethod = 'project' | 'dir' | 'factory' | 'global'

export interface StaffRule {
  /** 识别对象的键：项目名 / 业务方向名 / 工厂名；全局默认为空 */
  key: string
  label: string
  owner: string
  /** 工号，随负责人自动带出，可手改 */
  no?: string
}

export interface StaffRole {
  id: string
  name: string
  desc: string
  method: StaffMethod
  rules: StaffRule[]
  /** 卡片是否展开配置区 */
  open?: boolean
}

export const STAFF_METHODS: { value: StaffMethod; label: string }[] = [
  { value: 'project', label: '按项目' },
  { value: 'dir', label: '按业务方向' },
  { value: 'factory', label: '按工厂' },
  { value: 'global', label: '全局默认' },
]

export const FACTORIES = ['一号工厂', '二号工厂', '华东仓储中心']

export const PROJECT_KEYS = [
  '智慧园区能耗管理平台', '园区安防视觉中枢', '产线质检 AI 升级', '医院智慧后勤平台',
  '能源预测算法服务', '供应链协同门户', '零售会员数据中台', '城市交通信号优化',
  '支付路由成本优化', '交付知识库智能化', '产线排程优化 APS', '反欺诈实时决策',
  '小微企业信用评分', '客户健康度预警', 'CI/CD 流水线统一', '全渠道履约调度引擎',
]

export const DIRECTION_KEYS = [
  '智慧城市', '智能制造', '智慧交通', '智慧医疗', '智慧零售',
  '技术平台', '供应链', '金融科技', '企业服务',
]

/** 识别方式对应的可选对象；全局默认没有对象可选 */
export function ruleKeyOptions(method: StaffMethod): string[] {
  if (method === 'project') return PROJECT_KEYS
  if (method === 'dir') return DIRECTION_KEYS
  if (method === 'factory') return FACTORIES
  return []
}

export function methodHint(method: StaffMethod): string {
  if (method === 'project') return '按具体项目匹配负责人：为每个项目单独指定填报 / 审核负责人。'
  if (method === 'dir') return '按业务方向匹配负责人：同一业务方向下的项目自动对应同一负责人。'
  if (method === 'factory') return '按工厂 / 厂区匹配负责人：适用于制造类项目按厂区归属。'
  return '全局默认匹配：未被上述规则覆盖时，统一使用该角色的默认负责人。'
}

/** 工号按姓名稳定生成，避免每次刷新看到不同的号 */
export function empNo(name: string): string {
  if (!name) return ''
  const code = [...name].reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return `E${String(10000 + (code % 80000)).slice(0, 5)}`
}

export function defaultStaffRoles(): StaffRole[] {
  return [
    {
      id: 'SR1',
      name: '项目经理B（填报负责人）',
      desc: '负责对应项目的价值填报、材料补充与退回后修订',
      method: 'project',
      rules: [
        { key: '智慧园区能耗管理平台', label: '智慧园区能耗管理平台', owner: '陈默' },
        { key: '产线质检 AI 升级', label: '产线质检 AI 升级', owner: '李蔓' },
        { key: '城市交通信号优化', label: '城市交通信号优化', owner: '周颂' },
        { key: '医院智慧后勤平台', label: '医院智慧后勤平台', owner: '宋知远' },
        { key: '零售会员数据中台', label: '零售会员数据中台', owner: '何清' },
        { key: '能源预测算法服务', label: '能源预测算法服务', owner: '林一舟' },
      ],
    },
    {
      id: 'SR2',
      name: '部门负责人',
      desc: '按项目所属业务方向进行口径审核',
      method: 'dir',
      rules: [
        { key: '智慧城市', label: '智慧城市', owner: '王琳' },
        { key: '智能制造', label: '智能制造', owner: '赵启' },
        { key: '智慧交通', label: '智慧交通', owner: '郭敏' },
        { key: '智慧医疗', label: '智慧医疗', owner: '宋知远' },
        { key: '智慧零售', label: '智慧零售', owner: '何清' },
      ],
    },
    {
      id: 'SR3',
      name: 'PMO',
      desc: '跨项目口径复核与汇总审批，全局统一匹配',
      method: 'global',
      rules: [{ key: '', label: '全局默认', owner: '顾清' }],
    },
    {
      id: 'SR4',
      name: '财务 BP',
      desc: '核对收益与成本口径，按业务方向对应财务 BP',
      method: 'dir',
      rules: [
        { key: '智慧城市', label: '智慧城市', owner: '柳岩' },
        { key: '智能制造', label: '智能制造', owner: '柳岩' },
        { key: '智慧交通', label: '智慧交通', owner: '周倩' },
      ],
    },
    {
      id: 'SR5',
      name: '业务总监',
      desc: '终审签发，全局默认匹配',
      method: 'global',
      rules: [{ key: '', label: '全局默认', owner: '沈亦然' }],
    },
  ]
}
