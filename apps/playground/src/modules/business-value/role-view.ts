import { computed, ref } from 'vue'

/**
 * 「业务价值」三个演示角色的全局状态。
 *
 * 为什么放在模块级的模块变量里而不是某个组件的 ref：
 * 角色不只是页面内的页签开关——原型的 navMenu()/hubTabsForRole()/roleRows()
 * 都是按角色分支的，侧边栏要不要露「人员配置」、看板取哪几个项目、
 * 价值管理中哪几个页签，全看这一个值。组件各自持有一份就会互相打架。
 *
 * 取值与原型一致：pm=统筹推进组，pmA=项目经理A，auditor=价值审核人。
 */
export type ViewRole = 'pm' | 'pmA' | 'auditor'

export interface RoleOption {
  value: ViewRole
  /** 菜单/弹层里的完整叫法 */
  label: string
  /** 悬浮控件上显示的简称 */
  short: string
  /** 和另外两个角色的差别，一句话说清 */
  desc: string
}

/** 顺序照原型角色菜单：统筹推进组 → 项目经理A → 价值审核人 */
export const VIEW_ROLES: RoleOption[] = [
  { value: 'pm', label: '统筹推进组', short: '统筹推进组', desc: '四个页签 + 人员配置' },
  { value: 'pmA', label: '项目经理A（直接填报人）', short: '项目经理A', desc: '无价值收集、无人员配置' },
  { value: 'auditor', label: '价值审核人', short: '价值审核人', desc: '无价值收集、无人员配置' },
]

export const currentRole = ref<ViewRole>('pm')

export const activeRole = computed<RoleOption>(
  () => VIEW_ROLES.find(item => item.value === currentRole.value) || VIEW_ROLES[0],
)

/**
 * 原型 hubDefault()：审核人默认落「价值审核」，项目经理A 落「价值填报」，
 * 统筹推进组落「价值收集」。
 */
export function defaultSectionOf(role: ViewRole): string {
  if (role === 'auditor') return '价值审核'
  if (role === 'pmA') return '价值填报'
  return '价值收集'
}

/** 原型 navMenu()：人员配置只挂在统筹推进组底下，另两个角色没有这个入口 */
export function canSeePersonnel(role: ViewRole): boolean {
  return role === 'pm'
}

/** 原型 hubTabsForRole()：除统筹推进组外，都不出现「价值收集」 */
export function sectionsOf(role: ViewRole, all: string[]): string[] {
  return role === 'pm' ? all : all.filter(item => item !== '价值收集')
}
