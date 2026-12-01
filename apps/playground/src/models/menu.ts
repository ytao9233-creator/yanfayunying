import { reactive } from 'vue'
import { authRequestClient } from '@boe/plugin-request'
import { getModel } from '@boe/plugin-model'
import routes from '../.boe/routes'

interface ITab {
  name: string
  label: string
  path: string
}

/** 后端菜单节点（树形，字段由后端决定，这里只约束渲染需要部分） */
interface IMenuNode {
  name?: string
  code?: string
  path?: string
  visible?: number | boolean
  children?: IMenuNode[] | null
  [key: string]: unknown
}

/**
 * 根据路由表生成默认菜单树。
 * 按路径前缀（一级目录）分组，排除 login / 404 / redirect。
 */
const HIDDEN_ROUTES = new Set(['/', '/login', '/center-board'])

/** 隐藏的一级菜单分组 path */
const HIDDEN_GROUPS = new Set(['/task-list'])

/** 隐藏的二级菜单路由 path */
const HIDDEN_CHILD_ROUTES = new Set(['/setting/opTracker'])

const TOP_LEVEL_LABELS: Record<string, string> = {
  'performance-planning': '业绩目标规划',
  'center-weekly-report': '中心周报',
  'center-weekly-report-2': '中心周报 2',
  'center-weekly-report-2/business-value': '业务价值',
  'production-data': '生产数据',
  'performance-compensation': '业绩补偿',
  'data-warehouse': '数据仓库',
  setting: '系统设置',
}

const getTopLevelLabel = (path?: string) => {
  const groupKey = (path || '').replace(/^\//, '')
  return TOP_LEVEL_LABELS[groupKey] || groupKey
}

const getRouteLabel = (path?: string) => path?.split('/').filter(Boolean).pop() || ''

/** 一级菜单分组排序：未列出的按默认顺序追加 */
const GROUP_ORDER: string[] = [
  '/performance-planning',
  '/center-weekly-report',
  '/center-weekly-report-2',
  '/center-weekly-report-2/business-value',
  '/production-data',
  '/performance-compensation',
  '/data-warehouse',
  '/task-list',
  '/dashboard',
  '/setting',
]

/** 二级菜单顺序按业务流程固定，不依赖路由文件扫描顺序或后端返回顺序。 */
const CHILD_ORDER: Record<string, string[]> = {
  '/production-data': [
    '/production-data/sales-substrate',
    '/production-data/income-substrate',
    '/production-data/target-gap',
    '/production-data/yoy-analysis',
    '/production-data/qoq-analysis',
    '/production-data/action-plan',
    '/production-data/capacity-utilization',
    '/production-data/inventory-turnover',
  ],
  '/data-warehouse': ['/data-warehouse/m0-p0-edit', '/data-warehouse/substrate-generate'],
  '/performance-compensation': ['/performance-compensation/plan'],
}

function sortNodesByOrder(nodes: IMenuNode[], order: string[]): IMenuNode[] {
  const orderMap = new Map(order.map((path, index) => [path, index]))
  return nodes
    .map((node, index) => ({ node, index }))
    .sort((a, b) => {
      const ai = orderMap.get(a.node.path || '') ?? Number.MAX_SAFE_INTEGER
      const bi = orderMap.get(b.node.path || '') ?? Number.MAX_SAFE_INTEGER
      return ai - bi || a.index - b.index
    })
    .map(({ node }) => node)
}

function sortMenuTree(nodes: IMenuNode[], order = GROUP_ORDER): IMenuNode[] {
  return sortNodesByOrder(nodes, order).map((node) => {
    if (!node.children?.length) return node
    return {
      ...node,
      children: sortMenuTree(node.children, CHILD_ORDER[node.path || ''] || []),
    }
  })
}

/** 菜单编码映射：path → code，用于权限配置 */
const MENU_CODES: Record<string, string> = {
  '/production-data': '10',
  '/production-data/capacity-utilization': '1001',
  '/production-data/yoy-analysis': '1002',
  '/production-data/qoq-analysis': '1003',
  '/production-data/income-substrate': '1004',
  '/production-data/sales-substrate': '1005',
  '/production-data/action-plan': '1006',
  '/production-data/target-gap': '1007',
  '/production-data/inventory-turnover': '1008',
  '/performance-compensation': '40',
  '/performance-compensation/plan': '4001',
  '/task-list': '20',
  '/data-warehouse': '30',
  '/data-warehouse/m0-p0-edit': '3001',
  '/data-warehouse/substrate-generate': '3002',
}

function buildMenuFromRoutes(): IMenuNode[] {
  const groupMap = new Map<string, IMenuNode[]>()

  for (const route of routes) {
    const path = route.path
    if (
      !path ||
      HIDDEN_ROUTES.has(path) ||
      HIDDEN_CHILD_ROUTES.has(path) ||
      path.includes(':pathMatch')
    )
      continue
    const meta = route.meta as Record<string, any> | undefined
    if (!meta?.title) continue

    const segments = path.split('/').filter(Boolean)
    const groupKey = segments[0] || 'other'
    if (!groupMap.has(groupKey)) {
      groupMap.set(groupKey, [])
    }
    groupMap.get(groupKey)!.push({
      name: meta.title || getRouteLabel(path),
      path,
      code: MENU_CODES[path] || '',
      visible: 1,
    })
  }

  const result: IMenuNode[] = []
  for (const [groupKey, items] of groupMap) {
    const groupPath = `/${groupKey}`
    const children = items.some((item) => item.path === groupPath) && items.length > 1
      ? items.filter((item) => item.path !== groupPath)
      : items

    result.push({
      name: getTopLevelLabel(groupPath),
      path: groupPath,
      code: MENU_CODES[groupPath] || '',
      visible: 1,
      children,
    })
  }

  return result
}

/**
 * 将路由表生成的菜单与后端菜单合并。
 * 后端菜单优先（保留其排序和结构），后端没有的路由项追加到末尾。
 */
function mergeMenu(backendMenu: IMenuNode[], fallbackMenu: IMenuNode[]): IMenuNode[] {
  const existingPaths = new Set<string>()
  const collectPaths = (nodes: IMenuNode[]) => {
    for (const node of nodes) {
      if (node.path) existingPaths.add(node.path)
      if (node.children) collectPaths(node.children)
    }
  }
  collectPaths(backendMenu)

  const missingTopLevel: IMenuNode[] = []
  for (const fbNode of fallbackMenu) {
    if (fbNode.path && existingPaths.has(fbNode.path)) {
      const backendNode = backendMenu.find((node) => node.path === fbNode.path)
      const missingChildren = fbNode.children?.filter(
        (child) => !child.path || !existingPaths.has(child.path)
      )
      if (backendNode && missingChildren?.length) {
        backendNode.children = [...(backendNode.children || []), ...missingChildren]
      }
      continue
    }
    if (fbNode.children) {
      const missingChildren = fbNode.children.filter(
        (child) => !child.path || !existingPaths.has(child.path)
      )
      if (missingChildren.length > 0) {
        missingTopLevel.push(fbNode)
      }
    } else {
      missingTopLevel.push(fbNode)
    }
  }

  return [...backendMenu, ...missingTopLevel]
}

/**
 * 扁平化"单子项且 path 与组 path 相同"的菜单组为叶子节点。
 * 避免出现一级菜单与唯一二级菜单同名、需点开二级才能进入页面的冗余结构。
 */
function flattenSingleChildGroups(nodes: IMenuNode[]): IMenuNode[] {
  return nodes.map((node) => {
    if (node.children && node.children.length === 1 && node.children[0].path === node.path) {
      const { children: _children, ...leaf } = node
      return leaf as IMenuNode
    }
    if (node.children && node.children.length) {
      return { ...node, children: flattenSingleChildGroups(node.children) }
    }
    return node
  })
}

function hoistMenuRoutes(nodes: IMenuNode[]): IMenuNode[] {
  const hoisted: IMenuNode[] = []
  const hoistedPaths = new Set(['/center-weekly-report-2/business-value'])

  const removeHoisted = (items: IMenuNode[]): IMenuNode[] => items.flatMap((node) => {
    if (node.path && hoistedPaths.has(node.path)) {
      const { children: _children, ...leaf } = node
      hoisted.push(leaf)
      return []
    }
    if (!node.children) return [node]

    const children = removeHoisted(node.children)
    if (!children.length) {
      const { children: _children, ...leaf } = node
      return [leaf]
    }
    return [{ ...node, children }]
  })

  return [...removeHoisted(nodes), ...hoisted]
}

/**
 * 统一一级菜单名称，保留业务页面的真实名称和原菜单树结构。
 */
function applyTemplateLabels(nodes: IMenuNode[], depth = 0): IMenuNode[] {
  return nodes.map((node) => ({
    ...node,
    name: depth === 0 ? getTopLevelLabel(node.path) : node.name || getRouteLabel(node.path),
    ...(node.children?.length ? { children: applyTemplateLabels(node.children, depth + 1) } : {}),
  }))
}

/**
 * 过滤隐藏的一级菜单和二级菜单路由（后端返回与前端生成的均生效）。
 */
function filterHiddenGroups(nodes: IMenuNode[]): IMenuNode[] {
  return nodes
    .filter((node) => !node.path || !HIDDEN_GROUPS.has(node.path))
    .map((node) => {
      if (node.children && node.children.length) {
        return {
          ...node,
          children: node.children.filter(
            (child) => !child.path || !HIDDEN_CHILD_ROUTES.has(child.path)
          ),
        }
      }
      return node
    })
}

function normalizeMenu(nodes: IMenuNode[]): IMenuNode[] {
  return filterHiddenGroups(
    sortMenuTree(applyTemplateLabels(flattenSingleChildGroups(hoistMenuRoutes(nodes))))
  )
}

export default function menu() {
  const state = reactive({
    isMenuCollapsed: false,
    currentTabPath: '',
    tabs: [] as ITab[],
    menuList: [] as IMenuNode[],
    maxTabs: 5,
  })

  const toggleMenu = () => {
    state.isMenuCollapsed = !state.isMenuCollapsed
  }

  /**
   * 根据用户权限过滤菜单
   * 无 code 的节点默认可见；有 code 的节点通过 access.hasAccess(code) 判断
   */
  function filterMenuByAccess(nodes: IMenuNode[]): IMenuNode[] {
    const accessModel: any = getModel('access')
    if (!accessModel) return nodes

    const filterNode = (node: IMenuNode): IMenuNode | null => {
      if (!node.code) {
        if (node.children) {
          node.children = filterMenuByAccess(node.children)
        }
        return node
      }
      if (accessModel.hasAccess(node.code)) {
        if (node.children) {
          node.children = filterMenuByAccess(node.children)
        }
        return node
      }
      return null
    }

    return nodes.map(filterNode).filter((n): n is IMenuNode => n !== null)
  }

  // 菜单从后端获取，同时合并路由表确保所有页面可见
  const loadMenu = async () => {
    const fallbackMenu = buildMenuFromRoutes()

    // 本地预览时不依赖不可用的内网菜单服务
    if (import.meta.env.DEV) {
      state.menuList = normalizeMenu(fallbackMenu)
      return
    }

    try {
      const data = await authRequestClient.request<IMenuNode>('/authAPI/auth/account/menu', {
        method: 'GET',
        params: {
          type: 'tree',
          app_id: (import.meta as any).env.VITE_APP_ID || 'b20-fps',
        },
      })

      const backendMenu = data?.children ?? []
      state.menuList = normalizeMenu(mergeMenu(backendMenu, fallbackMenu))
    } catch (e) {
      console.error('loadMenu failed', e)
      state.menuList = normalizeMenu(fallbackMenu)
    }
  }

  const addTab = (tab: ITab) => {
    if (!state.tabs.some((t) => t.path === tab.path)) {
      if (state.maxTabs > 0 && state.tabs.length >= state.maxTabs) {
        state.tabs.shift()
      }
      state.tabs.push(tab)
    }
    state.currentTabPath = tab.path
  }

  const closeTab = (path: string) => {
    const index = state.tabs.findIndex((t) => t.path === path)
    if (index > -1) {
      state.tabs.splice(index, 1)
      if (state.currentTabPath === path) {
        const nextTab = state.tabs[index] || state.tabs[index - 1]
        state.currentTabPath = nextTab ? nextTab.path : ''
      }
    }
  }

  const setMaxTabs = (max: number) => {
    state.maxTabs = max
    while (state.maxTabs > 0 && state.tabs.length > state.maxTabs) {
      state.tabs.shift()
    }
  }

  return {
    state,
    toggleMenu,
    loadMenu,
    addTab,
    closeTab,
    setMaxTabs,
  }
}
