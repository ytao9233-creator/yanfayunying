// 路由配置
// 这个文件会被 BOE CLI 自动读取并生成路由

// 使用 Layout 的路由示例
export const layoutRoutes = [
  // ==================== 首页 ====================
  {
    path: '/',
    meta: {
      title: '首页',
      layout: 'MainLayout',
    },
    children: [
      {
        path: '',
        meta: {
          requiresAuth: true,
          title: '首页',
          layout: 'MainLayout',
        },
      },
    ],
  },
]
