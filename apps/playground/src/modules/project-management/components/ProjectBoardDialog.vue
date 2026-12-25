<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Progress as TinyProgress,
  Button as TinyButton,
  Tooltip as TinyTooltip,
  Input as TinyInput,
  Option as TinyOption,
  Select as TinySelect,
  Tag as TinyTag,
} from '@opentiny/vue'
import { IconChevronRight, IconClose, IconDeleted, IconNoData, IconReplace } from '@opentiny/vue-icon'
import type { CoreTechnology, Project } from '../../technical-management/data/technical-management'

const CloseIcon = IconClose()
const ChevronRightIcon = IconChevronRight()
const ReplaceIcon = IconReplace()
const DelIcon = IconDeleted()
const NoDataIcon = IconNoData()

const props = defineProps<{
  project: Project
  technologies: CoreTechnology[]
  attachments: Record<string, string>[]
}>()
const emit = defineEmits<{ close: []; openTechnology: [id: string]; openWeekly: [] }>()

import { boardProfileByName, boardSnapshot, boardTechnicalProfiles } from './boardSnapshot'
const snapshot = computed(() => boardSnapshot(props.project.id, props.technologies))
const entry = (id: string) => snapshot.value?.entries.find((x) => x.id === id)
const technologies = computed(() => snapshot.value?.technologies ?? props.technologies)
const metricTech = computed(
  () => snapshot.value?.entries.map((x) => x.technology) ?? props.technologies
)
const root = ref<HTMLElement>()
const isFullscreen = ref(false)
let previousFocus: Element | null = null
let previousOverflow = ''

const decisionKey = 'rd.project.board.decision.v1.' + props.project.id
const decision = ref(''),
  decisionDraft = ref(''),
  decisionError = ref('')
const editingDecision = ref(false)
function startDecisionEdit() {
  draft.value = layout.value
    ? layout.value.map((group, section) =>
        section === 3 ? normalizeComputeKeys([...group]) : [...group]
      )
    : defaults()
  decisionDraft.value = decision.value
  decisionError.value = ''
  closePicker()
  editingDecision.value = true
}
function cancelEdit() {
  closePicker()
  editingDecision.value = false
}
function saveDecision() {
  try {
    localStorage.setItem(
      configKey,
      JSON.stringify({ layout: draft.value, decision: decisionDraft.value.trim() })
    )
  } catch {
    decisionError.value = '本地存储空间不足，保存失败'
    return
  }
  layout.value = draft.value.map((group) => [...group])
  decision.value = decisionDraft.value.trim()
  closePicker()
  editingDecision.value = false
}
function achieved(target: string, current: string) {
  const number = (s: string) => parseFloat(s.replace(/[^0-9.-]/g, ''))
  const t = number(target),
    c = number(current)
  if (!Number.isFinite(t) || !Number.isFinite(c)) return null
  return /≤|</.test(target) ? c <= t : c >= t
}
const indicators = computed(() =>
  metricTech.value.flatMap((t) =>
    t.indicators.map((m) => ({
      ...m,
      id: t.id,
      tag: entry(t.id)?.tag ?? t.name + '功能模块',
      met: achieved(m.target, m.current),
    }))
  )
)
const samples = computed(
  () =>
    snapshot.value?.entries.map((x) => x.sample) ??
    props.technologies
      .filter((t) => t.data)
      .map((t) => {
        const match = t.data.match(/([\d,.]+)\s*(万?\S*)$/)
        const count = match?.[1] || '—',
          unit = match?.[2] || ''
        const status = t.data.includes('已标注')
          ? '已标注'
          : t.data.includes('样本')
            ? '已采集'
            : ''
        return {
          id: t.id,
          tag: t.name,
          name: t.data
            .replace(/已标注|已采集/g, '')
            .replace(match?.[0] || '', '')
            .trim(),
          count,
          unit,
          status,
        }
      })
)
const resources = computed(() => {
  if (snapshot.value) return snapshot.value.resources
  const result = new Map<
    string,
    { id: string; name: string; train: number; infer: number; techs: string[] }
  >()
  for (const t of props.technologies) {
    for (const [key, raw] of [
      ['train', t.trainingCompute],
      ['infer', t.inferenceCompute],
    ] as const) {
      const match = raw.match(/^(.+?)\s*[×x*]\s*(\d+)/)
      if (!match) continue
      const name = match[1].trim()
      const item = result.get(name) ?? { name, id: t.id, train: 0, infer: 0, techs: [] as string[] }
      item[key] += Number(match[2])
      if (!item.techs.includes(t.name)) item.techs.push(t.name)
      result.set(name, item)
    }
  }
  return [...result.values()]
})
const risks = computed(
  () =>
    snapshot.value?.risks ??
    props.technologies
      .filter((t) => t.risk && !t.risk.startsWith('暂无'))
      .map((t) => {
        const m = t.indicators[0]
        return {
          id: t.id,
          alert: t.health !== '正常',
          issue: t.name + '：' + t.risk.replace(/。$/, ''),
          cause: m ? m.name + ' ' + m.current + m.unit + '，目标 ' + m.target + m.unit : '待补录',
        }
      })
)
const boardRiskRows = computed(() => {
  const rows = risks.value.slice(0, 3)
  return Array.from({ length: 3 }, (_, index) => rows[index] ?? null)
})
const projectId = props.project.id
const configKey = 'rd.project.board.config.v1.' + projectId + (snapshot.value ? '.snapshot' : '')
const pools = computed(() => [
  indicators.value.map((m) => ({
    key: m.id + '|' + m.name,
    label: m.name,
    group: m.tag,
    hint: m.tag,
  })),
  technologies.value.map((t) => ({
    key: t.id,
    label: t.name,
    group: t.category,
    hint: t.category,
  })),
  samples.value.map((s) => ({
    key: s.id,
    label: s.name,
    group: s.tag,
    hint: s.tag,
  })),
  resources.value.map((r) => {
    const tag = 'tag' in r && r.tag ? r.tag : r.name.includes('边缘') ? '边缘' : 'GPU'
    return {
      key: 'key' in r && r.key ? r.key : r.name,
      label: r.name,
      group: tag,
      hint: tag,
    }
  }),
])
const layout = ref<string[][] | null>(null)
const draft = ref<string[][]>([])
function defaults() {
  return pools.value.map((list) => Array.from({ length: 3 }, (_, i) => list[i]?.key ?? ''))
}
function changeSlot(section: number, index: number, value: string) {
  const group = draft.value[section]
  const duplicate = group.indexOf(value)
  if (value && duplicate >= 0) group[duplicate] = group[index]
  group[index] = value
}
const picker = ref<{ section: number; slot: number } | null>(null)
const pickerStyle = ref<Record<string, string>>({})
function slotKeys(section: number) {
  const source = editingDecision.value
    ? (draft.value[section] ?? ['', '', ''])
    : (layout.value?.[section] ?? pools.value[section].slice(0, 3).map((item) => item.key))
  return [0, 1, 2].map((index) => source[index] || '')
}
function emptyCardLabel(section: number) {
  if (editingDecision.value) return '添加卡片'
  return ['请添加指标', '请添加技术', '请添加数据', '请添加算力'][section]
}
function closePicker() {
  picker.value = null
}
function togglePicker(section: number, slot: number, event: MouseEvent) {
  if (picker.value?.section === section && picker.value.slot === slot) {
    closePicker()
    return
  }
  const trigger = (event.currentTarget || event.target) as HTMLElement
  const card = trigger.closest('.pb-tile-slot') as HTMLElement | null
  const rect = (card || trigger).getBoundingClientRect()
  const width = 300
  const height = 320
  let left = rect.left
  let top = rect.top + 48
  if (left + width > window.innerWidth - 12) left = window.innerWidth - width - 12
  if (left < 12) left = 12
  if (top + height > window.innerHeight - 12) top = Math.max(12, window.innerHeight - height - 12)
  pickerStyle.value = {
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
  }
  picker.value = { section, slot }
}
function replaceSlot(key: string) {
  if (!picker.value) return
  changeSlot(picker.value.section, picker.value.slot, key)
  closePicker()
}
function removeSlot(section: number, slot: number) {
  changeSlot(section, slot, '')
  closePicker()
}
const pickerTitle = computed(() => {
  const titles = ['选择指标', '选择技术', '选择数据', '选择算力']
  return titles[picker.value?.section ?? 0]
})
const pickerItems = computed(() => {
  if (!picker.value) return []
  return pools.value[picker.value.section]
})
const pickerCurrent = computed(() =>
  picker.value ? draft.value[picker.value.section]?.[picker.value.slot] || '' : ''
)
function onPickerPointer(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (!picker.value || !target) return
  if (target.closest('.pb-card-picker, .pb-card-action')) return
  closePicker()
}
function resourceKey(item: { name: string; key?: string }) {
  return item.key || item.name
}
function normalizeComputeKeys(keys: string[]) {
  const items = resources.value
  const byKey = new Set(items.map((item) => resourceKey(item)))
  const byName = new Map(items.map((item) => [item.name, resourceKey(item)]))
  const legacy: Record<string, string> = {
    H20: 'compute-1',
    A800: 'compute-2',
    '16 核': 'compute-3',
    '16核': 'compute-3',
  }
  return keys.map((key) => {
    if (!key || byKey.has(key)) return key
    if (legacy[key] && byKey.has(legacy[key])) return legacy[key]
    return byName.get(key) ?? key
  })
}
function chosen<T>(section: number, items: T[]): T[] {
  const keys = editingDecision.value ? draft.value[section] : layout.value?.[section]
  if (!keys) return items.slice(0, 3)
  const resolved = section === 3 ? normalizeComputeKeys(keys) : keys
  return resolved.flatMap((key) => {
    const index = pools.value[section].findIndex((item) => item.key === key)
    return index < 0 ? [] : [items[index]]
  })
}
const shownIndicators = computed(() => chosen(0, indicators.value))
const shownTech = computed(() => chosen(1, technologies.value))
const shownSamples = computed(() => chosen(2, samples.value))
const shownResources = computed(() => chosen(3, resources.value))
function indicatorByKey(key: string) {
  return indicators.value.find((m) => m.id + '|' + m.name === key)
}
function techByKey(key: string) {
  return technologies.value.find((t) => t.id === key)
}
function sampleByKey(key: string) {
  return samples.value.find((s) => s.id === key)
}
function resourceByKey(key: string) {
  return resources.value.find((r) => resourceKey(r) === key)
}
const drill = ref<HTMLDialogElement>()
const notice = ref<HTMLDialogElement>()
const achievement = ref('全部'),
  base = ref(''),
  active = ref(''),
  sourceKey = ref(''),
  drillFrom = ref('')
const imageTitle = ref('')
const images = computed(() =>
  props.attachments.filter(
    (img) =>
      img.图片 &&
      (imageTitle.value === '架构图'
        ? [img.名称, img.类别, img.描述].join('').includes('架构')
        : [img.名称, img.描述].join('').includes(imageTitle.value.slice(0, -2)))
  )
)
function guardCancel(e: Event) {
  if (riskDraft.value) e.preventDefault()
}
function drawing(name: string) {
  imageTitle.value = name
  notice.value?.showModal()
}
const riskKey = 'rd.project.board.risks.v1.' + projectId
type RiskNote = { reason: string; solution: string; plan: string }
const notes = ref<Record<string, RiskNote>>({})
const riskValues = computed(() =>
  Object.fromEntries(risks.value.map((x) => [x.id, notes.value[x.id] ?? entry(x.id)?.risk]))
)
const riskDraft = ref<RiskNote | null>(null)
const riskError = ref('')
function findBoardTech(id: string, name?: string) {
  return (
    shownTech.value.find((item) => item.id === id) ??
    technologies.value.find((item) => item.id === id) ??
    metricTech.value.find((item) => item.id === id) ??
    props.technologies.find((item) => item.id === id || (!!name && item.name === name)) ??
    null
  )
}
function buildDetailRow(
  technology: CoreTechnology,
  key: string,
  patch?: {
    module?: string
    metricName?: string
    metricCurrent?: string
    metricTarget?: string
    metricUnit?: string
    metricPrev?: string
  }
) {
  const profile = boardProfileByName(technology.name, projectId)
  const note = notes.value[technology.id]
  if (profile) {
    const metric = {
      ...profile.metric,
      name: patch?.metricName || profile.metric.name,
      current: patch?.metricCurrent || profile.metric.current,
      targetText: patch?.metricTarget
        ? patch.metricTarget + (patch.metricUnit || '')
        : profile.metric.targetText,
      prev: patch?.metricPrev || profile.metric.prev,
    }
    const met = achieved(metric.targetText, metric.current)
    return {
      key,
      id: technology.id,
      name: technology.name,
      status: technology.status,
      health: technology.health,
      module: patch?.module || (profile.name === '归因算法' ? '缺陷检测模块' : `${profile.name}模块`),
      unit: patch?.metricUnit || (metric.targetText.includes('%') ? '%' : ''),
      result: met === null ? '待补录' : met ? '已达成' : '未达成',
      metric: {
        name: metric.name,
        targetText: metric.targetText,
        current: metric.current,
        prev: metric.prev,
      },
      algo: profile.algo,
      data: profile.data,
      power: profile.power,
      detail: { ...profile, metric },
      risk: {
        problem: profile.risk.problem,
        reason: note?.reason || profile.risk.reason,
        solution: note?.solution || profile.risk.solution,
        plan: note?.plan || profile.risk.plan.join('；'),
      },
    }
  }
  const indicator =
    technology.indicators.find((item) => item.name === patch?.metricName) ?? technology.indicators[0]
  const met = indicator ? achieved(indicator.target, indicator.current) : null
  return {
    key,
    id: technology.id,
    name: technology.name,
    status: technology.status,
    health: technology.health,
    module: patch?.module || entry(technology.id)?.tag || technology.name + '功能模块',
    unit: patch?.metricUnit || indicator?.unit || '',
    result: met === null ? '待补录' : met ? '已达成' : '未达成',
    metric: {
      name: patch?.metricName || indicator?.name || '—',
      targetText: patch?.metricTarget
        ? patch.metricTarget + (patch.metricUnit || '')
        : indicator?.target
          ? indicator.target + indicator.unit
          : '—',
      current: patch?.metricCurrent || indicator?.current || '—',
      prev: patch?.metricPrev || indicator?.previous || '—',
    },
    algo: {
      model: technology.algorithm || '—',
      badge: technology.category,
      points: technology.principle,
      params: entry(technology.id)?.params || '—',
      src: '—',
    },
    data: {
      format: '—',
      source: entry(technology.id)?.sample.tag || '—',
      collected: entry(technology.id)
        ? entry(technology.id)!.sample.count + entry(technology.id)!.sample.unit
        : '—',
    },
    power: {
      trainCard: '—',
      trainCount: '—',
      inferCard: '—',
      inferCount: '—',
      format: '—',
      scale: '—',
      deploy: '—',
    },
    detail: {
      metric: {
        targetText: indicator?.target ? indicator.target + indicator.unit : '—',
        bench: entry(technology.id)?.bench || '—',
        date: '',
      },
      algo: { src: '—' },
    },
    risk: {
      problem: technology.risk,
      reason: note?.reason || entry(technology.id)?.risk.cause || '',
      solution: note?.solution || entry(technology.id)?.risk.solution || '',
      plan: note?.plan || entry(technology.id)?.risk.plan || '',
    },
  }
}
const allRows = computed(() =>
  snapshot.value
    ? [
        ...shownIndicators.value.flatMap((item) => {
          const technology = findBoardTech(item.id)
          return technology
            ? [
                buildDetailRow(technology, `indicator|${item.id}|${item.name}`, {
                  module: item.tag,
                  metricName: item.name,
                  metricCurrent: item.current,
                  metricTarget: item.target,
                  metricUnit: item.unit,
                  metricPrev: item.previous,
                }),
              ]
            : []
        }),
        ...shownTech.value.map((item) => buildDetailRow(item, `tech|${item.id}`)),
        ...shownSamples.value.flatMap((item) => {
          const technology = findBoardTech(item.id)
          return technology ? [buildDetailRow(technology, `data|${item.id}`)] : []
        }),
        ...shownResources.value.flatMap((item) => {
          const technology = findBoardTech(item.id, item.techs[0])
          return technology ? [buildDetailRow(technology, `compute|${item.name}`)] : []
        }),
      ]
    : metricTech.value.flatMap((t) => {
    const parts = (value: string) => value.split(/\s*[×*]\s*/)
    const train = parts(t.trainingCompute),
      infer = parts(t.inferenceCompute)
    const sample = samples.value.find((s) => s.id === t.id)
    const note = notes.value[t.id]
    return (
      t.indicators.length
        ? t.indicators
        : [{ name: '—', target: '', current: '', previous: '', unit: '' }]
    ).map((m, i) => {
      const met = achieved(m.target, m.current)
      const cause = m.current
        ? m.name + ' ' + m.current + m.unit + '，目标 ' + m.target + m.unit
        : ''
      return {
        key: t.id + '|' + i,
        id: t.id,
        name: t.name,
        status: t.status,
        health: t.health,
        module: entry(t.id)?.tag ?? t.name + '功能模块',
        unit: m.unit,
        result: met === null ? '待补录' : met ? '已达成' : '未达成',
        metric: {
          name: m.name,
          targetText: m.target ? m.target + m.unit : '—',
          current: m.current || '—',
          prev: m.previous ? m.previous + m.unit : '—',
        },
        algo: {
          model: t.algorithm || '—',
          badge: t.category,
          points: t.principle,
          params: '—',
          src: '—',
        },
        data: {
          format: '—',
          source:
            entry(t.id)?.sample.tag ??
            (t.data?.match(/来源[：:]\s*([^，,；;\n]+)/)?.[1]?.trim() || '—'),
          collected: sample?.status === '已采集' ? sample.count + sample.unit : '—',
        },
        power: {
          quotas: snapshot.value?.resources.filter((x) => x.techs.includes(t.name)),
          trainCard: train[0] || '—',
          trainCount: train[1] || '—',
          inferCard: infer[0] || '—',
          inferCount: infer[1] || '—',
          format: '—',
          scale: '—',
          deploy: '—',
        },
        detail: {
          metric: {
            targetText: m.target ? m.target + m.unit : '—',
            bench: entry(t.id)?.bench || '—',
            date: '',
          },
          algo: {
            src: '—',
          },
        },
        risk: {
          problem: t.risk,
          reason: note?.reason || entry(t.id)?.risk.cause || cause,
          solution: note?.solution || entry(t.id)?.risk.solution || '',
          plan: note?.plan || entry(t.id)?.risk.plan || '',
        },
      }
    })
    })
  )
const rows = computed(() => {
  const list = allRows.value
  if (list.length <= 5) return list
  const picked = list.slice(0, 5)
  const source = list.find((row) => row.key === sourceKey.value)
  if (source && !picked.some((row) => row.key === source.key)) return [source, ...picked.slice(0, 4)]
  return picked
})
const visibleRows = computed(() =>
  rows.value.filter(
    (r) =>
      (achievement.value === '全部' || r.result === achievement.value) &&
      (!base.value || r.algo.model === base.value)
  )
)
watch(visibleRows, (visible) => {
  if (active.value && !visible.some((row) => row.key === active.value)) active.value = ''
})
const selected = computed(() => visibleRows.value.find((r) => r.key === active.value))
function selectRow(key: string) {
  if (riskDraft.value) return
  active.value = active.value === key ? '' : key
}
function resetFilters() {
  if (riskDraft.value) return
  achievement.value = '全部'
  base.value = ''
}
function resolveSourceKey(key: string) {
  if (allRows.value.some((row) => row.key === key)) return key
  const id = key.startsWith('risk|') ? key.slice(5) : key
  return allRows.value.find((row) => row.id === id)?.key ?? ''
}
function fitDrill() {
  const panel = drill.value
  const cards = root.value?.querySelector('.pb-quad')
  const table = root.value?.querySelector('.pb-risk')
  if (!panel?.open || !cards || !table) return
  const start = cards.getBoundingClientRect()
  const end = table.getBoundingClientRect()
  panel.style.top = `${Math.round(start.top)}px`
  panel.style.left = `${Math.round(start.left)}px`
  panel.style.width = `${Math.round(start.width)}px`
  panel.style.height = `${Math.round(end.bottom - start.top)}px`
  panel.style.maxHeight = panel.style.height
}
function moduleHasRed(key: string) {
  if (key.startsWith('indicator|')) {
    const [, id, name] = key.split('|')
    const item =
      shownIndicators.value.find((entry) => entry.id === id && entry.name === name) ??
      indicators.value.find((entry) => entry.id === id && entry.name === name)
    return item?.met === false
  }
  if (key.startsWith('data|')) {
    const sample = shownSamples.value.find((item) => item.id === key.slice(5))
      ?? samples.value.find((item) => item.id === key.slice(5))
    return !!sample && 'alert' in sample && !!sample.alert
  }
  if (key.startsWith('risk|')) {
    const row = risks.value.find((item) => item.id === key.slice(5))
    return !!row && (row.alert || !!snapshot.value)
  }
  return false
}
const sourceHasRed = computed(() => moduleHasRed(drillFrom.value))
function highlightAlert(row: { key: string; result: string }) {
  if (row.key === sourceKey.value) return sourceHasRed.value
  return row.result === '未达成'
}
function statusTagType(status: string) {
  if (status === '交付') return 'success'
  if (status === '试用') return 'warning'
  return 'info'
}
function openDrill(key: string) {
  if (editingDecision.value) return
  resetFilters()
  active.value = ''
  drillFrom.value = key
  sourceKey.value = resolveSourceKey(key)
  drill.value?.showModal()
  nextTick(() => {
    fitDrill()
    drill.value
      ?.querySelector<HTMLElement>(`tr[data-row-key="${CSS.escape(sourceKey.value)}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  })
}
function editTech(id: string) {
  if (riskDraft.value) return
  drill.value?.close()
  emit('openTechnology', id)
}
function editRisk() {
  if (!selected.value) return
  const { reason, solution, plan } = selected.value.risk
  riskError.value = ''
  riskDraft.value = { reason, solution, plan }
}
function saveRisk() {
  if (!selected.value || !riskDraft.value) return
  const next = { ...notes.value, [selected.value.id]: { ...riskDraft.value } }
  try {
    localStorage.setItem(riskKey, JSON.stringify(next))
  } catch {
    riskError.value = '保存失败，请检查本地存储空间'
    return
  }
  notes.value = next
  riskDraft.value = null
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else root.value?.requestFullscreen?.()
}
function syncFullscreen() {
  isFullscreen.value = document.fullscreenElement === root.value
  fitDrill()
}
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (notice.value?.open || drill.value?.open || event.defaultPrevented) return
  if (picker.value) {
    closePicker()
    return
  }
  if (editingDecision.value) {
    cancelEdit()
    return
  }
  if (!document.fullscreenElement) emit('close')
}

onMounted(async () => {
  try {
    const saved = JSON.parse(localStorage.getItem(configKey) || 'null')
    if (
      Array.isArray(saved?.layout) &&
      saved.layout.length === 4 &&
      saved.layout.every((a: unknown) => Array.isArray(a) && a.length === 3)
    )
      layout.value = saved.layout.map((group: string[], section: number) =>
        section === 3 ? normalizeComputeKeys(group) : group
      )
    decision.value =
      saved?.decision ?? localStorage.getItem(decisionKey) ?? snapshot.value?.decision ?? ''
    notes.value = JSON.parse(localStorage.getItem(riskKey) || '{}') || {}
  } catch {
    decision.value = ''
  }
  previousFocus = document.activeElement
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', fitDrill)
  document.addEventListener('mousedown', onPickerPointer)
  document.addEventListener('fullscreenchange', syncFullscreen)
  await nextTick()
  root.value?.querySelector<HTMLButtonElement>('.pb-return')?.focus()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', fitDrill)
  document.removeEventListener('mousedown', onPickerPointer)
  document.removeEventListener('fullscreenchange', syncFullscreen)
  if (document.fullscreenElement) document.exitFullscreen()
  document.body.style.overflow = previousOverflow
  ;(previousFocus as HTMLElement | null)?.focus?.()
})
</script>

<template>
  <Teleport to="body">
    <div
      ref="root"
      class="pb boe-app-layout is-bg-current"
      :class="{ 'is-editing': editingDecision }"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pb-title"
    >
      <header class="pb-head">
        <div class="pb-head-main">
          <h2 id="pb-title">
            {{ project.name }}<span class="pb-status">{{ project.status }}</span>
          </h2>
        </div>
        <div class="pb-head-actions">
          <TinyButton class="pb-btn" @click="emit('openWeekly')">返回周报</TinyButton>
          <TinyButton class="pb-btn pb-return" aria-label="返回项目详情" @click="emit('close')">
            返回
          </TinyButton>
          <TinyButton class="pb-btn" @click="toggleFullscreen">{{
            isFullscreen ? '退出全屏' : '全屏'
          }}</TinyButton>
          <template v-if="editingDecision">
            <TinyButton class="pb-btn" @click="cancelEdit">取消</TinyButton>
            <TinyButton class="pb-btn pb-btn--primary" type="primary" @click="saveDecision">
              保存
            </TinyButton>
          </template>
          <TinyButton
            v-else
            class="pb-btn pb-btn--primary"
            type="primary"
            aria-label="编辑看板"
            @click="startDecisionEdit"
            >编辑</TinyButton
          >
        </div>
      </header>

      <div class="pb-body">
        <div class="pb-quad">
          <section
            v-for="(title, i) in ['技术指标', '核心技术', '数据', '算力配额']"
            :key="title"
            class="pb-section card-container"
          >
            <header>
              <span class="pb-no">0{{ i + 1 }}</span>
              <h3>{{ title }}</h3>
              <TinyButton
                v-if="i === 1"
                class="pb-tech-image-button"
                size="mini"
                @click="drawing('架构图')"
                >架构图</TinyButton
              >
            </header>
            <div class="pb-tiles pb-card-grid">
              <template v-if="i === 0">
                <div
                  v-for="(slotKey, slot) in slotKeys(0)"
                  :key="'indicator-' + slot"
                  class="pb-tile-slot"
                >
                  <button
                    v-if="indicatorByKey(slotKey)"
                    class="pb-tile is-indicator"
                    @click="openDrill('indicator|' + indicatorByKey(slotKey)!.id + '|' + indicatorByKey(slotKey)!.name)"
                  >
                    <span class="pb-tile-top"
                      ><span class="pb-tag" :title="indicatorByKey(slotKey)!.tag">{{
                        indicatorByKey(slotKey)!.tag
                      }}</span></span
                    >
                    <span class="pb-tile-main"
                      ><span class="pb-tile-name">{{ indicatorByKey(slotKey)!.name }}</span
                      ><span
                        class="pb-value"
                        :class="{
                          'is-success': indicatorByKey(slotKey)!.met,
                          'is-danger': indicatorByKey(slotKey)!.met === false,
                        }"
                        >{{ indicatorByKey(slotKey)!.current
                        }}<small>{{ indicatorByKey(slotKey)!.unit }}</small
                        ><small v-if="snapshot">当期值</small></span
                      ></span
                    >
                    <span
                      class="pb-meta-grid"
                      :style="
                        snapshot ? { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' } : undefined
                      "
                      ><span class="is-target"
                        ><small>目标值</small>{{ indicatorByKey(slotKey)!.target }}
                        {{ indicatorByKey(slotKey)!.unit }}</span
                      ><span v-if="!snapshot"
                        ><small>上期值</small>{{ indicatorByKey(slotKey)!.previous }}
                        {{ indicatorByKey(slotKey)!.unit }}</span
                      ><span class="is-benchmark"
                        ><small>竞品值</small
                        >{{ entry(indicatorByKey(slotKey)!.id)?.bench || '—' }}</span
                      ></span
                    >
                  </button>
                  <div v-else class="pb-tile pb-tile--empty">
                    <NoDataIcon aria-hidden="true" />
                    <span>{{ emptyCardLabel(0) }}</span>
                  </div>
                  <div v-if="editingDecision" class="pb-card-actions">
                    <button
                      type="button"
                      class="pb-card-action"
                      aria-label="替换卡片"
                      @click.stop="togglePicker(0, slot, $event)"
                    >
                      <ReplaceIcon aria-hidden="true" />
                    </button>
                    <span v-if="slotKey" class="pb-card-actions-split" aria-hidden="true"></span>
                    <button
                      v-if="slotKey"
                      type="button"
                      class="pb-card-action"
                      aria-label="移除卡片"
                      @click.stop="removeSlot(0, slot)"
                    >
                      <DelIcon aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </template>
              <template v-else-if="i === 1">
                <div
                  v-for="(slotKey, slot) in slotKeys(1)"
                  :key="'tech-' + slot"
                  class="pb-tile-slot"
                >
                  <div
                    v-if="techByKey(slotKey)"
                    role="button"
                    tabindex="0"
                    class="pb-tile is-tech"
                    @keydown.enter.self="openDrill('tech|' + techByKey(slotKey)!.id)"
                    @keydown.space.self.prevent="openDrill('tech|' + techByKey(slotKey)!.id)"
                    @click="openDrill('tech|' + techByKey(slotKey)!.id)"
                  >
                    <span class="pb-tile-top pb-tech-top">
                      <span class="pb-tech-media">
                        <span class="pb-tag" :title="techByKey(slotKey)!.category">{{
                          techByKey(slotKey)!.category
                        }}</span>
                      </span>
                      <TinyButton
                        v-if="!editingDecision"
                        class="pb-tech-original-button"
                        size="mini"
                        :aria-label="techByKey(slotKey)!.name + '原图'"
                        @click.stop="drawing(techByKey(slotKey)!.name + '原图')"
                        >原图</TinyButton
                      >
                    </span>
                    <span class="pb-tile-main"
                      ><span class="pb-tile-name">{{ techByKey(slotKey)!.name }}</span
                      ><span class="pb-model"
                        >{{
                          techByKey(slotKey)!.algorithm === '—'
                            ? '模型 —'
                            : techByKey(slotKey)!.algorithm
                        }}
                        <span class="pb-model-param">{{
                          entry(techByKey(slotKey)!.id)?.params
                        }}</span></span
                      ></span
                    >
                    <span class="pb-meta-rows"
                      ><span
                        ><small>自研要点</small
                        ><TinyTooltip :content="techByKey(slotKey)!.principle" placement="top"
                          ><span class="pb-ellipsis">{{
                            techByKey(slotKey)!.principle
                          }}</span></TinyTooltip
                        ></span
                      ><span
                        ><small>协同部门</small
                        ><span class="pb-ellipsis" :title="techByKey(slotKey)!.department">{{
                          techByKey(slotKey)!.department
                        }}</span></span
                      ></span
                    >
                  </div>
                  <div v-else class="pb-tile pb-tile--empty">
                    <NoDataIcon aria-hidden="true" />
                    <span>{{ emptyCardLabel(1) }}</span>
                  </div>
                  <div v-if="editingDecision" class="pb-card-actions">
                    <button
                      type="button"
                      class="pb-card-action"
                      aria-label="替换卡片"
                      @click.stop="togglePicker(1, slot, $event)"
                    >
                      <ReplaceIcon aria-hidden="true" />
                    </button>
                    <span v-if="slotKey" class="pb-card-actions-split" aria-hidden="true"></span>
                    <button
                      v-if="slotKey"
                      type="button"
                      class="pb-card-action"
                      aria-label="移除卡片"
                      @click.stop="removeSlot(1, slot)"
                    >
                      <DelIcon aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </template>
              <template v-else-if="i === 2">
                <div
                  v-for="(slotKey, slot) in slotKeys(2)"
                  :key="'data-' + slot"
                  class="pb-tile-slot"
                >
                  <button
                    v-if="sampleByKey(slotKey)"
                    class="pb-tile"
                    @click="openDrill('data|' + sampleByKey(slotKey)!.id)"
                  >
                    <span class="pb-tile-top"
                      ><span class="pb-tag">{{ sampleByKey(slotKey)!.tag }}</span></span
                    >
                    <span class="pb-tile-main"
                      ><span class="pb-tile-name">{{ sampleByKey(slotKey)!.name }}</span
                      ><template v-if="'progress' in sampleByKey(slotKey)!"
                        ><span class="pb-progress-block">
                          <span class="pb-progress-summary">
                            <span>标注进度</span>
                            <span class="pb-progress-value">{{
                              sampleByKey(slotKey)!.progress === null
                                ? '—'
                                : sampleByKey(slotKey)!.progress.toFixed(1) + '%'
                            }}</span>
                          </span>
                          <TinyProgress
                            style="width: 100%"
                            :percentage="Math.min(100, sampleByKey(slotKey)!.progress ?? 0)"
                            :show-text="false"
                            :status="sampleByKey(slotKey)!.alert ? 'exception' : undefined"
                          /> </span
                      ></template
                      ><span v-else class="pb-value"
                        >{{ sampleByKey(slotKey)!.count
                        }}<small>{{ sampleByKey(slotKey)!.unit }}</small></span
                      ></span
                    >
                    <span class="pb-meta-grid"
                      ><span
                        v-for="(label, index) in ['已标注', '已采集', '目标体量']"
                        :key="label"
                        ><small>{{ label }}</small
                        >{{
                          'amounts' in sampleByKey(slotKey)!
                            ? sampleByKey(slotKey)!.amounts[index]
                            : sampleByKey(slotKey)!.status === label
                              ? sampleByKey(slotKey)!.count + sampleByKey(slotKey)!.unit
                              : '—'
                        }}</span
                      ></span
                    >
                  </button>
                  <div v-else class="pb-tile pb-tile--empty">
                    <NoDataIcon aria-hidden="true" />
                    <span>{{ emptyCardLabel(2) }}</span>
                  </div>
                  <div v-if="editingDecision" class="pb-card-actions">
                    <button
                      type="button"
                      class="pb-card-action"
                      aria-label="替换卡片"
                      @click.stop="togglePicker(2, slot, $event)"
                    >
                      <ReplaceIcon aria-hidden="true" />
                    </button>
                    <span v-if="slotKey" class="pb-card-actions-split" aria-hidden="true"></span>
                    <button
                      v-if="slotKey"
                      type="button"
                      class="pb-card-action"
                      aria-label="移除卡片"
                      @click.stop="removeSlot(2, slot)"
                    >
                      <DelIcon aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </template>
              <template v-else>
                <div
                  v-for="(slotKey, slot) in slotKeys(3)"
                  :key="'compute-' + slot"
                  class="pb-tile-slot"
                >
                  <button
                    v-if="resourceByKey(slotKey)"
                    class="pb-tile pb-resource-tile"
                    @click="openDrill('compute|' + resourceByKey(slotKey)!.name)"
                  >
                    <span class="pb-tile-top"
                      ><span class="pb-tag">{{
                        'tag' in resourceByKey(slotKey)! && resourceByKey(slotKey)!.tag
                          ? resourceByKey(slotKey)!.tag
                          : resourceByKey(slotKey)!.name.includes('边缘')
                            ? '边缘'
                            : 'GPU'
                      }}</span></span
                    >
                    <span class="pb-tile-main"
                      ><span class="pb-tile-name">{{ resourceByKey(slotKey)!.name }}</span
                      ><span
                        v-if="'cards' in resourceByKey(slotKey)! && resourceByKey(slotKey)!.cards"
                        class="pb-compute-metrics"
                        ><span class="pb-value"
                          >{{ resourceByKey(slotKey)!.cards }}<small>卡</small></span
                        ><i class="pb-compute-split" aria-hidden="true"></i
                        ><span class="pb-value"
                          >{{ resourceByKey(slotKey)!.pflops }}<small>PFLOPS</small></span
                        ></span
                      ><span v-else-if="'main' in resourceByKey(slotKey)!" class="pb-model">{{
                        resourceByKey(slotKey)!.main.join(' · ')
                      }}</span
                      ><span v-else class="pb-value"
                        >{{ resourceByKey(slotKey)!.train + resourceByKey(slotKey)!.infer
                        }}<small>{{
                          resourceByKey(slotKey)!.name.includes('边缘') ? '台' : '卡'
                        }}</small></span
                      ></span
                    >
                    <span class="pb-meta-rows"
                      ><span v-if="'usage' in resourceByKey(slotKey)! && resourceByKey(slotKey)!.usage"
                        ><small>累计</small
                        ><span
                          class="pb-ellipsis"
                          :title="
                            resourceByKey(slotKey)!.usage + ' ' + resourceByKey(slotKey)!.usageUnit
                          "
                          >{{ resourceByKey(slotKey)!.usage }}
                          {{ resourceByKey(slotKey)!.usageUnit }}</span
                        ></span
                      ><span v-else-if="'detail' in resourceByKey(slotKey)!"
                        ><small>累计</small
                        ><span class="pb-ellipsis" :title="resourceByKey(slotKey)!.detail">{{
                          resourceByKey(slotKey)!.detail
                        }}</span></span
                      ><span v-else
                        ><small>训练推理</small
                        ><span class="pb-ellipsis"
                          >训练 {{ resourceByKey(slotKey)!.train || '-' }} · 推理
                          {{ resourceByKey(slotKey)!.infer || '-' }}</span
                        ></span
                      ></span
                    >
                  </button>
                  <div v-else class="pb-tile pb-tile--empty">
                    <NoDataIcon aria-hidden="true" />
                    <span>{{ emptyCardLabel(3) }}</span>
                  </div>
                  <div v-if="editingDecision" class="pb-card-actions">
                    <button
                      type="button"
                      class="pb-card-action"
                      aria-label="替换卡片"
                      @click.stop="togglePicker(3, slot, $event)"
                    >
                      <ReplaceIcon aria-hidden="true" />
                    </button>
                    <span v-if="slotKey" class="pb-card-actions-split" aria-hidden="true"></span>
                    <button
                      v-if="slotKey"
                      type="button"
                      class="pb-card-action"
                      aria-label="移除卡片"
                      @click.stop="removeSlot(3, slot)"
                    >
                      <DelIcon aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </template>
            </div>
          </section>
        </div>
        <div class="pb-lower">
        <section class="pb-section pb-risk card-container">
          <header>
            <span class="pb-no">05</span>
            <h3>问题风险</h3>
            <small v-if="snapshot" class="is-danger">红色内容为风险项</small>
          </header>
          <div class="pb-risk-table">
            <table class="boe-table boe-table--outlined" aria-label="问题风险">
              <colgroup>
                <col style="width: 26%" />
                <col style="width: 30%" />
                <col style="width: 27%" />
                <col style="width: 17%" />
              </colgroup>
              <thead>
                <tr>
                  <th v-for="h in ['问题风险', '原因分析', '解决方案', '进展计划']" :key="h">
                    {{ h }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(row, index) in boardRiskRows"
                  :key="row?.id || 'empty-' + index"
                  :tabindex="row ? 0 : undefined"
                  @click="row && openDrill('risk|' + row.id)"
                  @keydown.enter="row && openDrill('risk|' + row.id)"
                >
                  <template v-if="row">
                    <td :class="{ 'is-danger': row.alert }" :title="row.issue">{{ row.issue }}</td>
                    <td :title="riskValues[row.id]?.reason || row.cause">
                      {{ riskValues[row.id]?.reason || row.cause }}
                    </td>
                    <td
                      v-for="field in ['solution', 'plan'] as const"
                      :key="field"
                      :title="riskValues[row.id]?.[field]"
                      :class="{
                        'pb-muted': !riskValues[row.id]?.[field],
                        'is-danger': snapshot && field === 'plan',
                      }"
                    >
                      {{ riskValues[row.id]?.[field] || '待补录' }}
                    </td>
                  </template>
                  <td v-else colspan="4" class="pb-muted">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <section
          class="pb-section pb-decision card-container boe-content-surface"
          aria-label="决策知悉"
        >
          <div class="pb-decision-heading">
            <span class="pb-decision-label">决策知悉</span>
          </div>
          <span class="pb-decision-divider" aria-hidden="true"></span>
          <div class="pb-decision-body">
            <div v-if="!editingDecision" class="pb-decision-display" aria-label="决策知悉">
              {{ decision || '暂无需要决策或知悉的事项' }}
            </div>
            <TinyInput
              v-else
              :model-value="decisionDraft"
              type="textarea"
              label="决策知悉"
              :rows="1"
              :maxlength="200"
              :show-word-limit="false"
              placeholder="填写需要决策或知悉的事项"
              @update:model-value="decisionDraft = $event"
            />
            <span v-if="editingDecision && decisionError" role="alert" class="is-danger">
              {{ decisionError }}
            </span>
          </div>
          <div v-if="editingDecision" class="pb-decision-actions">
            <TinyButton class="pb-btn" @click="draft = defaults()">恢复默认</TinyButton>
          </div>
        </section>
        </div>
      </div>
      <div
        v-if="picker"
        class="pb-card-picker"
        :style="pickerStyle"
        role="dialog"
        :aria-label="pickerTitle"
      >
        <header>
          <span>{{ pickerTitle }}</span>
          <button type="button" aria-label="关闭" @click="closePicker">×</button>
        </header>
        <div class="pb-card-picker-body" role="radiogroup" :aria-label="pickerTitle">
          <button
            v-for="item in pickerItems"
            :key="item.key"
            type="button"
            class="pb-card-picker-item"
            role="radio"
            :aria-checked="item.key === pickerCurrent"
            @click="replaceSlot(item.key)"
          >
            <span class="pb-card-radio" :class="{ 'is-checked': item.key === pickerCurrent }" aria-hidden="true"></span>
            <span>
              <b>{{ item.label }}</b>
              <small>{{ item.hint }}</small>
            </span>
          </button>
          <p v-if="!pickerItems.length">暂无可选条目</p>
        </div>
      </div>
      <dialog
        ref="drill"
        class="drill"
        aria-label="技术明细"
        @cancel="guardCancel"
        @click.self="drill?.close()"
      >
        <header>
          <b>技术明细</b>
          <label
            >指标达成
            <TinySelect :disabled="!!riskDraft" v-model="achievement" :popper-append-to-body="false"
              ><TinyOption
                v-for="name in ['全部', '已达成', '未达成', '待补录']"
                :key="name"
                :label="name"
                :value="name" /></TinySelect
          ></label>
          <label
            >基模
            <TinySelect :disabled="!!riskDraft" v-model="base" :popper-append-to-body="false"
              ><TinyOption value="" label="全部" /><TinyOption
                v-for="name in new Set(rows.map((r) => r.algo.model))"
                :key="name"
                :label="name"
                :value="name" /></TinySelect
          ></label>
          <TinyButton :disabled="!!riskDraft" @click="resetFilters">重置</TinyButton>
          <span class="drill-total">共 {{ visibleRows.length }} 条</span>
          <TinyButton
            class="drill-icon-button"
            :disabled="!!riskDraft"
            aria-label="关闭"
            title="关闭"
            @click="drill?.close()"
            ><CloseIcon aria-hidden="true"
          /></TinyButton>
        </header>
        <div class="drill-content" :class="{ 'is-expanded': !!selected }">
          <div class="scroll-table">
            <table class="boe-table">
              <colgroup>
                <col
                  v-for="(width, index) in [6, 9, 6, 7, 6, 5, 8, 4, 6, 5, 6, 5, 6, 5, 6, 6, 5]"
                  :key="index"
                  :style="{ width: width + '%' }"
                />
              </colgroup>
              <thead>
                <tr>
                  <th rowspan="2">功能模块</th>
                  <th rowspan="2">核心技术</th>
                  <th colspan="4">技术指标</th>
                  <th colspan="3">算法</th>
                  <th colspan="3">数据</th>
                  <th colspan="3">算力</th>
                  <th rowspan="2">技术<wbr />原理</th>
                  <th rowspan="2">操作</th>
                </tr>
                <tr>
                  <th
                    v-for="h in [
                      '技术指标',
                      '目标值/对标值',
                      '当期值',
                      '上期值',
                      '基模/网络',
                      '参数量',
                      '自研要点',
                      '数据格式',
                      '来源',
                      '已采集',
                      '卡型号',
                      '算力规模',
                      '部署技术',
                    ]"
                    :key="h"
                  >
                    {{ h }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="r in visibleRows"
                  :key="r.key"
                  :data-row-key="r.key"
                  :class="{
                    chosen: active === r.key,
                    'is-entry': sourceKey === r.key,
                    'is-alert': (active === r.key || sourceKey === r.key) && highlightAlert(r),
                  }"
                >
                  <td>
                    {{ r.module }}<br />{{ r.metric.current }}{{ r.unit }} {{ r.metric.name }}
                  </td>
                  <td>
                    <button
                      type="button"
                      class="is-primary drill-tech-trigger"
                      :disabled="!!riskDraft"
                      :aria-expanded="active === r.key"
                      :aria-controls="active === r.key ? 'project-board-tech-drawer' : undefined"
                      @click.stop="selectRow(r.key)"
                    >{{ r.name }}</button><br />
                    <span class="drill-tech-meta">
                      <TinyTag
                        class="drill-project-tag"
                        size="mini"
                        effect="light"
                        type="info"
                        :value="projectId"
                      />
                      <TinyTag
                        class="drill-status-tag"
                        size="mini"
                        effect="light"
                        :type="statusTagType(r.status)"
                        :value="r.status"
                      />
                    </span>
                  </td>
                  <td>{{ r.metric.name }}</td>
                  <td>
                    {{ r.detail.metric.targetText }}<br />
                    <span class="drill-secondary">{{ r.detail.metric.bench || '—' }}</span>
                  </td>
                  <td :class="{ 'is-danger': r.result === '未达成' }">
                    {{ r.metric.current }}<br /><span class="drill-secondary">@{{ r.detail.metric.date || '—' }}</span>
                  </td>
                  <td>{{ r.metric.prev }}</td>
                  <td>
                    {{ r.algo.model }}<br />
                    <span class="drill-tech-meta">
                      <TinyTag
                        v-if="r.algo.badge && r.algo.badge !== '—'"
                        class="drill-algo-tag"
                        size="mini"
                        effect="light"
                        type="info"
                        :value="r.algo.badge"
                      />
                      <span v-else class="drill-secondary">—</span>
                      <TinyTag
                        v-if="r.detail.algo.src && r.detail.algo.src !== '—'"
                        class="drill-src-tag is-purple"
                        size="mini"
                        effect="light"
                        :value="r.detail.algo.src"
                      />
                    </span>
                  </td>
                  <td>{{ r.algo.params || '—' }}</td>
                  <td>{{ r.algo.points }}</td>
                  <td>{{ r.data.format || '—' }}</td>
                  <td>{{ r.data.source || '—' }}</td>
                  <td>{{ r.data.collected || '—' }}</td>
                  <td>训练 {{ r.power.trainCard || '—' }}<br />推理 {{ r.power.inferCard || '—' }}</td>
                  <td>
                    <span class="drill-power-stack">
                      <span class="drill-tech-meta">
                        <TinyTag
                          class="drill-power-tag is-purple"
                          size="mini"
                          effect="light"
                          value="训练"
                        />
                        {{ r.power.trainCount || '—' }}
                      </span>
                      <span class="drill-tech-meta">
                        <TinyTag
                          class="drill-power-tag"
                          size="mini"
                          effect="light"
                          type="info"
                          value="推理"
                        />
                        {{ r.power.inferCount || '—' }}
                      </span>
                    </span>
                  </td>
                  <td>{{ r.power.deploy || '—' }}</td>
                  <td><button class="is-primary" @click.stop="drawing('技术原理')">查看</button></td>
                  <td>
                    <button
                      :disabled="!!riskDraft"
                      class="is-primary"
                      @click.stop="editTech(entry(r.id)?.originalId ?? r.id)"
                    >编辑</button>
                  </td>
                </tr>
                <tr v-if="!visibleRows.length">
                  <td colspan="17">没有符合筛选条件的技术明细</td>
                </tr>
              </tbody>
            </table>
          </div>
          <aside
            v-if="selected"
            :key="selected.key"
            id="project-board-tech-drawer"
            aria-label="核心技术详情"
          >
            <div class="drill-aside-head">
              <b>{{ selected.name }}</b>
              <button v-if="!riskDraft" class="drill-collapse" @click="editTech(selected.id)">
                完整详情
              </button>
              <button v-if="!riskDraft" class="drill-collapse" @click="active = ''">
                收起 <ChevronRightIcon aria-hidden="true" />
              </button>
            </div>
            <p class="drill-summary">{{ selected.metric.name }} · 所属模块 {{ selected.module }}</p>
            <p class="drill-status">
              {{
                selected.health === '健康'
                  ? '正常'
                  : selected.health === '风险'
                    ? '异常'
                    : selected.health
              }}
              · {{ selected.result }} · 当前 {{ selected.metric.current }}{{ selected.unit }} / 目标
              {{ selected.metric.targetText }}
            </p>
            <section class="drill-risk-field">
              <b>问题风险</b>
              <p>{{ selected.risk.problem || '暂无风险问题' }}</p>
            </section>
            <template v-if="riskDraft"
              ><label v-for="field in ['reason', 'solution', 'plan'] as const" :key="field"
                ><b>{{ { reason: '原因分析', solution: '解决方案', plan: '进展计划' }[field] }}</b>
                <TinyInput type="textarea" :rows="2" v-model="riskDraft[field]"
              /></label>
              <p role="alert" v-if="riskError">{{ riskError }}</p>
              <TinyButton @click="riskDraft = null">取消</TinyButton
              ><TinyButton type="primary" @click="saveRisk">保存</TinyButton></template
            >
            <template v-else>
              <section class="drill-risk-field">
                <b>原因分析</b>
                <p>{{ selected.risk.reason || '—' }}</p>
              </section>
              <section class="drill-risk-field">
                <b>解决方案</b>
                <p>{{ selected.risk.solution || '—' }}</p>
              </section>
              <section class="drill-risk-field">
                <b>进展计划</b>
                <p>{{ selected.risk.plan || '—' }}</p>
              </section>
              <TinyButton class="drill-risk-action" @click="editRisk">编辑风险</TinyButton>
            </template>
          </aside>
        </div>
      </dialog>
      <dialog ref="notice" class="notice">
        <b>{{ imageTitle }}</b>
        <div v-if="images.length">
          <figure v-for="img in images" :key="img.名称">
            <img :src="img.图片" :alt="img.名称" style="max-width: 75vw; max-height: 60vh" />
            <figcaption>{{ img.名称 }}</figcaption>
          </figure>
        </div>
        <p v-else>暂无已上传的图纸</p>
        <TinyButton @click="notice?.close()">确定</TinyButton>
      </dialog>
    </div>
  </Teleport>
</template>

<style scoped>
/* 深色背景沿用看板冷蓝灰卡片色系，分区卡片仍沿用 .card-container */
.pb {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  flex-direction: column;
  color: var(--text-hue-1);
  font-size: 14px;
  background: linear-gradient(180deg, #005eba 0%, #00366b 100%);
  --pb-tint-primary: color-mix(in srgb, var(--color-primary-hue-6) 12%, transparent);
  --pb-tint-success: color-mix(in srgb, var(--color-success-hue-6) 12%, transparent);
  --pb-tint-warning: color-mix(in srgb, var(--color-warning-hue-6) 14%, transparent);
  --pb-tint-danger: color-mix(in srgb, var(--color-danger-hue-6) 12%, transparent);
}
.pb.boe-app-layout,
.pb.boe-app-layout.is-bg-current,
.pb.boe-app-layout.is-bg-dark {
  background: linear-gradient(180deg, #005eba 0%, #00366b 100%);
}
.pb-head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 12px 20px 0;
}
.pb-head h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  color: #fff;
  font-size: 22px;
  font-weight: 600;
  line-height: 1.3;
}
.pb-status {
  padding: 2px 8px;
  border-radius: var(--border-radius-base);
  font-size: 12px;
  font-weight: 500;
  color: #005eba;
  background: #e6f2ff;
}
.pb-head-actions,
.pb-decision-actions {
  display: flex;
  gap: 8px;
  flex: none;
  align-items: center;
}
.pb-bg-switch {
  width: 122px;
}
.pb-bg-switch :deep(.tiny-input__inner) {
  height: 32px;
  padding: 0 28px 0 12px;
  border: 1px solid var(--divider-hue-2);
  border-radius: 8px;
  background: var(--bg-color-hue-1);
  color: var(--text-hue-1);
  font-size: 14px;
  line-height: 30px;
}
:global(.pb-bg-switch-popper) {
  z-index: 3100 !important;
}
.pb-head-actions :deep(.tiny-button),
.pb-decision-actions :deep(.tiny-button) {
  min-width: 0;
  height: 32px;
  min-height: 32px;
  margin: 0;
  padding: 5px 16px;
  border: 1px solid var(--divider-hue-2);
  border-radius: 8px;
  background: var(--bg-color-hue-1);
  color: var(--text-hue-1);
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
}
.pb-head-actions :deep(.tiny-button:hover),
.pb-decision-actions :deep(.tiny-button:hover) {
  border-color: var(--color-primary-hue-6);
  color: var(--color-primary-hue-6);
  background: var(--bg-color-hue-1);
}
.pb-head-actions :deep(.tiny-button.pb-btn--primary),
.pb-decision-actions :deep(.tiny-button.pb-btn--primary),
.pb-head-actions :deep(.tiny-button--primary),
.pb-decision-actions :deep(.tiny-button--primary) {
  border-color: var(--color-primary-hue-6);
  color: #fff;
  background: var(--color-primary-hue-6);
}
.pb-head-actions :deep(.tiny-button.pb-btn--primary:hover),
.pb-decision-actions :deep(.tiny-button.pb-btn--primary:hover),
.pb-head-actions :deep(.tiny-button--primary:hover),
.pb-decision-actions :deep(.tiny-button--primary:hover) {
  border-color: var(--color-primary-hue-6);
  color: #fff;
  background: var(--color-primary-hue-6);
}
.pb-body {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  overflow: auto;
  padding: 12px 20px 20px;
}

.pb-quad {
  display: grid;
  flex: 1 1 0;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 10px;
  min-height: 554px;
}
.pb-lower {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 10px;
}
.pb-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  padding: 16px;
  container: pb-section / inline-size;
}
.pb-quad > .pb-section {
  padding: 0 20px 20px;
}

.pb-section > header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid var(--divider-hue-3);
}
.pb-quad > .pb-section > header {
  box-sizing: border-box;
  flex: none;
  height: 48px;
  padding: 0;
  align-items: center;
}
.pb-section h3 {
  margin: 0;
  font-weight: 600;
  line-height: 24px;
}
.pb-section > header small {
  margin-left: auto;
}
.pb-no {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 4px;
  color: var(--color-primary-hue-6);
  background: var(--pb-tint-primary);
  font-weight: 600;
}
.pb-muted,
.pb-empty {
  color: var(--text-hue-3);
}
.pb-empty {
  display: grid;
  place-items: center;
  min-height: 120px;
}
.is-danger {
  color: var(--color-danger-hue-6) !important;
}
.is-success {
  color: var(--color-success-hue-6) !important;
}
.is-warn {
  color: var(--color-warning-hue-7);
}
.pb-tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.pb-quad > .pb-section:nth-child(-n + 2) .pb-card-grid {
  flex: 1;
}
.pb-quad > .pb-section:nth-child(-n + 2) .pb-card-grid > .pb-tile-slot,
.pb-quad > .pb-section:nth-child(-n + 2) .pb-card-grid > .pb-tile {
  height: auto;
}
.pb-quad > .pb-section:nth-child(3) .pb-tile-main {
  justify-content: flex-start;
}
.pb-quad > .pb-section:nth-child(3) .pb-tile-name {
  margin-top: 12px;
  white-space: normal;
  text-wrap: balance;
  overflow: visible;
  text-overflow: unset;
}
.pb-quad > .pb-section:nth-child(4) .pb-tile-main {
  justify-content: flex-start;
  gap: 13px;
  padding-top: 8px;
}
.pb-tile-slot {
  position: relative;
  min-width: 0;
  min-height: 0;
}
.pb-tile-slot > .pb-tile {
  width: 100%;
  height: 100%;
}
.pb.is-editing .pb-tile-top {
  padding-right: 64px;
}
.pb-card-actions {
  position: absolute;
  top: 21px;
  right: 17px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 8px;
}
.pb-card-action {
  display: inline-grid;
  place-items: center;
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #909399;
  cursor: pointer;
}
.pb-card-action:hover,
.pb-card-action:focus-visible {
  color: var(--color-primary-hue-6);
}
.pb-card-actions-split {
  width: 1px;
  height: 12px;
  background: var(--divider-hue-2);
}
.pb-card-action svg,
.pb-card-action :deep(svg path) {
  width: 14px;
  height: 14px;
  fill: currentColor;
  color: inherit;
}
.pb-card-action[aria-label='移除卡片'] :deep(svg path:last-of-type) {
  display: none;
}
.pb-tile.pb-tile--empty {
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid #ebeef5;
  background: #f5f7fa;
  color: #909399;
  font-size: 14px;
  cursor: default;
}
.pb-tile.pb-tile--empty:hover {
  border-color: #ebeef5;
}
.pb-tile--empty span {
  color: #909399;
}
.pb-tile--empty svg {
  width: 64px;
  height: 64px;
}
.pb-card-picker {
  position: fixed;
  z-index: 3200;
  display: flex;
  flex-direction: column;
  width: 300px;
  max-height: 320px;
  overflow: hidden;
  border: 1px solid var(--divider-hue-2);
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}
.pb-card-picker header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 12px 10px;
  border-bottom: 1px solid var(--divider-hue-2);
  color: var(--text-hue-2);
  font-size: 14px;
  white-space: nowrap;
}
.pb-card-picker header button {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #909399;
  cursor: pointer;
  font-size: 18px;
  line-height: 24px;
}
.pb-card-picker-body {
  overflow: auto;
  padding: 8px 0 10px;
}
.pb-card-picker-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  padding: 8px 16px;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}
.pb-card-picker-item:hover,
.pb-card-picker-item:focus-visible {
  background: #f5f7fa;
}
.pb-card-radio {
  flex: none;
  box-sizing: border-box;
  width: 16px;
  height: 16px;
  margin-top: 2px;
  border: 1px solid #c0c4cc;
  border-radius: 50%;
  background: #fff;
}
.pb-card-radio.is-checked {
  border-color: var(--color-primary-hue-6);
  background:
    radial-gradient(circle, var(--color-primary-hue-6) 0 4px, transparent 5px);
}
.pb-card-picker-item b {
  display: block;
  color: #303133;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
}
.pb-card-picker-item small {
  display: block;
  color: #909399;
  font-size: 12px;
  line-height: 18px;
}
.pb-card-picker p {
  margin: 0;
  padding: 16px;
  color: #909399;
  font-size: 13px;
}
.pb-tile {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  box-sizing: border-box;
  height: 208px;
  min-height: 208px;
  padding: 16px;
  border: 1px solid var(--divider-hue-2);
  border-radius: 8px;
  background: var(--bg-color-hue-1);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.pb-tile:hover {
  border-color: var(--color-primary-hue-6);
}
.pb-resource-tile .pb-tile-name {
  font-weight: 500;
  color: var(--text-hue-1);
}
.pb-compute-metrics {
  display: inline-flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
}
.pb-compute-metrics .pb-value {
  font-size: 26px;
  font-weight: 600;
  line-height: 1.1;
  color: var(--text-hue-1);
}
.pb-compute-metrics .pb-value small {
  margin-left: 2px;
  font-size: 12px;
  font-weight: 400;
  color: var(--text-hue-2);
}
.pb-compute-split {
  align-self: center;
  width: 1px;
  height: 14px;
  background: var(--divider-hue-2);
}
.pb-tile.is-tech {
  gap: 8px;
  border-radius: 8px;
}
.pb-tech-media {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.pb-tech-image-button {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: max-content;
  min-width: 0;
  height: 24px;
  min-height: 24px;
  margin-left: auto;
  padding: 0 8px !important;
  border: 1px solid var(--divider-hue-2) !important;
  border-radius: 8px !important;
  background: transparent !important;
  color: var(--text-hue-1) !important;
  font-size: 12px !important;
  font-weight: 400;
  line-height: 22px;
}
.pb-tech-image-button:hover {
  border-color: var(--color-primary-hue-6) !important;
  color: var(--color-primary-hue-6) !important;
  background: transparent !important;
}
.pb-tile-top.pb-tech-top {
  flex-wrap: wrap;
  gap: 4px;
}
.pb-tech-original-button {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
  min-width: 0;
  height: 20px;
  margin-left: auto;
  padding: 0 4px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--text-hue-5);
  line-height: 20px;
}
.pb-tech-original-button:is(:hover, :focus-visible) {
  padding-inline: 4px;
  border-radius: 4px;
  background: var(--pb-tint-primary);
  text-decoration: underline;
}
.pb-tech-status {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  min-height: 20px;
  border-radius: 4px;
  color: var(--text-hue-2);
  white-space: nowrap;
}
.pb-tech-status[data-health='正常']::before {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-success-hue-6);
  content: '';
}
.pb-tech-status[data-health='预警'],
.pb-tech-status[data-health='异常'] {
  padding: 0 4px;
  background: var(--pb-tint-warning);
  color: var(--color-warning-hue-7);
  font-weight: 600;
}
.pb-tech-status[data-health='预警'] {
  box-sizing: border-box;
  width: max-content;
  padding-inline: 4px;
}
.pb-tech-status[data-health='异常'] {
  background: var(--pb-tint-danger);
  color: var(--color-danger-hue-6);
}
.pb-tech-status[data-health='预警'] > small {
  font-size: 12px;
  font-weight: 400;
}
.pb-tech-status :deep(svg) {
  width: 12px;
  height: 12px;
  fill: currentColor;
}
.pb-tile.is-tech .pb-tile-main {
  flex: 1 1 auto;
  width: 100%;
  margin-top: 0;
  align-items: center;
  justify-content: flex-start;
  text-align: center;
  gap: 13px;
  padding-top: 8px;
}
.pb-tile.is-tech .pb-tile-name {
  color: var(--text-hue-1);
  font-weight: 500;
}
.pb-tile.is-tech .pb-model {
  display: flex;
  width: 100%;
  flex-direction: row;
  align-items: baseline;
  justify-content: center;
  gap: 12px;
  font-size: 26px;
  font-weight: 600;
  line-height: 1.1;
}
.pb-tile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.pb-tag {
  max-width: 100%;
  overflow: hidden;
  padding: 1px 6px;
  border: 1px solid var(--divider-hue-2);
  border-radius: var(--border-radius-small);
  color: var(--text-hue-3);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pb-tile-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
}
.pb-tile-name {
  max-width: 100%;
  overflow: hidden;
  font-size: 20px;
  font-weight: 500;
  line-height: 1.3;
  color: var(--text-hue-1);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pb-value {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  font-size: 26px;
  font-weight: 600;
  line-height: 1.1;
  color: var(--text-hue-1);
  font-variant-numeric: tabular-nums;
}
.pb-progress-summary {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  color: var(--text-hue-3);
  font-size: 10px;
  line-height: 20px;
}
.pb-progress-value {
  color: #303133;
}
.pb-progress-block {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 8px;
  margin: auto 0;
}
.pb-value small {
  font-weight: 400;
  color: var(--text-hue-2);
}
.pb-model {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-hue-1);
}
.pb-model-param {
  color: var(--text-hue-2);
  font-size: 12px;
  font-weight: 400;
}
.pb-tile.is-tech .pb-model-param {
  display: inline;
  flex: none;
  font-size: 12px !important;
  font-weight: 400;
  line-height: 1.4;
  color: var(--text-hue-2);
  text-align: right;
}
@layer boe-typography {
  :global(body .pb .pb-tile .pb-tile-name) {
    font-size: 20px !important;
    line-height: 1.3;
    font-weight: 500;
    color: var(--text-hue-1);
  }
  :global(body .pb .pb-tile.is-tech .pb-model-param) {
    font-size: 12px !important;
    font-weight: 400;
    color: var(--text-hue-2);
  }
  :global(body .pb .pb-tech-image-button) {
    font-size: 12px !important;
  }
}
.pb-meta-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0;
  overflow: hidden;
  height: 48px;
  min-height: 48px;
  margin-top: auto;
  box-sizing: border-box;
  border-radius: var(--border-radius-small) !important;
  background: var(--bg-card-hue-1);
}
.pb-meta-grid > span {
  position: relative;
  display: grid;
  align-content: center;
  gap: 2px;
  min-width: 0;
  padding: 4px 0;
  overflow: hidden;
  white-space: nowrap;
  text-align: center;
  font-size: 12px;
  font-weight: 400;
  color: var(--text-hue-2);
  background: var(--bg-card-hue-1);
}
.pb-meta-grid > span + span::before {
  position: absolute;
  top: 16.6667%;
  bottom: 16.6667%;
  left: 0;
  width: 1px;
  background: var(--divider-hue-2);
  content: '';
}
.pb-meta-grid small,
.pb-meta-rows small {
  font-weight: 400;
  color: var(--text-hue-3);
  flex: none;
}
.pb-meta-grid small {
  white-space: nowrap;
}
.pb-meta-rows {
  display: grid;
  gap: 6px;
  margin-top: auto;
  box-sizing: border-box;
  color: var(--text-hue-2);
}
.pb-tile.is-tech .pb-meta-rows {
  gap: 4px;
  height: 48px;
  min-height: 48px;
}
.pb-tile.is-tech .pb-meta-rows > span {
  height: 22px;
  min-height: 22px;
}
.pb-resource-tile .pb-meta-rows {
  height: 48px;
  min-height: 48px;
}
.pb-resource-tile .pb-meta-rows > span {
  height: 48px;
  min-height: 48px;
  align-items: center;
}
.pb-meta-rows > span {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 32px;
  min-height: 32px;
  padding: 0 8px;
  overflow: hidden;
  box-sizing: border-box;
  border-radius: var(--border-radius-small) !important;
  background: var(--bg-card-hue-1);
  font-family: inherit;
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--text-hue-2);
}
.pb-meta-rows small {
  display: inline-flex;
  height: 66.6667%;
  align-items: center;
  box-sizing: border-box;
  padding-right: 8px;
  border-right: 1px solid var(--divider-hue-2);
  font-size: 12px;
  white-space: nowrap;
}
.pb-meta-rows :deep(.tiny-tooltip),
.pb-meta-rows .pb-ellipsis,
.pb-ellipsis {
  display: block;
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: inherit;
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--text-hue-2);
}
.pb-risk {
  --color-border-light: #e9ecf1;
  --color-primary-bg: #eef6ff;
  flex: none;
  margin-top: 0;
  gap: 16px;
  height: auto;
  padding: 0 20px 20px;
}
.pb-risk > header {
  box-sizing: border-box;
  flex: none;
  height: 48px;
  padding: 0;
  align-items: center;
}
/* TinyGrid size=small：表头 32px、内容行 40px、单元格左右 16px。 */
.pb-risk-table {
  flex: none;
  min-width: 0;
  height: 154px;
  overflow: hidden;
}
.pb-risk .boe-table {
  --boe-table-header-height: 32px;
  --boe-table-row-height: 40px;
  --boe-table-cell-padding: 0 16px;
  width: 100%;
  min-width: 760px;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0;
  border: 1px solid var(--divider-hue-2);
  border-radius: 4px;
  background: #fff;
  color: var(--text-hue-1);
  font-family: var(--font-family-base, inherit);
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  height: 154px;
}
.pb-risk :is(th, td) {
  height: var(--boe-table-row-height);
  padding: var(--boe-table-cell-padding);
  text-align: left;
  vertical-align: middle;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  box-shadow: inset 0 -1px 0 var(--divider-hue-3);
}
.pb-risk th {
  height: var(--boe-table-header-height);
}
.pb-risk th {
  background: var(--table-header-bg-color);
  color: var(--text-hue-2);
  font-weight: 500;
}
.pb-risk td {
  background: #fff;
}
.pb-risk tbody tr:last-child td {
  box-shadow: none;
}
.pb-risk tbody tr {
  cursor: pointer;
}
.pb-risk tbody tr:hover td,
.pb-risk tbody tr:focus-visible td {
  background: var(--color-primary-bg);
}
.pb-decision {
  display: grid;
  flex: none;
  grid-template-columns: max-content 1px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  height: 78px;
  margin-top: 8px;
  padding: 16px 20px;
}
.pb-decision-heading {
  display: flex;
  align-items: center;
}
.pb-decision-divider {
  align-self: center;
  width: 1px;
  height: 66.6667%;
  background: var(--divider-hue-2);
}
.pb-decision-actions {
  margin-left: 8px;
}
.pb-decision-label {
  flex: none;
  font-weight: 600;
  color: var(--color-primary-hue-6);
}
.pb-decision-body {
  display: grid;
  gap: 4px;
  min-width: 0;
  color: var(--text-hue-1);
  font-size: 14px;
}
.pb-decision-display {
  box-sizing: border-box;
  min-width: 0;
  padding: 12px 16px;
  border: 0;
  border-radius: 8px;
  background: #fcfcfc;
  line-height: 20px;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.pb-decision-body :deep(.tiny-textarea__inner) {
  height: 44px !important;
  min-height: 44px !important;
  padding: 12px 16px;
  border-radius: 8px;
  line-height: 20px;
  resize: none;
}
.pb-decision-body :deep(.tiny-textarea__count) {
  display: none;
}
@container pb-section (max-width:500px) {
  .pb-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@container pb-section (max-width:340px) {
  .pb-tiles {
    grid-template-columns: 1fr;
  }
}
.pb-quad > .pb-section {
  min-height: 272px;
  overflow: hidden;
}
.pb-quad > .pb-section .pb-card-grid {
  flex: 1;
  min-height: 186px;
}
.pb-quad > .pb-section .pb-card-grid > .pb-tile-slot,
.pb-quad .pb-tile-slot,
.pb-quad .pb-tile {
  height: 100%;
  min-height: 186px;
}
@media (max-height: 959px) {
  .pb-body {
    overflow: auto;
  }
  .pb-quad {
    flex: none;
  }
}
@media (min-height: 960px) {
  .pb-body {
    overflow: hidden;
    padding: 12px 20px 12px;
  }
  .pb-lower {
    flex: none;
    min-height: 0;
  }
  .pb-tile.is-tech .pb-tile-main,
  .pb-quad > .pb-section:nth-child(3) .pb-tile-main,
  .pb-quad > .pb-section:nth-child(4) .pb-tile-main {
    justify-content: center;
    padding-top: 0;
  }
  .pb-quad > .pb-section:nth-child(3) .pb-tile-name {
    margin-top: 0;
  }
  .pb-quad > .pb-section:nth-child(3) .pb-progress-block {
    margin: 12px 0 0;
  }
  .pb-risk {
    flex: none;
    min-height: 0;
    overflow: hidden;
    margin-top: 0;
  }
  .pb-risk-table {
    display: block;
    flex: none;
    height: 154px;
    overflow: hidden;
  }
  .pb-risk .boe-table {
    height: 154px;
  }
  .pb-decision {
    margin-top: 0;
    padding: 16px 20px;
  }
}
@media (max-width: 900px) {
  .pb-body {
    overflow: auto;
  }
  .pb-quad,
  .pb-lower {
    flex: none;
  }
  .pb-quad {
    grid-template-columns: 1fr;
    grid-template-rows: none;
    height: auto;
  }
  .pb-tile {
    height: 208px;
    min-height: 208px;
  }
}
@media (max-width: 720px) {
  .pb-head {
    flex-direction: column;
    align-items: stretch;
  }
  .pb-decision {
    grid-template-columns: max-content 1px minmax(0, 1fr);
  }
  .pb-decision-heading,
  .pb-decision-divider {
    grid-row: 1 / span 2;
  }
  .pb-decision-actions {
    grid-column: 3;
    justify-content: flex-end;
    flex-wrap: wrap;
    margin-left: 0;
  }
  .pb-body {
    padding: 16px 12px;
  }
  .pb-head-actions {
    flex-wrap: wrap;
  }
}
.drill header :deep(.tiny-select) {
  width: 150px;
}
.drill header :deep(.tiny-input__inner) {
  height: 32px;
  padding: 0 28px 0 12px;
  border-color: var(--divider-hue-3);
  border-radius: 6px;
  color: var(--text-hue-1);
  font-size: 14px;
  line-height: 30px;
}
.drill header :deep(.tiny-input__inner:hover) {
  border-color: #c0c4cc;
}
.drill header :deep(.tiny-input__inner:focus) {
  border-color: var(--color-primary-hue-6);
}
.drill header label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-hue-2);
  font-size: 14px;
  white-space: nowrap;
}
.drill-total {
  color: var(--text-hue-2);
  font-size: 14px;
  line-height: 32px;
  white-space: nowrap;
}
.drill,
.notice {
  margin: auto;
  border: none;
  padding: 16px;
  border-radius: 8px;
  background: var(--bg-hue-1);
  color: var(--text-hue-1);
}
.drill {
  position: fixed;
  inset: auto;
  width: calc(100vw - 40px);
  padding: 12px 20px;
  height: calc(100vh - 40px);
  min-height: 0;
  max-height: calc(100vh - 40px);
  margin: 0;
  box-sizing: border-box;
  flex-direction: column;
}
.drill[open] {
  display: flex;
}
.drill:not([open]),
.notice:not([open]) {
  display: none;
}
dialog::backdrop {
  background: #14284766;
}
.drill::backdrop {
  background: transparent;
}
.drill header,
.drill-content {
  display: flex;
  gap: 14px;
}
.drill header {
  align-items: center;
  flex-wrap: nowrap;
  flex: none;
  gap: 12px;
  margin-bottom: 12px;
  font-size: 14px;
}
.drill header :deep(.tiny-button) {
  min-width: 0;
  height: 32px;
  min-height: 32px;
  padding: 0 12px;
}
.drill :deep(.tiny-button) {
  min-height: var(--boe-component-button-size-md-height, 32px);
  padding: 0 var(--boe-component-button-size-md-padding-x, 16px);
  border: 1px solid var(--divider-hue-2);
  border-radius: var(--boe-component-button-radius, 4px) !important;
  color: var(--text-hue-2);
  background: var(--bg-color-hue-1);
  font-size: var(--boe-component-button-size-md-font-size, 14px);
  font-weight: 400;
  box-shadow: none;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.drill :deep(.tiny-button:hover) {
  border-color: var(--color-primary-hue-6);
  color: var(--color-primary-hue-6);
  background: var(--color-primary-hue-1);
}
.drill :deep(.tiny-button:active) {
  border-color: var(--color-primary-hue-7);
  color: var(--color-primary-hue-7);
  background: var(--color-primary-hue-2);
}
.drill :deep(.tiny-button:focus-visible) {
  outline: 2px solid var(--color-primary-hue-2);
  outline-offset: 2px;
}
.drill :deep(.tiny-button:disabled) {
  opacity: 0.5;
  cursor: not-allowed;
}
.drill :deep(.tiny-button--primary) {
  border-color: var(--color-primary-hue-6);
  color: #fff;
  background: var(--color-primary-hue-6);
}
.drill :deep(.tiny-button--primary:hover) {
  border-color: var(--color-primary-hue-5);
  color: #fff;
  background: var(--color-primary-hue-5);
}
.drill :deep(.tiny-button.drill-icon-button) {
  width: 32px;
  min-width: 32px;
  padding: 0;
  border-color: transparent;
  color: #909399;
  background: transparent;
  box-shadow: none;
}
.drill :deep(.tiny-button.drill-icon-button:hover) {
  border-color: transparent;
  color: #909399;
  background: var(--color-primary-hue-1);
}
.drill :deep(.drill-icon-button svg) {
  width: 16px;
  height: 16px;
  fill: #909399 !important;
  color: #909399;
}
.drill :deep(.drill-icon-button svg path) {
  fill: #909399 !important;
}
.drill header label:first-of-type {
  margin-left: auto;
}
.scroll-table {
  overflow-x: hidden;
  overflow-y: auto;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
}
.drill-content {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  flex: 1 1 auto;
  min-height: 0;
  max-height: none;
  align-items: stretch;
}
.drill-content.is-expanded {
  grid-template-columns: minmax(0, 1fr) minmax(220px, 24%);
}
.drill table {
  border-collapse: separate;
  border-spacing: 0;
  line-height: 1.5;
  width: 100%;
  min-width: 0;
  table-layout: fixed;
  border: 1px solid var(--divider-hue-2);
}
.drill th,
.drill td {
  padding: 8px 6px;
  border: 0;
  border-right: 1px solid var(--divider-hue-2);
  border-bottom: 1px solid var(--divider-hue-2);
  vertical-align: middle;
  text-align: center;
}
.drill thead tr:first-child th:last-child,
.drill td:last-child {
  border-right: 0;
}
.drill th,
.drill tr:hover {
  background: var(--bg-card-hue-1);
}
.drill tr:hover td {
  background: var(--bg-card-hue-1);
}
.drill th {
  height: 40px;
  padding: 4px 6px;
  color: var(--text-hue-2);
  background: var(--table-header-bg-color);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  text-align: center;
  white-space: normal;
}
.drill thead tr:first-child th[colspan] {
  color: var(--text-hue-1);
  font-weight: 600;
}
.drill-secondary {
  color: var(--text-hue-3);
}
.drill-tech-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  margin-top: 4px;
}
.drill-power-stack {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.drill-power-stack .drill-tech-meta {
  margin-top: 0;
}
.drill-status-tag {
  margin-left: 0;
  vertical-align: middle;
}
.drill-algo-tag,
.drill-src-tag,
.drill-power-tag {
  vertical-align: middle;
}
.drill :deep(.drill-src-tag.is-purple),
.drill :deep(.drill-power-tag.is-purple) {
  color: #9b70ff;
  background-color: #f1ebff;
  border-color: #f1ebff;
}
.drill-tech-trigger {
  cursor: pointer;
}
.drill-tech-trigger:disabled {
  cursor: not-allowed;
}
.drill aside {
  display: flex;
  flex-direction: column;
  contain: size;
  width: auto;
  height: auto;
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-gutter: stable;
  padding: 16px;
  border: 1px solid var(--divider-hue-2);
  border-radius: 8px;
  line-height: 1.7;
}
.drill aside > * {
  flex-shrink: 0;
}
.drill-content.is-expanded > aside {
  border-left: 2px solid var(--divider-hue-3);
  padding-left: 15px;
}
.drill-aside-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
  font-size: 16px;
}
.drill-collapse {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
  padding: 0;
  color: var(--text-hue-2);
  background: transparent;
  border: 0;
  border-radius: var(--boe-component-button-radius, 4px) !important;
  font-size: 12px;
  cursor: pointer;
}
.drill-collapse :deep(svg) {
  width: 14px;
  height: 14px;
}
.drill-collapse:hover { color: var(--color-primary-hue-6); }
.drill aside .drill-summary,
.drill aside .drill-status {
  margin: 0 0 8px;
  line-height: 20px;
}
.drill-risk-field {
  margin-top: 12px;
}
.drill-risk-field > b,
.drill aside label > b {
  display: block;
  box-sizing: border-box;
  height: 24px;
  padding: 0 10px;
  border-radius: 4px;
  color: var(--text-hue-1);
  background: #f5f7fa;
  font-weight: 600;
  line-height: 24px;
}
.drill aside .drill-status {
  color: #909399;
}
.drill-risk-action {
  align-self: flex-end;
  margin-top: auto;
}
.drill-risk-field > p {
  margin: 6px 0 0;
}
.drill aside p {
  margin: 6px 0 12px;
}
.drill aside li {
  list-style: disc inside;
}

.drill .is-primary {
  color: var(--color-primary-hue-6);
}
.drill aside p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.drill aside label {
  display: block;
  margin-bottom: 10px;
}
.drill td {
  max-width: none;
  white-space: normal;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 12px;
  line-height: 22px;
}
.drill table {
  width: 100%;
}
.drill tr.is-entry,
.drill tr.chosen,
.drill tr.is-entry td,
.drill tr.chosen td,
.drill tr.is-entry:hover td,
.drill tr.chosen:hover td {
  background: var(--color-primary-hue-1, #e6f2ff);
}
.drill tr.is-alert.is-entry,
.drill tr.is-alert.chosen,
.drill tr.is-alert.is-entry td,
.drill tr.is-alert.chosen td,
.drill tr.is-alert.is-entry:hover td,
.drill tr.is-alert.chosen:hover td {
  background: var(--color-danger-hue-1, #fff2f0);
}
.drill thead {
  position: sticky;
  top: 0;
  z-index: 3;
  background: var(--table-header-bg-color);
}
.drill thead th {
  position: sticky;
  top: 0;
  z-index: 3;
  background: var(--table-header-bg-color);
  background-clip: border-box;
}
.drill thead tr:last-child th,
.drill thead th[rowspan] {
  border-bottom: 0;
  box-shadow:
    inset 0 -1px 0 var(--divider-hue-2),
    0 1px 0 var(--table-header-bg-color);
}
.drill tbody td {
  position: relative;
  z-index: 0;
  background: #fff;
}
@media (max-width: 1100px) {
  .drill header { flex-wrap: wrap; }
  .drill aside {
    padding: 12px;
  }
}
</style>
