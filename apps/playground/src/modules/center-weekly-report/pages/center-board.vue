<script setup lang="ts">
import { ref } from 'vue'
import { IconLeftWardArrow } from '@opentiny/vue-icon'
import {
  boardTasks,
  centerOwner,
  centerTitle,
  contentTabs,
  filterLabels,
  metricCards,
  projectColumns,
  taskColumns,
} from '../data/center-board'

const LeftIcon = IconLeftWardArrow()
const router = useRouter()
const goBack = () => {
  router.push('/center-weekly-report')
}

const lineClass = (line: string) => {
  if (line.startsWith('正常') || line.startsWith('在研')) return 'is-success'
  if (line.startsWith('预警')) return 'is-warning'
  return ''
}

const boardGoals = boardTasks.reduce<{ name: string; tasks: typeof boardTasks }[]>((groups, task) => {
  const current = groups[groups.length - 1]
  if (current && current.name === task.goal) current.tasks.push(task)
  else groups.push({ name: task.goal, tasks: [task] })
  return groups
}, [])

const goalRows = (goal: (typeof boardGoals)[number]) =>
  goal.tasks.reduce((count, task) => count + task.projects.length, 0)

/** 序号固定。名称和目标更宽，等级、进度、风险、状态更窄。 */
const defaultColumnWidths = [44, 160, 180, 200, 168, 72, 180, 160, 200, 140, 176, 64, 72, 64, 72, 160, 140]
const columnWidths = ref<number[]>(defaultColumnWidths.slice())
const resizingIndex = ref(-1)
let resizeStartX = 0
let resizeStartWidth = 0

const columnStyle = (index: number) => {
  const width = columnWidths.value[index]
  return width ? { width: `${width}px` } : undefined
}

const startResize = (index: number, event: PointerEvent) => {
  if (event.button !== 0) return
  if (!columnWidths.value.length) columnWidths.value = defaultColumnWidths.slice()
  resizingIndex.value = index
  resizeStartX = event.clientX
  resizeStartWidth = columnWidths.value[index] ?? 120
  const target = event.currentTarget as HTMLElement
  target.setPointerCapture?.(event.pointerId)
  window.addEventListener('pointermove', onResizeMove)
  window.addEventListener('pointerup', endResize)
}

const onResizeMove = (event: PointerEvent) => {
  if (resizingIndex.value < 0) return
  const floor = defaultColumnWidths[resizingIndex.value] ?? 56
  const next = Math.max(floor, Math.round(resizeStartWidth + event.clientX - resizeStartX))
  columnWidths.value[resizingIndex.value] = next
}

const endResize = () => {
  resizingIndex.value = -1
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', endResize)
}
</script>

<template>
  <div class="center-board">
    <header class="center-banner">
      <div class="center-banner-main">
        <div class="center-title-row">
          <button type="button" class="back-link" aria-label="返回" @click="goBack">
            <LeftIcon class="ui-icon" />
          </button>
          <h1>{{ centerTitle }}</h1>
        </div>
        <p>{{ centerOwner }}</p>
      </div>
      <div class="center-tools">
        <button type="button" class="tool-btn is-disabled" disabled>健康度雷达</button>
        <button v-for="label in filterLabels" :key="label" type="button" class="tool-btn">{{ label }}</button>
        <button type="button" class="tool-btn">搜索</button>
        <button type="button" class="tool-btn is-primary">图谱</button>
      </div>
    </header>

    <section class="metric-row" aria-label="中心指标">
      <article v-for="card in metricCards" :key="card.unit" class="metric-card">
        <div class="metric-value">
          <strong>{{ card.value }}</strong>
          <span>{{ card.unit }}</span>
        </div>
        <div v-if="card.lines.length" class="metric-lines">
          <p v-for="line in card.lines" :key="line" :class="lineClass(line)">{{ line }}</p>
        </div>
      </article>
    </section>

    <div class="audit-bar">
      <span>汇报审核 0</span>
      <span>共 0 项</span>
    </div>

    <section class="board-panel">
      <div class="content-tabs" role="tablist" aria-label="看板内容">
        <span
          v-for="tab in contentTabs"
          :key="tab"
          class="content-tab"
          :class="{ 'is-active': tab === contentTabs[0] }"
          role="tab"
          :aria-selected="tab === contentTabs[0]"
        >{{ tab }}</span>
        <div class="table-actions">
          <button type="button" class="tool-btn">编辑</button>
          <button type="button" class="tool-btn">全屏</button>
        </div>
      </div>
      <div class="table-scroll">
        <table class="board-table" :class="{ 'is-sized': columnWidths.length, 'is-resizing': resizingIndex >= 0 }">
          <colgroup>
            <col v-for="(width, index) in columnWidths" :key="index" :style="{ width: `${width}px` }" />
          </colgroup>
          <thead>
            <tr>
              <th class="is-index-head" rowspan="2" :style="columnStyle(0)">
                <span class="col-resizer" :class="{ 'is-active': resizingIndex === 0 }" @pointerdown.stop.prevent="startResize(0, $event)" />
              </th>
              <th class="group-task" :colspan="taskColumns.length"><span class="group-label">重点任务</span></th>
              <th class="group-project" :colspan="projectColumns.length"><span class="group-label">支撑项目</span></th>
            </tr>
            <tr>
              <th v-for="(column, index) in taskColumns" :key="column" class="leaf-head" :style="columnStyle(index + 1)">
                {{ column }}
                <span class="col-resizer" :class="{ 'is-active': resizingIndex === index + 1 }" @pointerdown.stop.prevent="startResize(index + 1, $event)" />
              </th>
              <th
                v-for="(column, index) in projectColumns"
                :key="column"
                class="leaf-head"
                :style="columnStyle(taskColumns.length + 1 + index)"
              >
                {{ column }}
                <span
                  class="col-resizer"
                  :class="{ 'is-active': resizingIndex === taskColumns.length + 1 + index }"
                  @pointerdown.stop.prevent="startResize(taskColumns.length + 1 + index, $event)"
                />
              </th>
            </tr>
          </thead>
          <tbody>
            <template v-for="goal in boardGoals" :key="goal.tasks[0].index">
              <template v-for="(task, taskIndex) in goal.tasks" :key="task.index">
              <tr v-for="(project, projectIndex) in task.projects" :key="`${task.index}-${project.name}`">
                <template v-if="projectIndex === 0">
                  <td class="is-index" :rowspan="task.projects.length">{{ task.index }}</td>
                  <td v-if="taskIndex === 0" :rowspan="goalRows(goal)">{{ goal.name }}</td>
                  <td :rowspan="task.projects.length">{{ task.name }}</td>
                  <td :rowspan="task.projects.length">{{ task.annual }}</td>
                  <td :rowspan="task.projects.length">{{ task.cumulative }}</td>
                  <td :rowspan="task.projects.length">{{ task.level }}</td>
                  <td :rowspan="task.projects.length">{{ task.monthTarget }}</td>
                </template>
                <td class="project-name">{{ project.name }}</td>
                <td>{{ project.goal }}</td>
                <td>{{ project.deliverable }}</td>
                <td>{{ project.period }}</td>
                <td>{{ project.grade }}</td>
                <td class="is-progress">{{ project.progress }}</td>
                <td><span v-if="project.risk === 'normal'" class="risk-dot" aria-label="正常"></span></td>
                <td><span v-if="project.status" class="status-text">{{ project.status }}</span></td>
                <td>{{ project.outcome }}</td>
                <td>{{ project.note }}</td>
              </tr>
              </template>
            </template>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.center-board {
  min-height: 100%;
  padding: 16px;
  background: transparent;
  color: #303133;
  font-size: 14px;
}
.center-banner,
.metric-card,
.board-panel,
.audit-bar {
  border: 1px solid #e1e4eb;
  border-radius: 4px;
  background: #fff;
}
.center-banner {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
}
.center-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.back-link {
  display: inline-flex;
  width: 20px;
  height: 20px;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: #0081ff;
  cursor: pointer;
}
.back-link .ui-icon {
  width: 20px;
  height: 20px;
}
.center-banner h1 {
  margin: 0;
  color: #303133;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.4;
}
.center-banner p {
  margin: 8px 0 0;
  color: #909399;
  font-size: 12px;
  line-height: 1.5;
}
.content-tabs,
.center-tools,
.table-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.content-tab {
  color: #606266;
  font-size: 14px;
  line-height: 1.4;
}
.content-tab.is-active {
  color: #0081ff;
  font-weight: 700;
}
.tool-btn {
  height: 28px;
  padding: 0 12px;
  border: 1px solid #c0c4cc;
  border-radius: 4px;
  background: #fff;
  color: #303133;
  font-size: 13px;
  line-height: 26px;
  cursor: pointer;
}
.tool-btn:hover {
  border-color: #0081ff;
  color: #0081ff;
}
.tool-btn.is-primary {
  border-color: #0081ff;
  background: #0081ff;
  color: #fff;
}
.tool-btn.is-primary:hover {
  border-color: #0070de;
  background: #0070de;
  color: #fff;
}
.tool-btn.is-disabled,
.tool-btn.is-disabled:hover {
  border-color: #c0c4cc;
  background: #fff;
  color: #c0c4cc;
  cursor: not-allowed;
}
.metric-row {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
  margin-top: 12px;
}
.metric-card {
  min-height: 92px;
  padding: 14px 16px;
}
.metric-value {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.metric-value strong {
  color: #303133;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
}
.metric-value span {
  margin: 0;
  color: #909399;
  font-size: 12px;
  line-height: 1.5;
}
.metric-lines {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  margin-top: 8px;
}
.metric-lines p + p {
  margin-left: 10px;
  padding-left: 10px;
  border-left: 1px solid #d7dae0;
}
.metric-card p {
  margin: 0;
  color: #909399;
  font-size: 12px;
  line-height: 1.5;
  white-space: nowrap;
}
.metric-card p.is-success,
.status-text {
  color: #00c25b;
}
.metric-card p.is-warning {
  color: #ffaa00;
}
.audit-bar {
  display: flex;
  justify-content: space-between;
  margin-top: 12px;
  padding: 8px 16px;
  color: #606266;
  font-size: 12px;
}
.board-panel {
  margin-top: 12px;
  padding: 0 0 12px;
}
.content-tabs {
  gap: 24px;
  min-height: 40px;
  padding: 4px 8px;
  border-bottom: 1px solid #e1e4eb;
}
.content-tab {
  padding: 0;
  font-size: 14px;
  line-height: 1.15;
}
.table-actions {
  margin-left: auto;
}
.table-scroll {
  overflow: auto;
  max-height: calc(100vh - 360px);
  margin: 8px 8px 0;
  border-top: 1px solid #e1e4eb;
  border-left: 1px solid #e1e4eb;
  border-right: 1px solid #e1e4eb;
}
.board-table {
  width: max-content;
  min-width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}
.board-table th,
.board-table td {
  padding: 8px 10px;
  border-right: 1px solid #e1e4eb;
  border-bottom: 1px solid #e1e4eb;
  vertical-align: top;
  text-align: left;
  box-sizing: border-box;
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-line;
  overflow-wrap: break-word;
}
.board-table th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: #f5f7fa;
  color: #606266;
  font-weight: 700;
}
.board-table thead tr:nth-child(2) th {
  top: 37px;
}
.board-table td {
  background: #fff;
  color: #303133;
}
.board-table.is-sized {
  table-layout: fixed;
}
.board-table.is-sized th,
.board-table.is-sized td {
  max-width: none;
}
.board-table.is-resizing {
  user-select: none;
}
.leaf-head {
  position: sticky;
}
.col-resizer {
  position: absolute;
  top: 0;
  right: -4px;
  z-index: 4;
  width: 8px;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: col-resize;
  touch-action: none;
}
.col-resizer::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 3px;
  width: 2px;
  background: transparent;
}
.col-resizer:hover::after,
.col-resizer.is-active::after {
  background: #0081ff;
}
.board-table .group-task,
.board-table .group-project {
  text-align: left;
}
.group-label {
  position: sticky;
  left: 10px;
  z-index: 2;
  display: inline-block;
  background: #f5f7fa;
}
.project-name,
.is-progress {
  color: #0081ff;
  font-weight: 700;
}
.is-index-head,
.board-table td.is-index {
  width: 44px;
  min-width: 44px;
  padding-right: 0;
  padding-left: 0;
  text-align: center;
  vertical-align: middle;
}
.is-index {
  white-space: nowrap;
}
.risk-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #00c25b;
}
@media (max-width: 1100px) {
  .center-banner,
  .metric-row {
    display: block;
  }
  .metric-card + .metric-card {
    margin-top: 12px;
  }
  .center-tools {
    flex-wrap: wrap;
    margin-top: 12px;
  }
}
</style>

<route>
{
  "path": "/center-board",
  "name": "CenterBoard",
  "meta": {
    "requiresAuth": true,
    "title": "中心看板"
  }
}
</route>
