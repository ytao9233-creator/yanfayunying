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
import { IconChevronRight, IconClose, IconWarningTriangle } from '@opentiny/vue-icon'
import type { CoreTechnology, Project } from '../../technical-management/data/technical-management'

const CloseIcon = IconClose()
const ChevronRightIcon = IconChevronRight()
const WarningIcon = IconWarningTriangle()

const props = defineProps<{
  project: Project
  technologies: CoreTechnology[]
  attachments: Record<string, string>[]
}>()
const emit = defineEmits<{ close: []; openTechnology: [id: string]; openWeekly: [] }>()

import { boardSnapshot, boardTechnicalProfiles } from './boardSnapshot'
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
  draft.value = layout.value ? layout.value.map((group) => [...group]) : defaults()
  decisionDraft.value = decision.value
  decisionError.value = ''
  editingDecision.value = true
}
function cancelEdit() {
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
const unmet = computed(() => shownIndicators.value.filter((i) => i.met === false).length)
const warnings = computed(() => shownTech.value.filter((t) => t.health !== '正常').length)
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
const projectId = props.project.id
const configKey = 'rd.project.board.config.v1.' + projectId + (snapshot.value ? '.snapshot' : '')
const pools = computed(() => [
  indicators.value.map((m) => ({ key: m.id + '|' + m.name, label: m.name })),
  technologies.value.map((t) => ({ key: t.id, label: t.name })),
  samples.value.map((s) => ({ key: s.id, label: s.name })),
  resources.value.map((r) => ({ key: r.name, label: r.name })),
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
function chosen<T>(section: number, items: T[]): T[] {
  const keys = editingDecision.value ? draft.value[section] : layout.value?.[section]
  if (!keys) return items.slice(0, 3)
  return keys.flatMap((key) => {
    const index = pools.value[section].findIndex((item) => item.key === key)
    return index < 0 ? [] : [items[index]]
  })
}
const shownIndicators = computed(() => chosen(0, indicators.value))
const shownTech = computed(() => chosen(1, technologies.value))
const shownSamples = computed(() => chosen(2, samples.value))
const shownResources = computed(() => chosen(3, resources.value))
const selectedResource = ref('')
const drill = ref<HTMLDialogElement>()
const notice = ref<HTMLDialogElement>()
const achievement = ref('全部'),
  base = ref(''),
  active = ref('')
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
const rows = computed(() =>
  snapshot.value && boardTechnicalProfiles(projectId).length
    ? boardTechnicalProfiles(projectId).flatMap((profile, index) => {
        const technology =
          metricTech.value.find((item) => item.name === profile.name) ??
          props.technologies.find((item) => item.name === profile.name)
        if (!technology) return []
        const metric = profile.metric
        const met = achieved(metric.targetText, metric.current)
        const id = technology.id
        const module =
          profile.name === '归因算法' ? '缺陷检测模块' : `${profile.name}模块`
        const note = notes.value[id]
        return [
          {
            key: `${id}|detail-${index}`,
            id,
            name: profile.name,
            status: technology.status,
            health: technology.health,
            module,
            unit: metric.targetText.includes('%') ? '%' : '',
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
            detail: profile,
            risk: {
              problem: profile.risk.problem,
              reason: note?.reason || profile.risk.reason,
              solution: note?.solution || profile.risk.solution,
              plan: note?.plan || profile.risk.plan.join('；'),
            },
          },
        ]
      })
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
function openDrill(_id: string, _metric?: string) {
  if (editingDecision.value) return
  resetFilters()
  active.value = ''
  drill.value?.showModal()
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
}
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (notice.value?.open || drill.value?.open || event.defaultPrevented) return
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
      layout.value = saved.layout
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
  document.addEventListener('fullscreenchange', syncFullscreen)
  await nextTick()
  root.value?.querySelector<HTMLButtonElement>('.pb-return')?.focus()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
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
              <small v-if="i === 0 && unmet" class="is-danger">{{ unmet }} 项未达标</small>
              <small v-if="i === 1 && warnings" class="is-warn">{{ warnings }} 项预警</small>
            </header>
            <div class="pb-tiles" v-if="editingDecision">
              <TinySelect
                v-for="(_, slot) in draft[i]"
                :key="slot"
                :model-value="draft[i][slot]"
                :aria-label="title + '第' + (slot + 1) + '项'"
                popper-class="pb-bg-switch-popper"
                placeholder="添加卡片"
                @update:model-value="changeSlot(i, slot, $event)"
              >
                <TinyOption label="移除卡片" value="" />
                <TinyOption
                  v-for="entry in pools[i]"
                  :key="entry.key"
                  :label="entry.label"
                  :value="entry.key"
                />
              </TinySelect>
            </div>
            <div
              v-if="[shownIndicators, shownTech, shownSamples, shownResources][i]?.length"
              class="pb-tiles pb-card-grid"
            >
              <template v-if="i === 0">
                <button
                  v-for="m in shownIndicators"
                  :key="m.id + m.name"
                  class="pb-tile is-indicator"
                  :class="{ 'is-unmet': m.met === false }"
                  @click="openDrill(m.id, m.name)"
                >
                  <span class="pb-tile-top"
                    ><span class="pb-tag" :title="m.tag">{{ m.tag }}</span
                    ><span
                      class="pb-chip"
                      :class="{ 'is-ok': m.met, 'is-danger': m.met === false }"
                      >{{ m.met === null ? '待补录' : m.met ? '达标' : '未达标' }}</span
                    ></span
                  >
                  <span class="pb-tile-main"
                    ><span class="pb-tile-name">{{ m.name }}</span
                    ><span
                      class="pb-value"
                      :class="{ 'is-success': m.met, 'is-danger': m.met === false }"
                      >{{ m.current }}<small>{{ m.unit }}</small
                      ><small v-if="snapshot">当期值</small></span
                    ></span
                  >
                  <span
                    class="pb-meta-grid"
                    :style="
                      snapshot ? { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' } : undefined
                    "
                    ><span class="is-target"><small>目标值</small>{{ m.target }} {{ m.unit }}</span
                    ><span v-if="!snapshot"><small>上期值</small>{{ m.previous }} {{ m.unit }}</span
                    ><span class="is-benchmark"><small>竞品值</small>{{ entry(m.id)?.bench || '—' }}</span></span
                  >
                </button>
              </template>
              <template v-else-if="i === 1">
                <div
                  role="button"
                  tabindex="0"
                  @keydown.enter.self="openDrill(t.id)"
                  @keydown.space.self.prevent="openDrill(t.id)"
                  v-for="t in shownTech"
                  :key="t.id"
                  class="pb-tile is-tech"
                  @click="openDrill(t.id)"
                >
                  <span class="pb-tile-top pb-tech-top">
                    <span class="pb-tech-media">
                      <TinyTag
                        class="pb-tech-category"
                        :class="{
                          'is-large-model': t.category === '大模型',
                          'is-small-model': t.category === '小模型',
                          'is-smart-algorithm': t.category === '智能算法',
                        }"
                        type="info"
                        effect="light"
                        size="mini"
                        :value="t.category"
                      />
                      <TinyButton
                        class="pb-tech-original-button"
                        size="mini"
                        :aria-label="t.name + '原图'"
                        @click.stop="drawing(t.name + '原图')"
                      ><small>原图</small><span class="icon-original-arrow" aria-hidden="true">↗</span></TinyButton>
                    </span>
                    <span class="pb-tech-status" :data-health="t.health">
                      <WarningIcon v-if="t.health !== '正常'" aria-hidden="true" />
                      <small>{{ t.health }}</small>
                    </span>
                  </span>
                  <span class="pb-tile-main"
                    ><span
                      class="pb-tile-name"
                      >{{ t.name }}</span
                    ><span class="pb-model"
                      >{{ t.algorithm === '—' ? '模型 —' : t.algorithm }}
                      <span class="pb-model-param">{{ entry(t.id)?.params }}</span></span
                    ></span
                  >
                  <span class="pb-meta-rows"
                    ><span
                      ><small>自研要点</small
                      ><TinyTooltip :content="t.principle" placement="top"
                        ><span class="pb-ellipsis">{{ t.principle }}</span></TinyTooltip
                      ></span
                    ><span><small>协同部门</small>{{ t.department }}</span></span
                  >
                </div>
              </template>
              <template v-else-if="i === 2">
                <button
                  v-for="s in shownSamples"
                  :key="s.id"
                  class="pb-tile"
                  @click="openDrill(s.id)"
                >
                  <span class="pb-tile-top"
                    ><span class="pb-tag">{{ s.tag }}</span></span
                  >
                  <span class="pb-tile-main"
                    ><span class="pb-tile-name">{{ s.name }}</span
                    ><template v-if="'progress' in s"
                      ><span class="pb-progress-block">
                        <span class="pb-progress-summary">
                          <span>标注进度</span>
                          <span>{{ s.progress === null ? '—' : s.progress.toFixed(1) + '%' }}</span>
                        </span>
                        <TinyProgress
                          style="width: 100%"
                          :percentage="Math.min(100, s.progress ?? 0)"
                          :show-text="false"
                          :status="s.alert ? 'exception' : undefined"
                        /> </span
                    ></template
                    ><span v-else class="pb-value"
                      >{{ s.count }}<small>{{ s.unit }}</small></span
                    ></span
                  >
                  <span class="pb-meta-grid"
                    ><span v-for="(label, index) in ['已标注', '已采集', '目标体量']" :key="label"
                      ><small>{{ label }}</small
                      >{{
                        'amounts' in s
                          ? s.amounts[index]
                          : s.status === label
                            ? s.count + s.unit
                            : '—'
                      }}</span
                    ></span
                  >
                </button>
              </template>
              <template v-else>
                <button
                  v-for="r in shownResources"
                  :key="r.name"
                  class="pb-tile pb-resource-tile"
                  :class="{ 'is-selected': r.name === (selectedResource || shownResources[0]?.name) }"
                  @click="selectedResource = r.name; openDrill(r.id)"
                >
                  <span class="pb-tile-top"
                    ><span class="pb-tag">{{
                      'tag' in r ? r.tag : r.name.includes('边缘') ? '边缘' : 'GPU'
                    }}</span
                    ><span v-if="r.name === (selectedResource || shownResources[0]?.name)" class="pb-resource-check" aria-label="已选中">✓</span></span
                  >
                  <span class="pb-tile-main"
                    ><span class="pb-tile-name">{{ r.name }}</span
                    ><span v-if="'main' in r" class="pb-model">{{ r.main.join(' · ') }}</span
                    ><span v-else class="pb-value"
                      >{{ r.train + r.infer
                      }}<small>{{ r.name.includes('边缘') ? '台' : '卡' }}</small></span
                    ></span
                  >
                  <span class="pb-meta-rows is-center"
                    ><span v-if="'detail' in r">{{ r.detail }}</span
                    ><span v-else>训练 {{ r.train || '-' }} · 推理 {{ r.infer || '-' }}</span
                    ><span class="pb-muted">{{ r.techs.join(' · ') }}</span></span
                  >
                </button>
              </template>
            </div>
            <div v-else class="pb-empty">暂无{{ title }}</div>
          </section>
        </div>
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
                  v-for="row in risks"
                  :key="row.id"
                  tabindex="0"
                  @click="openDrill(row.id)"
                  @keydown.enter="openDrill(row.id)"
                >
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
                </tr>
                <tr v-if="!risks.length">
                  <td colspan="4">暂无问题风险</td>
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
            <span class="pb-decision-icon" aria-hidden="true">
              <span class="pb-decision-icon-check"></span>
            </span>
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
              :rows="2"
              :maxlength="200"
              :show-word-limit="true"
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
      <dialog
        ref="drill"
        class="drill"
        aria-label="技术明细"
        @cancel="guardCancel"
        @click.self="drill?.close()"
      >
        <header>
          <b>技术明细</b><TinyButton class="pb-tech-image-button" @click="drawing('架构图')">架构图</TinyButton
          >{{ project.name }}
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
          <TinyButton :disabled="!!riskDraft" @click="resetFilters">重置</TinyButton>共
          {{ visibleRows.length }} 条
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
                  v-for="(width, index) in [7, 8, 6, 7, 6, 6, 7, 4, 8, 4, 8, 5, 5, 5, 6, 3, 5]"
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
                  <th rowspan="2">技术原理</th>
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
                  :class="{ chosen: active === r.key }"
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
                    <span class="drill-project-id">{{ projectId }}</span>
                    <span class="drill-status-tag">{{ r.status }}</span>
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
                  <td>{{ r.algo.model }}<br /><span class="drill-secondary">{{ r.algo.badge }}</span><br />{{ r.detail.algo.src }}</td>
                  <td>{{ r.algo.params || '—' }}</td>
                  <td>{{ r.algo.points }}</td>
                  <td>{{ r.data.format || '—' }}</td>
                  <td>{{ r.data.source || '—' }}</td>
                  <td>{{ r.data.collected || '—' }}</td>
                  <td>训练 {{ r.power.trainCard || '—' }}<br />推理 {{ r.power.inferCard || '—' }}</td>
                  <td>训练 {{ r.power.trainCount || '—' }}<br />推理 {{ r.power.inferCount || '—' }}</td>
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
/* 浅色看板使用独立背景图，与周报沿用的 .boe-app-layout 装饰底区分；分区卡片仍沿用 .card-container */
.pb {
  position: fixed;
  inset: 0;
  z-index: 3000;
  flex-direction: column;
  color: var(--text-hue-1);
  font-size: 14px;
  --pb-tint-primary: color-mix(in srgb, var(--color-primary-hue-6) 12%, transparent);
  --pb-tint-success: color-mix(in srgb, var(--color-success-hue-6) 12%, transparent);
  --pb-tint-warning: color-mix(in srgb, var(--color-warning-hue-6) 14%, transparent);
  --pb-tint-danger: color-mix(in srgb, var(--color-danger-hue-6) 12%, transparent);
}
:root:not([theme-mode='dark']) .pb.boe-app-layout.is-bg-current {
  background: #f2f6fb;
}
:root:not([theme-mode='dark']) .pb.boe-app-layout.is-bg-dark {
  background: #f5f7fa;
}
:root:not([theme-mode='dark']) .pb.boe-app-layout.is-bg-dark {
  background: #9aadc0;
}
:root:not([theme-mode='dark']) .pb.boe-app-layout.is-bg-current::before,
:root:not([theme-mode='dark']) .pb.boe-app-layout.is-bg-dark::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: url('../../../../assets/board-bg-current.jpg') center / cover no-repeat;
  opacity: 1;
}
:root:not([theme-mode='dark']) .pb.boe-app-layout.is-bg-dark::before {
  background-image: url('../../../../assets/board-bg-dark.jpg');
  opacity: 0.6;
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
  font-size: 22px;
  font-weight: 600;
  line-height: 1.3;
}
.pb-status {
  padding: 2px 8px;
  border-radius: var(--border-radius-base);
  font-size: 12px;
  font-weight: 500;
  color: var(--color-primary-hue-6);
  background: var(--pb-tint-primary);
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
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 12px 20px 20px;
}

.pb-quad {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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
  padding: 20px;
}

.pb-section > header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid var(--divider-hue-2);
}
.pb-quad > .pb-section > header {
  padding-top: 0;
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
.is-success,
.pb-chip.is-ok {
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
.pb-quad > .pb-section:nth-child(-n + 2) .pb-card-grid > .pb-tile {
  height: auto;
}
.pb-quad > .pb-section:nth-child(3) .pb-tile-main {
  justify-content: flex-start;
}
.pb-quad > .pb-section:nth-child(3) .pb-tile-name {
  margin-top: 12px;
}
.pb-quad > .pb-section:nth-child(4) .pb-tile-main {
  justify-content: center;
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
  border-radius: var(--border-radius-base);
  background: var(--bg-color-hue-1);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.pb-tile:hover {
  border-color: var(--color-primary-hue-6);
}
.pb-resource-tile.is-selected {
  position: relative;
  border: 1px solid var(--color-primary-hue-6);
  background: var(--bg-color-hue-1);
}
.pb-resource-check {
  display: grid;
  flex: none;
  place-items: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  color: #fff;
  background: var(--color-primary-hue-6);
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
}
.pb-resource-tile.is-selected .pb-meta-rows > span {
  background: var(--bg-card-hue-1);
}
.pb-resource-tile .pb-meta-rows {
  gap: 6px;
}
.pb-resource-tile .pb-meta-rows > span {
  height: 32px;
  min-height: 32px;
  box-sizing: border-box;
  align-items: center;
  padding: 0 8px;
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
  width: max-content;
  min-width: 0;
  padding-top: 4px !important;
  padding-bottom: 4px !important;
  padding-right: 4px !important;
  padding-left: 4px !important;
  border-radius: 4px !important;
  font-size: 12px !important;
  border-color: var(--color-primary-hue-3) !important;
  color: var(--color-primary-hue-6) !important;
  background: var(--color-primary-hue-1) !important;
}
.pb-tech-image-button:hover {
  border-color: var(--color-primary-hue-6) !important;
  background: var(--color-primary-hue-2) !important;
}
.pb-tile-top.pb-tech-top {
  flex-wrap: wrap;
  gap: 4px;
}
.pb-tech-category.tiny-tag {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 5px;
  border: 0;
  border-radius: 4px;
  background: var(--tag-info-light-bg-color);
  color: var(--text-hue-2);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}
.pb-tech-category.is-large-model {
  color: #0081ff;
}
.pb-tech-category.is-small-model {
  color: #13afba;
}
.pb-tech-category.is-smart-algorithm {
  color: #7a45f7;
}
.pb-tech-media .pb-tech-original-button {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 2px;
  min-width: 0;
  height: 20px;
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
.pb-tech-original-button .icon-original-arrow {
  font-size: 8px;
  line-height: 1;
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
  color: color-mix(in srgb, var(--color-warning-hue-7) 55%, var(--text-hue-1));
  font-weight: 600;
}
.pb-tech-status[data-health='预警'] {
  box-sizing: border-box;
  width: max-content;
  padding-inline: 4px;
}
.pb-tech-status[data-health='异常'] {
  background: var(--pb-tint-danger);
  color: color-mix(in srgb, var(--color-danger-hue-6) 65%, var(--text-hue-1));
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
  justify-content: center;
  text-align: center;
  gap: 13px;
}
.pb-tile.is-tech .pb-tile-name {
  color: #909399;
  font-size: 12px !important;
  font-weight: 500;
}
.pb-tile.is-tech .pb-model {
  display: flex;
  width: 100%;
  flex-direction: row;
  align-items: baseline;
  justify-content: center;
  gap: 12px;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.2;
}
.pb-tile.is-tech .pb-meta-rows {
  flex: 0 0 auto;
  margin-top: auto;
  gap: 6px;
}
.pb-tile.is-tech .pb-meta-rows > span {
  height: 32px;
  min-height: 32px;
  box-sizing: border-box;
  align-items: center;
  padding: 0 16px;
  gap: 8px;
}
.pb-tile.is-tech .pb-meta-rows small {
  display: inline-flex;
  height: 66.6667%;
  align-items: center;
  box-sizing: border-box;
  font-size: 13px;
  font-weight: 600;
  padding-right: 8px;
  border-right: 1px solid var(--divider-hue-2);
}
.pb-tile.is-unmet {
  position: relative;
  isolation: isolate;
  border-color: color-mix(in srgb, var(--color-danger-hue-6) 28%, var(--divider-hue-2));
  background: transparent;
}
.pb-tile.is-unmet::before {
  position: absolute;
  z-index: -1;
  inset: 1px;
  border-radius: inherit;
  background: var(--bg-color-hue-1);
  content: '';
}
.pb-tile.is-unmet > * {
  position: relative;
  z-index: 1;
}
.pb-tile.is-unmet:hover,
.pb-tile.is-unmet:focus-visible {
  border-color: var(--color-danger-hue-6);
  outline: none;
  box-shadow: none;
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
.pb-chip {
  flex: none;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 500;
}
.pb-chip.is-ok {
  background: var(--pb-tint-success);
  color: var(--color-success-hue-7);
}
.pb-chip.is-warn {
  background: var(--pb-tint-warning);
}
.pb-chip.is-danger {
  background: var(--color-danger-hue-1);
  color: var(--color-danger-hue-6);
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
  font-size: 12px;
  font-weight: 500;
  line-height: 1.35;
  color: #909399;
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
  color: #909399;
  font-size: 10px;
  line-height: 20px;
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
  color: var(--color-primary-hue-6);
}
.pb-tile.is-tech .pb-model-param {
  display: inline;
  flex: none;
  font-size: 16px !important;
  line-height: 1.4;
  text-align: right;
}
@layer boe-typography {
  :global(body .pb .pb-tile.is-tech .pb-tile-name) {
    font-size: 12px !important;
  }
  :global(body .pb .pb-tile.is-tech .pb-model-param) {
    font-size: 16px !important;
  }
}
.pb-meta-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0;
  overflow: hidden;
  border-radius: var(--border-radius-small);
  background: var(--bg-card-hue-1);
}
.pb-meta-grid > span {
  position: relative;
  display: grid;
  align-content: center;
  gap: 2px;
  min-width: 0;
  padding: 4px 2px;
  overflow-wrap: anywhere;
  text-align: center;
  font-weight: 500;
  color: var(--text-hue-2);
  background: var(--bg-card-hue-1);
}
.pb-quad > .pb-section:nth-child(3) .pb-meta-grid > span {
  padding-top: 8px;
  padding-bottom: 8px;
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
.pb-tile.is-unmet .pb-meta-grid > .is-target,
.pb-tile.is-unmet .pb-meta-grid > .is-benchmark {
  background: var(--bg-card-hue-1);
}
.pb-quad > .pb-section:first-child .pb-meta-grid {
  min-height: 70px;
  box-sizing: border-box;
}
.pb-meta-grid small,
.pb-meta-rows small {
  font-weight: 400;
  color: var(--text-hue-3);
  flex: none;
}
.pb-meta-rows {
  display: grid;
  gap: 4px;
  color: var(--text-hue-2);
}
.pb-meta-rows > span {
  display: flex;
  gap: 8px;
  min-width: 0;
  padding: 4px 8px;
  border-radius: var(--border-radius-small);
  background: var(--bg-card-hue-1);
}
.pb-meta-rows :deep(.tiny-tooltip),
.pb-ellipsis {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pb-meta-rows.is-center > span {
  justify-content: center;
  text-align: center;
}
.pb-risk {
  --color-border-light: #e9ecf1;
  --color-primary-bg: #eef6ff;
  margin-top: 8px;
  gap: 16px;
  padding: 20px;
}
.pb-risk > header {
  padding-top: 0;
}
/* BOE table / 6-15-table：圆角外框、浅灰表头和横向分割线。 */
.pb-risk-table {
  min-width: 0;
  overflow-x: auto;
}
.pb-risk .boe-table {
  --boe-table-row-height: 48px;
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
  line-height: 24px;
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
.pb-risk :is(th, td):first-child {
  text-align: left;
}
.pb-risk :is(th, td):not(:first-child):not(:last-child) {
  text-align: center;
}
.pb-risk :is(th, td):last-child {
  text-align: right;
}
.pb-risk th {
  background: var(--table-header-bg-color);
  color: var(--text-hue-2);
  font-weight: 500;
}
.pb-risk td {
  background: #fff;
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
  grid-template-columns: max-content 1px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 20px;
}
.pb-decision-heading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.pb-decision-icon {
  position: relative;
  display: block;
  width: 16px;
  height: 16px;
}
.pb-decision-icon::before,
.pb-decision-icon::after {
  position: absolute;
  border-radius: 3px;
  content: '';
}
.pb-decision-icon::before {
  inset: 0 0 4px 4px;
  background: linear-gradient(145deg, var(--color-primary-hue-4), var(--color-primary-hue-7));
}
.pb-decision-icon::after {
  inset: 2px 3px 1px 0;
  background:
    linear-gradient(white, white) 3px 4px / 6px 1px no-repeat,
    linear-gradient(white, white) 3px 7px / 3px 1px no-repeat,
    linear-gradient(145deg, var(--color-primary-hue-2), var(--color-primary-hue-5));
  box-shadow: inset 0 0 0 1px var(--color-primary-hue-3);
}
.pb-decision-icon-check {
  position: absolute;
  z-index: 1;
  right: 0;
  bottom: 0;
  display: grid;
  box-sizing: border-box;
  width: 9px;
  height: 9px;
  place-items: center;
  border: 1px solid var(--color-primary-hue-2);
  border-radius: 50%;
  background: var(--color-primary-hue-7);
}
.pb-decision-icon-check::after {
  box-sizing: border-box;
  width: 4px;
  height: 3px;
  border: solid white;
  border-width: 0 0 1px 1px;
  transform: translateY(-0.5px) rotate(-45deg);
  content: '';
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
  border-radius: 8px;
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
@media (max-width: 900px) {
  .pb-quad {
    grid-template-columns: 1fr;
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
.drill header label {
  display: flex;
  align-items: center;
  gap: 8px;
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
  width: 96vw;
  padding: 24px;
  height: fit-content;
  min-height: 0;
  max-height: min(80vh, calc(100vh - 48px));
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
  overflow: auto;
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
  max-height: 65vh;
  align-items: stretch;
}
.drill-content.is-expanded {
  grid-template-columns: minmax(0, 1fr) minmax(220px, 24%);
}
.drill table {
  border-collapse: collapse;
  line-height: 1.7;
  width: 100%;
  min-width: 1480px;
  table-layout: fixed;
}
.drill th,
.drill td {
  padding: 10px 8px;
  border: 1px solid var(--divider-hue-2);
}
.drill th,
.drill tr:hover,
.chosen {
  background: var(--bg-card-hue-1);
}
.drill th {
  color: #606266;
  font-weight: 400;
}
.drill-project-id,
.drill-status-tag,
.drill-secondary {
  color: var(--text-hue-3);
}
.drill-status-tag {
  display: inline-block;
  margin-left: 4px;
  padding: 0 4px;
  color: var(--color-success-hue-6);
  border: 1px solid color-mix(in srgb, var(--color-success-hue-6) 25%, transparent);
  border-radius: 4px;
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
  max-width: 240px;
  white-space: normal;
  min-width: 0;
}
.drill table {
  width: 100%;
}
.drill .chosen {
  background: var(--color-primary-hue-1);
}
.drill thead {
  position: sticky;
  top: 0;
}
@media (max-width: 1100px) {
  .drill header { flex-wrap: wrap; }
  .drill aside {
    padding: 12px;
  }
}
</style>
