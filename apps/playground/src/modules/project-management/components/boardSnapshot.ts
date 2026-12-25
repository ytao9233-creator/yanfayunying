import source from './board-data.json'
import type { CoreTechnology } from '../../technical-management/data/technical-management'

const { indicator, tech, data, compute } = source.pools
// 按指标关联技术、数据集及风险，技术卡片的展示顺序独立。
const links = [
  ['ind-1', 'tech-3', 'data-1', 1],
  ['ind-2', 'tech-1', 'data-2', 0],
  ['ind-3', 'tech-2', 'data-3', 2],
] as const
export function boardSnapshot(projectId: string, technologies: CoreTechnology[]) {
  if (projectId !== 'PRJ-2026-014') return null
  const entries = links.map(([metricKey, techKey, dataKey, riskIndex]) => {
    const m = indicator.find((x) => x.key === metricKey)!
    const t = tech.find((x) => x.key === techKey)!
    const d = data.find((x) => x.key === dataKey)!
    const original = technologies.find((x) => x.name === t.name)
    const [problem, reason, solution, plan] = source.risks[riskIndex]
    const id = 'snapshot-' + techKey
    const target = m.target.replace(m.unit, '').trim()
    const technology: CoreTechnology = {
      id,
      projectId,
      name: t.name,
      center: original?.center ?? '',
      owner: original?.owner ?? '',
      duty: original?.duty ?? '',
      department: t.dept,
      status: original?.status ?? '开发',
      health: t.accent ? '预警' : '正常',
      category: t.tag,
      principle: t.points,
      algorithm: t.model || '—',
      data: d.name,
      trainingCompute: '',
      inferenceCompute: '',
      indicators: [{ name: m.name, target, current: m.value, unit: m.unit, previous: '' }],
      risk: problem,
    }
    return {
      id,
      technology,
      originalId: original?.id,
      tag: m.tag,
      bench: m.bench,
      params: t.params + t.paramUnit,
      techKey,
      sample: {
        id,
        name: d.name,
        tag: d.tag,
        status: '已采集',
        count: d.collected,
        unit: d.collectedUnit,
        progress:
          Number(d.collected) > 0 ? (Number(d.annotated) / Number(d.collected)) * 100 : null,
        alert: dataKey === 'data-3',
        amounts: [
          d.annotated + d.annotatedUnit,
          d.collected + d.collectedUnit,
          d.goal + d.goalUnit,
        ],
      },
      risk: { id, issue: problem, cause: reason, solution, plan, alert: false },
      riskIndex,
    }
  })
  const resources = compute.slice(0, 3).map((r) => {
    const names = 'techs' in r && Array.isArray(r.techs) ? r.techs : []
    const related = names.length
      ? entries.filter((x) => names.includes(x.technology.name))
      : entries.filter((x) => r.lines[1].includes(x.technology.name))
    return {
      key: r.key,
      id: related[0]?.id ?? '',
      name: r.model,
      tag: r.tag,
      cards: 'cards' in r ? r.cards : '',
      pflops: 'pflops' in r ? r.pflops : '',
      usage: 'usage' in r ? r.usage : '',
      usageUnit: 'usageUnit' in r ? r.usageUnit : '',
      main: r.main,
      detail: r.lines[0],
      train: 0,
      infer: 0,
      techs: related.map((x) => x.technology.name),
    }
  })
  return {
    entries,
    resources,
    decision: source.decision,
    risks: [...entries].sort((a, b) => a.riskIndex - b.riskIndex).map((x) => x.risk),
    technologies: [...entries]
      .sort((a, b) => a.techKey.localeCompare(b.techKey))
      .map((x) => x.technology),
  }
}

export function boardTechnicalProfiles(projectId: string) {
  const prefix = `${projectId}|`
  return Object.entries(source.profiles)
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, profile]) => ({ name: key.slice(prefix.length), ...profile }))
}

export function boardProfileByName(name: string, projectId?: string) {
  const preferred = projectId ? source.profiles[`${projectId}|${name}`] : undefined
  if (preferred) return { name, ...preferred }
  const hit = Object.entries(source.profiles).find(([key]) => key.endsWith(`|${name}`))
  return hit ? { name, ...hit[1] } : null
}
