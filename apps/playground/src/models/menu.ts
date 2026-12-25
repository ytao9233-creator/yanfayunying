import technicalManagementActiveIcon from '../../assets/icons/technical-management-active.svg?raw'
import technicalManagementIcon from '../../assets/icons/technical-management.svg?raw'
import { reactive, watch } from 'vue'
import { authRequestClient } from '@boe/plugin-request'
import routes from '../.boe/routes'
import { canSeePersonnel, currentRole } from '../modules/business-value/role-view'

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

/** 已下线的历史业务菜单组 */
const HIDDEN_GROUPS = new Set(['/performance-compensation', '/data-warehouse', '/setting'])

/** 隐藏的二级菜单路由 path */
const HIDDEN_CHILD_ROUTES = new Set([
  '/project-management/project-detail/:id',
  '/technical-management/project-view/:id',
  '/technical-management/technical-detail/:id',
  '/technical-management/board/:id',
  '/technical-management/weekly/:id',
])

const TOP_LEVEL_LABELS: Record<string, string> = {
  'performance-planning': '业绩目标规划',
  'center-weekly-report': '中心周报',
  'center-weekly-report-2': '中心周报 2',
  'center-maintenance': '中心维护',
  'business-value': '业务价值',
  'production-data': '生产数据',
  'project-management': '项目管理',
  'technical-management': '技术管理',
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
  '/center-maintenance',
  '/business-value',
  '/production-data',
  '/project-management',
  '/technical-management',
]

/** 二级菜单顺序按业务流程固定，不依赖路由文件扫描顺序或后端返回顺序。 */
const CHILD_ORDER: Record<string, string[]> = {
  '/business-value': [
    '/business-value/dashboard',
    '/business-value/management',
    '/business-value/personnel',
  ],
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
  '/project-management': ['/project-management/project-list'],
  '/technical-management': ['/technical-management/technical-list'],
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
  '/project-management': '10',
  '/project-management/project-list': '1001',
  '/technical-management': '20',
  '/technical-management/technical-list': '2001',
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

/**
 * 统一一级菜单名称，保留业务页面的真实名称和原菜单树结构。
 */
function applyTemplateLabels(nodes: IMenuNode[], depth = 0): IMenuNode[] {
  return nodes.map((node) => ({
    ...node,
    ...(depth === 0 && node.path === '/technical-management' ? { svgIcon: technicalManagementIcon } : {}),
    name: depth === 0 ? getTopLevelLabel(node.path) : node.name || getRouteLabel(node.path),
    ...(node.children?.length ? { children: applyTemplateLabels(node.children, depth + 1) } : {}),
  }))
}

function filterHiddenChildren(nodes: IMenuNode[]): IMenuNode[] {
  return nodes.map((node) => {
    if (!node.children?.length) return node
    return {
      ...node,
      children: node.children
        .filter((child) => !child.path || !HIDDEN_CHILD_ROUTES.has(child.path))
        .map((child) =>
          child.children ? { ...child, children: filterHiddenChildren(child.children) } : child
        ),
    }
  })
}

function filterHiddenGroups(nodes: IMenuNode[]): IMenuNode[] {
  return nodes
    .filter((node) => !HIDDEN_GROUPS.has(node.path || ''))
    .map((node) =>
      node.children ? { ...node, children: filterHiddenGroups(node.children) } : node
    )
}

function normalizeMenu(nodes: IMenuNode[]): IMenuNode[] {
  return sortMenuTree(
    applyTemplateLabels(
      flattenSingleChildGroups(filterHiddenChildren(filterHiddenGroups(nodes)))
    )
  )
}

/** 只对统筹推进组开放的入口（原型 navMenu 里挂在 pm 分支下） */
const ROLE_ONLY_PATHS = new Set(['/business-value/personnel'])

/**
 * 侧边栏按当前演示角色收窄。
 * 原型 navMenu()：`pm → [看板, 管理, 人员配置]`，项目经理A 与价值审核人只有前两项——
 * 人员配置在原型里本来就不是他们能看到的页面，所以这里连入口一起摘掉，
 * 而不是让人点进去看到一张自己改不了的表。
 */
function filterMenuByRole(nodes: IMenuNode[]): IMenuNode[] {
  if (canSeePersonnel(currentRole.value)) return nodes
  const filterNode = (node: IMenuNode): IMenuNode | null => {
    if (node.path && ROLE_ONLY_PATHS.has(node.path)) return null
    if (node.children?.length) {
      const children = node.children
        .map(filterNode)
        .filter((child): child is IMenuNode => child !== null)
      // 子项被摘空的父节点一起收掉，避免留下一个点不开的空分组
      return children.length ? { ...node, children } : null
    }
    return node
  }
  return nodes.map(filterNode).filter((node): node is IMenuNode => node !== null)
}

export default function menu() {
  const state = reactive({
    isMenuCollapsed: false,
    currentTabPath: '',
    tabs: [] as ITab[],
    menuList: [] as IMenuNode[],
    maxTabs: 5,
  })

  watch(
    () => [state.currentTabPath, state.menuList] as const,
    ([path, items]) => {
      const node = items.find((item) => item.path === '/technical-management')
      if (node) {
        Object.assign(node, {
          svgIcon: path.startsWith('/technical-management/') ? technicalManagementActiveIcon : technicalManagementIcon,
        })
      }
    },
    { immediate: true }
  )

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

  /* 菜单全量（已过权限），按角色收窄的结果才是真正渲染用的 menuList */
  let baseMenuList: IMenuNode[] = []
  const applyMenuByRole = () => {
    state.menuList = filterMenuByRole(baseMenuList)
  }

  // 菜单从后端获取，同时合并路由表确保所有页面可见
  const loadMenu = async () => {
    const fallbackMenu = buildMenuFromRoutes()

    // 本地预览时不依赖不可用的内网菜单服务
    if (import.meta.env.DEV) {
      baseMenuList = normalizeMenu(fallbackMenu)
      applyMenuByRole()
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
      baseMenuList = normalizeMenu(mergeMenu(backendMenu, fallbackMenu))
    } catch (e) {
      console.error('loadMenu failed', e)
      baseMenuList = normalizeMenu(fallbackMenu)
    }
    applyMenuByRole()
  }

  /*
   * 演示角色切换：只重算侧边栏，不重新请求菜单。
   * 切走后如果当前正停在「人员配置」，由页面级切换控件自己跳回业务价值管理，
   * 这里不负责路由（菜单模型不该知道路由怎么走）。
   */
  watch(currentRole, applyMenuByRole)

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
