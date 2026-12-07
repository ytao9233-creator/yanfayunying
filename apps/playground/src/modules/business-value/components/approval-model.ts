/**
 * 审批流配置的数据模型（对齐原型 AP_FIXED / apCfgBodyHtml）。
 *
 * 原型把节点分成两类：固定节点（带 fixed 标识，不可删不可移）和自定义节点（可改名可排序）。
 * 「部门负责人审核」和「PMO 复核」是两个固定节点，但视觉上合并在同一个序号里，
 * 所以这里保持平铺数组、由视图层做合并，而不是在数据里预先合成一个节点——
 * 合并只影响渲染，不影响真实的流转顺序。
 */
export type ApFixedKey = '' | 'init' | 'dept' | 'pmo' | 'final' | 'finance'

export interface ApNode {
  id: string
  /** 固定节点的类型；自定义节点为空串 */
  fixed: ApFixedKey
  name: string
  persons: string[]
}

/** 提交后回传给列表页的审批流摘要：每个落地组织一条 */
export interface ApprovedFlow {
  organization: string
  nodes: { name: string; persons: string[] }[]
}

/** 未产生经济价值时只保留统筹推进组审核 */
export const AP_NO_VALUE_NODES: ApNode[] = [
  { id: 'coord', fixed: 'final', name: '统筹推进组审核', persons: ['景亚楠'] },
]

export function defaultApprovalNodes(): ApNode[] {
  return [
    { id: 'init', fixed: 'init', name: '项目负责人填报', persons: [] },
    { id: 'dept', fixed: 'dept', name: '部门负责人审核', persons: [] },
    { id: 'pmo', fixed: 'pmo', name: 'PMO 复核', persons: [] },
    { id: 'final', fixed: 'final', name: '业务总监终审', persons: [] },
    { id: 'finance', fixed: 'finance', name: '中心财务', persons: ['史文婷'] },
  ]
}

let customSeq = 0
export function createCustomNode(): ApNode {
  customSeq += 1
  return { id: `custom-${Date.now()}-${customSeq}`, fixed: '', name: '', persons: [] }
}

/** 只有部门负责人这一环配了人才能提交（与原型按钮的 disabled 条件一致） */
export function approvalConfigured(nodes: ApNode[]): boolean {
  const dept = nodes.find(node => node.fixed === 'dept')
  return !!dept && dept.persons.length > 0
}
