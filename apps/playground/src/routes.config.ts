// 路由配置
// 这个文件会被 BOE CLI 自动读取并生成路由
export const layoutRoutes = [
  {
    path: '/center-weekly-report-2/business-value',
    redirect: '/business-value/dashboard',
  },
  {
    path: '/',
    redirect: '/technical-management/technical-list',
  },
]
