import type { HookConfig } from '../types'

/**
 * Hook 排序
 *
 * 排序规则：
 * 1. stage 小的优先
 * 2. before 指定的在前
 * 3. after 指定的在后
 * 4. 注册顺序
 */
export function sortHooks(hooks: HookConfig[]): HookConfig[] {
  if (hooks.length === 0) return []

  // Keep each hook instance; do not dedupe by pluginId.
  const sorted = hooks
    .map((hook, index) => ({ hook, index }))
    .sort((a, b) => {
      const stageA = a.hook.stage ?? 0
      const stageB = b.hook.stage ?? 0
      return stageA - stageB || a.index - b.index
    })

  const normalizePluginIds = (value?: string | string[]) =>
    Array.isArray(value) ? value : value ? [value] : []

  const findTargetIndices = (pluginIds: string[], currentIndex: number) => {
    if (pluginIds.length === 0) {
      return []
    }

    const targetSet = new Set(pluginIds)
    const indices: number[] = []

    for (let i = 0; i < sorted.length; i += 1) {
      if (i === currentIndex) {
        continue
      }

      if (targetSet.has(sorted[i].hook.pluginId || '')) {
        indices.push(i)
      }
    }

    return indices
  }

  // Resolve before/after constraints with stable, bounded reordering.
  let changed = true
  let guard = 0
  const maxIterations = sorted.length * sorted.length

  while (changed && guard < maxIterations) {
    changed = false
    guard += 1

    for (let i = 0; i < sorted.length; i += 1) {
      const current = sorted[i]

      const afterIds = normalizePluginIds(current.hook.after)
      const afterTargetIndices = findTargetIndices(afterIds, i)
      if (afterTargetIndices.length > 0) {
        const maxAfterIndex = Math.max(...afterTargetIndices)
        if (i < maxAfterIndex) {
          const [moved] = sorted.splice(i, 1)
          sorted.splice(maxAfterIndex, 0, moved)
          changed = true
          break
        }
      }

      const beforeIds = normalizePluginIds(current.hook.before)
      const beforeTargetIndices = findTargetIndices(beforeIds, i)
      if (beforeTargetIndices.length > 0) {
        const minBeforeIndex = Math.min(...beforeTargetIndices)
        if (i > minBeforeIndex) {
          const [moved] = sorted.splice(i, 1)
          sorted.splice(minBeforeIndex, 0, moved)
          changed = true
          break
        }
      }
    }
  }

  return sorted.map((item) => item.hook)
}

/**
 * 过滤被跳过的插件的 hooks
 */
export function filterSkippedHooks(hooks: HookConfig[], skipPluginIds: Set<string>): HookConfig[] {
  return hooks.filter((hook) => {
    if (!hook.pluginId) return true
    return !skipPluginIds.has(hook.pluginId)
  })
}

/**
 * 按插件 ID 分组 hooks
 */
export function groupHooksByPlugin(hooks: HookConfig[]): Record<string, HookConfig[]> {
  const groups: Record<string, HookConfig[]> = {}

  hooks.forEach((hook) => {
    const pluginId = hook.pluginId || 'unknown'
    if (!groups[pluginId]) {
      groups[pluginId] = []
    }
    groups[pluginId].push(hook)
  })

  return groups
}
