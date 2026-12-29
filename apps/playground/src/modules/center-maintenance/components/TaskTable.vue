<script setup lang="ts">
import {
  Button as TinyButton,
  Input as TinyInput,
  Option as TinyOption,
  Select as TinySelect,
  Tag as TinyTag,
} from '@opentiny/vue'
import SortHandle from './SortHandle.vue'
import ProjectStatus from './ProjectStatus.vue'
import {
  newDescription,
  newId,
  newTask,
  reorder,
  type AnnualGoal,
  type CenterGoal,
  type CenterTask,
  type SortItem,
  type TaskDescription,
} from '../data/maintenance'

const goal = defineModel<CenterGoal>('goal', { required: true })
defineProps<{ editing: boolean }>()
const emit = defineEmits<{
  remove: [label: string, action: () => void]
  bind: [task: CenterTask]
}>()
const rows = computed(() =>
  goal.value.tasks.flatMap((task, taskIndex) => {
    const taskRows = task.subtasks.reduce((sum, sub) => sum + Math.max(1, sub.years.length), 0)
    return task.subtasks.flatMap((sub, subIndex) => {
      const years: (AnnualGoal | null)[] = sub.years.length ? sub.years : [null]
      return years.map((annual, annualIndex) => ({
        task,
        sub,
        annual,
        taskIndex,
        taskRows,
        subRows: years.length,
        firstTask: subIndex === 0 && annualIndex === 0,
        firstSub: annualIndex === 0,
      }))
    })
  })
)
function move<T extends { id: string }>(items: T[], index: number, offset: number) {
  const next = items[index + offset]
  if (next) reorder(items, items[index].id, next.id)
}
function drop<T extends { id: string }>(event: DragEvent, target: SortItem, items: T[]) {
  try {
    const source = JSON.parse(
      event.dataTransfer?.getData('application/x-center-sort') || ''
    ) as SortItem
    if (source.kind === target.kind && source.parent === target.parent)
      reorder(items, source.id, target.id)
  } catch {
    /* Unrelated drags do not modify the table. */
  }
}
function addYear(sub: TaskDescription) {
  sub.years.push({ id: newId(), detail: '', level: 'PM级' })
}
</script>

<template>
  <div class="cm-table-scroll">
    <table class="cm-task-table">
      <caption class="cm-sr-only">
        {{
          goal.name
        }}的任务和年度目标
      </caption>
      <colgroup>
        <col style="width: 8%" />
        <col style="width: 20%" />
        <col style="width: 33%" />
        <col style="width: 11%" />
        <col style="width: 20%" />
        <col style="width: 8%" />
      </colgroup>
      <thead>
        <tr>
          <th scope="col">序号</th>
          <th scope="col">任务名称</th>
          <th scope="col">年度目标详情</th>
          <th scope="col">年度目标级别</th>
          <th scope="col">关联项目</th>
          <th scope="col">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in rows"
          :key="`${row.task.id}:${row.sub.id}:${row.annual?.id || 'empty'}`"
          :class="{ 'cm-task-first': row.firstTask }"
        >
          <td
            v-if="row.firstTask"
            :rowspan="row.taskRows"
            @dragover.prevent
            @drop.prevent.stop="
              drop($event, { kind: 'task', parent: goal.id, id: row.task.id }, goal.tasks)
            "
          >
            <div class="cm-cell-line">
              <SortHandle
                v-if="editing"
                :item="{ kind: 'task', parent: goal.id, id: row.task.id }"
                :label="`任务${row.taskIndex + 1}`"
                @move="move(goal.tasks, row.taskIndex, $event)"
              />
              <span class="cm-muted">任务{{ row.taskIndex + 1 }}</span>
            </div>
          </td>
          <td
            v-if="row.firstSub"
            :rowspan="row.subRows"
            @dragover.prevent
            @drop.prevent.stop="
              drop(
                $event,
                { kind: 'subtask', parent: row.task.id, id: row.sub.id },
                row.task.subtasks
              )
            "
          >
            <div class="cm-cell-line">
              <SortHandle
                v-if="editing"
                :item="{ kind: 'subtask', parent: row.task.id, id: row.sub.id }"
                label="任务名称"
                @move="move(row.task.subtasks, row.task.subtasks.indexOf(row.sub), $event)"
              />
              <TinyInput
                v-if="editing"
                v-model="row.sub.name"
                type="textarea"
                :rows="2"
                resize="vertical"
                aria-label="任务名称"
              />
              <span v-else>{{ row.sub.name || '—' }}</span>
              <button
                v-if="editing && row.task.subtasks.length > 1"
                type="button"
                class="cm-mini-delete"
                aria-label="删除任务名称"
                @click="row.task.subtasks.splice(row.task.subtasks.indexOf(row.sub), 1)"
              >
                ×
              </button>
            </div>
            <TinyButton
              v-if="editing && row.sub === row.task.subtasks.at(-1)"
              class="cm-add"
              size="mini"
              @click="row.task.subtasks.push(newDescription())"
              >＋ 添加</TinyButton
            >
          </td>
          <td
            @dragover.prevent
            @drop.prevent.stop="
              row.annual &&
              drop($event, { kind: 'year', parent: row.sub.id, id: row.annual.id }, row.sub.years)
            "
          >
            <div v-if="row.annual" class="cm-cell-line">
              <SortHandle
                v-if="editing"
                :item="{ kind: 'year', parent: row.sub.id, id: row.annual.id }"
                label="年度目标"
                @move="move(row.sub.years, row.sub.years.indexOf(row.annual), $event)"
              />
              <TinyInput
                v-if="editing"
                v-model="row.annual.detail"
                type="textarea"
                :rows="2"
                resize="vertical"
                aria-label="年度目标详情"
              />
              <span v-else>{{ row.annual.detail || '—' }}</span>
              <button
                v-if="editing"
                type="button"
                class="cm-mini-delete"
                aria-label="删除年度目标"
                @click="row.sub.years.splice(row.sub.years.indexOf(row.annual), 1)"
              >
                ×
              </button>
            </div>
            <span v-else class="cm-muted">暂无年度目标详情</span>
            <TinyButton
              v-if="editing && (!row.annual || row.annual === row.sub.years.at(-1))"
              size="mini"
              class="cm-add"
              @click="addYear(row.sub)"
              >＋ 添加年度目标</TinyButton
            >
          </td>
          <td>
            <TinySelect
              v-if="editing && row.annual"
              v-model="row.annual.level"
              aria-label="年度目标级别"
            >
              <TinyOption
                v-for="level in ['CTO级', '中心级', 'PM级']"
                :key="level"
                :label="level"
                :value="level"
              />
            </TinySelect>
            <TinyTag
              v-else-if="row.annual"
              class="cm-tag"
              :class="{
                'cm-tag-brand': row.annual.level === 'CTO级',
                'cm-tag-center': row.annual.level === '中心级',
                'cm-tag-pm': row.annual.level === 'PM级',
              }"
              >{{ row.annual.level }}</TinyTag
            >
            <span v-else class="cm-muted">—</span>
          </td>
          <td v-if="row.firstTask" :rowspan="row.taskRows">
            <div class="cm-project-list">
              <div v-for="project in row.task.projects" :key="project.id" class="cm-project-chip">
                <strong>{{ project.name }}</strong>
                <div class="cm-project-tags">
                  <ProjectStatus :status="project.status" />
                  <TinyTag
                    class="cm-tag"
                    :class="{
                      'cm-tag-phase-planning': project.tag === '企划',
                      'cm-tag-phase-active': project.tag === '在研',
                      'cm-tag-phase-complete': ['结项', '结题'].includes(project.tag),
                    }"
                    >{{ project.tag }}</TinyTag
                  >
                </div>
                <span class="cm-muted">{{ project.code }}</span>
                <button
                  v-if="editing"
                  type="button"
                  class="cm-mini-delete"
                  :aria-label="`解绑${project.name}`"
                  @click="row.task.projects.splice(row.task.projects.indexOf(project), 1)"
                >
                  ×
                </button>
              </div>
              <span v-if="!row.task.projects.length" class="cm-muted">暂无关联项目</span>
            </div>
            <TinyButton v-if="editing" size="mini" class="cm-add" @click="emit('bind', row.task)"
              >＋ 绑定项目</TinyButton
            >
          </td>
          <td v-if="row.firstTask" :rowspan="row.taskRows">
            <TinyButton
              v-if="editing"
              size="mini"
              class="cm-danger"
              @click="emit('remove', '该任务', () => goal.tasks.splice(row.taskIndex, 1))"
              >删除</TinyButton
            >
          </td>
        </tr>
        <tr v-if="!rows.length">
          <td colspan="6" class="cm-empty">暂无任务</td>
        </tr>
      </tbody>
    </table>
  </div>
  <TinyButton
    v-if="editing"
    size="mini"
    class="cm-add cm-add-task"
    @click="goal.tasks.push(newTask())"
    >＋ 添加任务</TinyButton
  >
</template>
