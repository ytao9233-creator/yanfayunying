import { readFileSync } from 'node:fs'
import { dirname, resolve as resolvePath, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import type { PluginAPI } from '@boe/compiler'

// Pages shipped with this plugin, relative to this source file
const PAGES_DIR = resolvePath(dirname(fileURLToPath(import.meta.url)), 'pages')

const PAGE_FILES = [
  {
    src: join(PAGES_DIR, 'op-tracker', 'index.vue'),
    dest: 'plugin-track/pages/op-tracker/index.vue',
  },
  { src: join(PAGES_DIR, 'oplog', 'index.vue'), dest: 'plugin-track/pages/oplog/index.vue' },
]

export default () => ({
  apply(api: PluginAPI) {
    api.describe({
      key: 'track',
      config: {
        schema: z
          .object({
            baseUrl: z.string().optional(),
            params: z.record(z.string(), z.any()).optional(),
            isDev: z.boolean().optional(),
          })
          .optional(),
        default: {},
      },
    })

    // Copy page files & generate api.ts with config-injected base URL
    api.onGenerateFiles(() => {
      // Static page files
      for (const { src, dest } of PAGE_FILES) {
        const content = readFileSync(src, 'utf-8')
        api.writeTmpFile({ path: dest, content })
      }

      // Generate api.ts with baseUrl & appId from config
      const baseUrl = api.config?.track?.baseUrl || '/trackerApi'

      const apiContent = `import { requestClient } from '@boe/plugin-request'

/** 操作日志 - 分页查询 GET /opOperateLog/page */
export const getOpLogPage = (params: {
  userName?: string
  startDate?: string
  endDate?: string
  operateContent?: string
  operateType?: number
  moduleName?: string
  pageNum: number
  pageSize: number
}) => {
  return requestClient.request('${baseUrl}/opOperateLog/page', {
    method: 'GET',
    responseReturn: 'body',
    params,
  })
}

/** 点击类型埋点列表 */
export const listByEventTypeIsClick = () => {
  return requestClient.request('${baseUrl}/api/aiiss/EventTracking/listByEventTypeIsClick', {
    method: 'GET',
    responseReturn: 'body',
  })
}

/** 停留时长埋点列表 */
export const listByEventTypeIsStayTime = () => {
  return requestClient.request('${baseUrl}/api/aiiss/EventTracking/listByEventTypeIsStayTime', {
    method: 'GET',
    responseReturn: 'body',
  })
}
`
      api.writeTmpFile({ path: 'plugin-track/pages/api.ts', content: apiContent })
    })

    // Register routes pointing to the copied pages (paths relative to .boe/)
    api.modifyRoutes((routes: any[]) => {
      routes.push(
        {
          path: '/setting/opTracker',
          component: './plugin-track/pages/op-tracker/index.vue',
          meta: {
            title: '埋点日志',
            layout: 'MainLayout',
            requiresAuth: true,
          },
        },
        {
          path: '/setting/opLog',
          component: './plugin-track/pages/oplog/index.vue',
          meta: {
            title: '操作日志',
            layout: 'MainLayout',
            requiresAuth: true,
          },
        }
      )
      return routes
    })
  },
  exports: ['track', 'useTrack'],
})
