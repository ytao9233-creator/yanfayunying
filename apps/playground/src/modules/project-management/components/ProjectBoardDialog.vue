<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  Progress as TinyProgress,
  Button as TinyButton,
  Tooltip as TinyTooltip,
  Input as TinyInput,
  Option as TinyOption,
  Select as TinySelect,
} from '@opentiny/vue'
import type { CoreTechnology, Project } from '../../technical-management/data/technical-management'

const props = defineProps<{
  project: Project
  technologies: CoreTechnology[]
  attachments: Record<string, string>[]
}>()
const emit = defineEmits<{ close: []; openTechnology: [id: string]; openWeekly: [] }>()

import { boardSnapshot } from './boardSnapshot'
const snapshot = computed(() => boardSnapshot(props.project.id, props.technologies))
const entry = (id: string) => snapshot.value?.entries.find((x) => x.id === id)
const technologies = computed(() => snapshot.value?.technologies ?? props.technologies)
const metricTech = computed(
  () => snapshot.value?.entries.map((x) => x.technology) ?? props.technologies
)
const root = ref<HTMLElement>()
const isFullscreen = ref(false)
const bgVersion = ref<'current' | 'dark' | 'original'>('current')
const bgOptions = [
  { value: 'current', label: '背景方案A' },
  { value: 'dark', label: '背景方案B' },
  { value: 'original', label: '背景方案C' },
] as const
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
  metricTech.value.flatMap((t) => {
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
        algo: { model: t.algorithm || '—', badge: t.category, points: t.principle },
        data: {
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
const selected = computed(() => visibleRows.value.find((r) => r.key === active.value))
function selectRow(key: string) {
  if (riskDraft.value) return
  active.value = key
}
function resetFilters() {
  if (riskDraft.value) return
  achievement.value = '全部'
  base.value = ''
  active.value = ''
}
function openDrill(id: string, metric?: string) {
  if (editingDecision.value) return
  resetFilters()
  active.value =
    rows.value.find((r) => r.id === id && (!metric || r.metric.name === metric))?.key || ''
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
  root.value?.querySelector<HTMLButtonElement>('.pb-close')?.focus()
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
      class="pb boe-app-layout"
      :class="'is-bg-' + bgVersion"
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
          <TinySelect
            v-model="bgVersion"
            class="pb-bg-switch"
            aria-label="切换背景版本"
            :popper-append-to-body="true"
            popper-class="pb-bg-switch-popper"
          >
            <TinyOption
              v-for="item in bgOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </TinySelect>

          <TinyButton class="pb-btn" @click="emit('openWeekly')">周报看板</TinyButton>
          <TinyButton class="pb-btn" @click="toggleFullscreen">{{
            isFullscreen ? '退出全屏' : '全屏展示'
          }}</TinyButton>
          <TinyButton
            class="pb-btn pb-btn--primary pb-close"
            type="primary"
            aria-label="关闭看板"
            @click="emit('close')"
            >关闭</TinyButton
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
              <TinyButton v-if="i === 1" size="mini" @click="drawing('架构图')">架构图</TinyButton>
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
              class="pb-tiles"
            >
              <template v-if="i === 0">
                <button
                  v-for="m in shownIndicators"
                  :key="m.id + m.name"
                  class="pb-tile"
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
                    ><span><small>目标值</small>{{ m.target }} {{ m.unit }}</span
                    ><span v-if="!snapshot"><small>上期值</small>{{ m.previous }} {{ m.unit }}</span
                    ><span><small>竞品值</small>{{ entry(m.id)?.bench || '—' }}</span></span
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
                  class="pb-tile"
                  @click="openDrill(t.id)"
                >
                  <span class="pb-tile-top"
                    ><span class="pb-tag">{{ t.category }}</span
                    ><TinyButton size="mini" @click.stop="drawing(t.name + '原图')">原图</TinyButton
                    ><span
                      class="pb-chip"
                      :class="
                        t.health === '正常'
                          ? 'is-ok'
                          : t.health === '预警'
                            ? 'is-warn'
                            : 'is-danger'
                      "
                      >{{ t.health }}</span
                    ></span
                  >
                  <span class="pb-tile-main"
                    ><span
                      class="pb-tile-name"
                      :class="{ 'is-danger': snapshot && t.health !== '正常' }"
                      >{{ t.name }}</span
                    ><span class="pb-model"
                      >{{ t.algorithm === '—' ? '模型 —' : t.algorithm }}
                      {{ entry(t.id)?.params }}</span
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
                      ><span :class="{ 'is-danger': s.alert }"
                        >标注进度
                        {{ s.progress === null ? '—' : s.progress.toFixed(1) + '%' }}</span
                      ><TinyProgress
                        style="width: 100%"
                        :percentage="Math.min(100, s.progress ?? 0)"
                        :show-text="false"
                        :status="s.alert ? 'exception' : undefined" /></template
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
                  class="pb-tile"
                  @click="openDrill(r.id)"
                >
                  <span class="pb-tile-top"
                    ><span class="pb-tag">{{
                      'tag' in r ? r.tag : r.name.includes('边缘') ? '边缘' : 'GPU'
                    }}</span></span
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
          <table class="boe-table" aria-label="问题风险">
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
        </section>
        <section
          class="pb-section pb-decision card-container boe-content-surface"
          aria-label="决策知悉"
        >
          <span class="pb-decision-label">决策知悉</span>
          <div class="pb-decision-body">
            <template v-if="editingDecision">
              <TinyInput
                v-model="decisionDraft"
                type="textarea"
                :rows="2"
                :maxlength="200"
                show-word-limit
                placeholder="填写需要决策或知悉的事项"
              />
              <span v-if="decisionError" role="alert" class="is-danger">{{ decisionError }}</span>
            </template>
            <span v-else :class="{ 'pb-muted': !decision }">{{
              decision || '暂无需要决策或知悉的事项'
            }}</span>
          </div>
          <div class="pb-decision-actions">
            <template v-if="editingDecision">
              <TinyButton class="pb-btn" @click="draft = defaults()">恢复默认</TinyButton>
              <TinyButton class="pb-btn" @click="cancelEdit">取消</TinyButton>
              <TinyButton class="pb-btn pb-btn--primary" type="primary" @click="saveDecision"
                >保存</TinyButton
              >
            </template>
            <TinyButton v-else class="pb-btn" @click="startDecisionEdit">编辑</TinyButton>
          </div>
        </section>
      </div>
      <dialog ref="drill" class="drill" aria-label="技术明细" @cancel="guardCancel">
        <header>
          <b>技术明细</b><TinyButton @click="drawing('架构图')">架构图</TinyButton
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
          <TinyButton :disabled="!!riskDraft" @click="drill?.close()">关闭</TinyButton>
        </header>
        <div class="drill-content">
          <div class="scroll-table">
            <table class="boe-table">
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
                  @click="selectRow(r.key)"
                >
                  <td>
                    {{ r.module }}<br />{{ r.metric.current }}{{ r.unit }} {{ r.metric.name }}
                  </td>
                  <td>
                    <button class="is-primary" @click="selectRow(r.key)">{{ r.name }}</button
                    ><br />{{ projectId }} {{ r.status }}
                  </td>
                  <td>{{ r.metric.name }}</td>
                  <td>{{ r.metric.targetText }}<br />{{ entry(r.id)?.bench || '—' }}</td>
                  <td :class="{ 'is-danger': r.result === '未达成' }">
                    {{ r.metric.current }}{{ r.unit }}
                  </td>
                  <td>{{ r.metric.prev }}</td>
                  <td>{{ r.algo.model }}<br />{{ r.algo.badge }}</td>
                  <td>{{ entry(r.id)?.params || '—' }}</td>
                  <td>{{ r.algo.points }}</td>
                  <td>—</td>
                  <td>{{ r.data.source }}</td>
                  <td>{{ r.data.collected }}</td>
                  <template v-if="r.power.quotas"
                    ><td>
                      <div v-for="q in r.power.quotas" :key="q.name">{{ q.tag }} {{ q.name }}</div>
                    </td>
                    <td>
                      <div v-for="q in r.power.quotas" :key="q.name">
                        项目配额 {{ q.main.join(' · ') }}
                      </div>
                    </td></template
                  ><template v-else
                    ><td>训练 {{ r.power.trainCard }}<br />推理 {{ r.power.inferCard }}</td>
                    <td>{{ r.power.trainCount }}<br />{{ r.power.inferCount }}</td></template
                  >
                  <td>—</td>
                  <td>
                    <button class="is-primary" @click.stop="drawing(r.name + '原图')">查看</button>
                  </td>
                  <td>
                    <button
                      v-if="!snapshot || entry(r.id)?.originalId"
                      :disabled="!!riskDraft"
                      class="is-primary"
                      @click.stop="editTech(entry(r.id)?.originalId ?? r.id)"
                    >
                      技术详情</button
                    ><span v-else>—</span>
                  </td>
                </tr>
                <tr v-if="!visibleRows.length">
                  <td colspan="17">没有符合筛选条件的技术明细</td>
                </tr>
              </tbody>
            </table>
          </div>
          <aside v-if="selected">
            <button v-if="!riskDraft" style="float: right" @click="active = ''">收起</button
            ><b>{{ selected.name }}</b>
            <p>{{ selected.metric.name }} · 所属模块 {{ selected.module }}</p>
            <p>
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
            <b>问题风险</b>
            <p>{{ selected.risk.problem || '暂无风险问题' }}</p>
            <template v-if="riskDraft"
              ><label v-for="field in ['reason', 'solution', 'plan'] as const" :key="field"
                >{{ { reason: '原因分析', solution: '解决方案', plan: '进展计划' }[field]
                }}<TinyInput type="textarea" :rows="2" v-model="riskDraft[field]"
              /></label>
              <p role="alert" v-if="riskError">{{ riskError }}</p>
              <TinyButton @click="riskDraft = null">取消</TinyButton
              ><TinyButton type="primary" @click="saveRisk">保存</TinyButton></template
            >
            <template v-else
              ><b>原因分析</b>
              <p>{{ selected.risk.reason || '—' }}</p>
              <b>解决方案</b>
              <p>{{ selected.risk.solution || '—' }}</p>
              <b>进展计划</b>
              <p>{{ selected.risk.plan || '—' }}</p>
              <TinyButton @click="editRisk">编辑风险</TinyButton></template
            >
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
  padding: 12px 24px;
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
  border-radius: var(--border-radius-base, 4px);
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
  border-radius: var(--border-radius-base, 4px);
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
  padding: 0 24px 4px;
}

.pb-quad {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.pb-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 0 12px 12px;
  container: pb-section / inline-size;
}

.pb-section > header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid var(--divider-hue-2);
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
.pb-tile {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  height: 162px;
  padding: 6px;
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
  background: var(--pb-tint-danger);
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
  font-weight: 500;
  line-height: 1.35;
  color: var(--text-hue-2);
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
.pb-value small {
  font-weight: 400;
  color: var(--text-hue-2);
}
.pb-model {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-hue-1);
}
.pb-meta-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  overflow: hidden;
  border-radius: var(--border-radius-small);
  background: var(--divider-hue-2);
}
.pb-meta-grid > span {
  display: grid;
  gap: 2px;
  min-width: 0;
  padding: 4px 2px;
  overflow-wrap: anywhere;
  text-align: center;
  font-weight: 500;
  color: var(--text-hue-2);
  background: var(--bg-card-hue-1);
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
  margin-top: 8px;
  gap: 8px;
}
.pb-risk table {
  width: 100%;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0;
  line-height: 24px;
  background: var(--bg-hue-1);
  border: 1px solid var(--divider-hue-2);
}
.pb-risk :is(th, td) {
  height: 48px;
  padding: 0 16px;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  box-shadow: inset 0 -1px 0 var(--divider-hue-3);
}
.pb-risk th {
  background: var(--table-header-bg-color);
  color: var(--text-hue-2);
  font-weight: 500;
}
.pb-risk tbody tr:hover td {
  background: var(--color-primary-hue-1);
  cursor: pointer;
}
.pb-decision {
  flex-direction: row;
  align-items: center;
  gap: 16px;
  margin-top: 8px;
  padding: 12px;
}
.pb-decision-label {
  flex: none;
  font-weight: 600;
  color: var(--color-primary-hue-6);
}
.pb-decision-body {
  display: grid;
  flex: 1;
  gap: 4px;
  min-width: 0;
  color: var(--text-hue-1);
  font-size: 14px;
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
  .pb-head,
  .pb-decision {
    flex-direction: column;
    align-items: stretch;
  }
  .pb-body {
    padding: 0 12px;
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
  padding: 18px;
  border-radius: 8px;
  background: var(--bg-hue-1);
  color: var(--text-hue-1);
}
.drill {
  width: 96vw;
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
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.drill header label:first-of-type {
  margin-left: auto;
}
.scroll-table {
  overflow: auto;
  flex: 1;
  max-height: 70vh;
}
.drill table {
  border-collapse: collapse;
  white-space: nowrap;
  line-height: 1.7;
  width: 100%;
}
.drill th,
.drill td {
  padding: 8px;
  border: 1px solid var(--divider-hue-2);
}
.drill th,
.drill tr:hover,
.chosen {
  background: var(--bg-card-hue-1);
}
.drill tbody tr {
  cursor: pointer;
}
.drill aside {
  width: min(360px, 35%);
  max-height: 70vh;
  overflow: auto;
  line-height: 1.7;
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
  max-width: 300px;
  white-space: normal;
  min-width: 120px;
}
.drill table {
  width: max-content;
}
.drill .chosen {
  background: var(--color-primary-hue-1);
}
.drill thead {
  position: sticky;
  top: 0;
}
.drill td:last-child {
  position: sticky;
  right: 0;
  background: var(--bg-hue-1);
}
</style>
