import type { RuntimePlugin } from '@boe/runtime'
import { requestClient } from '@boe/plugin-request'
import { getModel } from '@boe/plugin-model'

/** 匹配 POST /opOperateLog 的 OpOperateLogAO */
interface ReportPayload {
  userName: string
  operateContent: string
  statusText: string
  ip: string
  createTime: string
}

interface TrackConfig {
  baseUrl?: string
  params?: Record<string, unknown>
  isDev?: boolean
}

let reportUrl = ''
let trackParams: Record<string, unknown> = {}
let hasWarnedTrackFailure = false

function formatDatetime(d: Date): string {
  const pad = (n: number): string => n.toString().padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function buildReport(userName: string, eventData: Record<string, unknown>): ReportPayload {
  return {
    userName,
    operateContent: JSON.stringify(eventData),
    statusText: '0',
    ip: '',
    createTime: formatDatetime(new Date()),
  }
}

interface UserInfo {
  userId: string
  userName: string
}

function getUserInfo(): UserInfo {
  const userStore: { state?: { userInfo?: { username?: string; name?: string } } } | null =
    getModel('user') as { state?: { userInfo?: { username?: string; name?: string } } } | null
  return {
    userId: userStore?.state?.userInfo?.username ?? '',
    userName: userStore?.state?.userInfo?.name ?? '',
  }
}

function resolveClickTarget(
  el: HTMLElement
): { clickType: 'button' | 'menu'; label: string } | null {
  const btn = el.closest('button, .tiny-button')
  if (btn) {
    return { clickType: 'button', label: (btn.textContent ?? '').trim() }
  }

  const menuArea = el.closest('.menu-scroll-area')
  if (menuArea) {
    const node = el.closest('.tiny-tree-node, .custom-menu-node, .tiny-dropdown-item')
    if (node) {
      return { clickType: 'menu', label: (node.textContent ?? '').trim() }
    }
  }

  return null
}

function sendReport(payload: ReportPayload): Promise<unknown> {
  const body = { ...trackParams, ...payload }
  return requestClient.post(reportUrl, body).catch((error: unknown) => {
    if (!hasWarnedTrackFailure) {
      hasWarnedTrackFailure = true
      console.warn('[plugin-track] Operation log request failed; tracking will not interrupt the page.', error)
    }
    return undefined
  })
}

export default () =>
  ({
    onAppCreated({ router, config }) {
      const trackConfig: TrackConfig = config?.track ?? {}
      if (!trackConfig.baseUrl) return

      const env = (import.meta as unknown as { env: { DEV?: boolean; VITE_PROVIDER_ID?: string } }).env
      if (env.DEV && trackConfig.isDev !== true) return
      const tenant = Number(env.VITE_PROVIDER_ID) || 0
      reportUrl = `${trackConfig.baseUrl}/opOperateLog`
      trackParams = { tenant, ...trackConfig.params }

      let enterTime = Date.now()
      let currentPath = router.currentRoute?.value?.path ?? ''

      router.afterEach((to: { path: string }) => {
        if (currentPath === to.path) {
          enterTime = Date.now()
          return
        }

        const duration = Date.now() - enterTime
        const { userName } = getUserInfo()

        sendReport(
          buildReport(userName, {
            eventType: 'stayTime',
            eventTitle: '停留时间',
            from: currentPath,
            to: to.path,
            eventContent: duration,
          })
        )

        enterTime = Date.now()
        currentPath = to.path
      })

      document.addEventListener(
        'click',
        (e: MouseEvent) => {
          const target = e.target as HTMLElement | null
          if (!target) return

          const hit = resolveClickTarget(target)
          if (!hit) return

          const { userName } = getUserInfo()
          sendReport(
            buildReport(userName, {
              eventType: 'click',
              eventTitle: '点击',
              clickType: hit.clickType,
              eventCount: hit.label,
            })
          )
        },
        true
      )
    },
    exports: ['track', 'useTrack'],
  }) as RuntimePlugin

export const track = {
  report: (eventData: Record<string, unknown>): void => {
    const { userName } = getUserInfo()
    sendReport(buildReport(userName, eventData))
  },
}

export function useTrack() {
  return track
}
