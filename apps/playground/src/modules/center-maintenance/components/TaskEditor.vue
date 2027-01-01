<script setup lang="ts">
import {
  Button as TinyButton,
  Input as TinyInput,
  Select as TinySelect,
  Option as TinyOption,
  Tag as TinyTag,
} from '@opentiny/vue'
import { computed, ref } from 'vue'
import BoeDeleteIcon from './BoeDeleteIcon.vue'
import BoeChevronIcon from './BoeChevronIcon.vue'
import ProjectStatus from './ProjectStatus.vue'
import SortHandle from './SortHandle.vue'
import {
  newDescription,
  newId,
  newTask,
  reorder,
  type CenterGoal,
  type CenterTask,
  type SortItem,
  type TaskDescription,
} from '../data/maintenance'

const goal = defineModel<CenterGoal>('goal', { required: true })
const emit = defineEmits<{
  remove: [label: string, action: () => void]
  bind: [task: CenterTask]
}>()
const folded = ref(new Set<string>())
const annualCount = (task: CenterTask) =>
  task.subtasks.reduce((count, sub) => count + sub.years.length, 0)
const totalAnnual = computed(() =>
  goal.value.tasks.reduce((count, task) => count + annualCount(task), 0)
)
function toggle(id: string) {
  const next = new Set(folded.value)
  next.has(id) ? next.delete(id) : next.add(id)
  folded.value = next
}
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
    /* Ignore unrelated drags. */
  }
}
function addYear(sub: TaskDescription) {
  sub.years.push({ id: newId(), detail: '', level: 'PM级' })
}
</script>

<template>
  <div class="cm-editor">
    <div class="cm-editor-heading">
      <h3>任务与年度目标</h3>
      <span class="cm-muted">{{ goal.tasks.length }} 个任务 · {{ totalAnnual }} 个年度目标</span>
      <TinyButton class="cm-edit-add-task" @click="goal.tasks.push(newTask())"
        >＋ 添加任务</TinyButton
      >
    </div>
    <div class="cm-edit-task-group" aria-label="任务列表">
      <article
        v-for="(task, taskIndex) in goal.tasks"
        :key="task.id"
        class="cm-edit-task"
        @dragover.prevent
        @drop.prevent.stop="
          drop($event, { kind: 'task', parent: goal.id, id: task.id }, goal.tasks)
        "
      >
        <header class="cm-edit-task-head">
          <SortHandle
            :item="{ kind: 'task', parent: goal.id, id: task.id }"
            :label="`任务${taskIndex + 1}`"
            @move="move(goal.tasks, taskIndex, $event)"
          />
          <button
            type="button"
            class="cm-fold"
            :aria-label="`${folded.has(task.id) ? '展开' : '收起'}任务${taskIndex + 1}`"
            :aria-expanded="!folded.has(task.id)"
            @click="toggle(task.id)"
          >
            <BoeChevronIcon :direction="folded.has(task.id) ? 'right' : 'down'" />
          </button>
          <h4>任务{{ taskIndex + 1 }}</h4>
          <span class="cm-muted"
            >{{ task.subtasks.length }} 项任务名称 · {{ annualCount(task) }} 个年度目标</span
          >
          <TinyButton
            class="cm-danger"
            size="mini"
            aria-label="删除任务"
            @click="emit('remove', '该任务', () => goal.tasks.splice(taskIndex, 1))"
            ><BoeDeleteIcon
          /></TinyButton>
        </header>
        <div v-if="!folded.has(task.id)" class="cm-edit-task-scroll">
          <div class="cm-edit-task-grid">
            <div class="cm-edit-columns">
              <span>任务名称</span><span>年度目标详情</span><span>年度目标级别</span>
              <div>关联项目</div>
            </div>
            <div class="cm-edit-task-content">
              <div class="cm-edit-subtasks">
                <div
                  v-for="(sub, subIndex) in task.subtasks"
                  :key="sub.id"
                  class="cm-edit-subtask"
                  @dragover.prevent
                  @drop.prevent.stop="
                    drop($event, { kind: 'subtask', parent: task.id, id: sub.id }, task.subtasks)
                  "
                >
                  <div class="cm-edit-name">
                    <SortHandle
                      :item="{ kind: 'subtask', parent: task.id, id: sub.id }"
                      label="任务名称"
                      @move="move(task.subtasks, subIndex, $event)"
                    />
                    <TinyInput v-model="sub.name" aria-label="任务名称" />
                    <button
                      v-if="task.subtasks.length > 1"
                      class="cm-mini-delete"
                      type="button"
                      aria-label="删除任务名称"
                      @click="emit('remove', '该任务名称', () => task.subtasks.splice(subIndex, 1))"
                    >
                      ×
                    </button>
                  </div>
                  <div class="cm-edit-years">
                    <div
                      v-for="(annual, annualIndex) in sub.years"
                      :key="annual.id"
                      class="cm-edit-annual"
                      @dragover.prevent
                      @drop.prevent.stop="
                        drop($event, { kind: 'year', parent: sub.id, id: annual.id }, sub.years)
                      "
                    >
                      <div class="cm-edit-detail">
                        <SortHandle
                          :item="{ kind: 'year', parent: sub.id, id: annual.id }"
                          label="年度目标"
                          @move="move(sub.years, annualIndex, $event)"
                        />
                        <TinyInput
                          v-model="annual.detail"
                          type="textarea"
                          :rows="1"
                          resize="vertical"
                          placeholder="请输入年度目标详情"
                          aria-label="年度目标详情"
                        />
                        <button
                          class="cm-mini-delete"
                          type="button"
                          aria-label="删除年度目标"
                          @click="sub.years.splice(annualIndex, 1)"
                        >
                          ×
                        </button>
                      </div>
                      <TinySelect
                        v-model="annual.level"
                        class="cm-edit-level"
                        aria-label="年度目标级别"
                      >
                        <TinyOption
                          v-for="level in ['CTO级', '中心级', 'PM级']"
                          :key="level"
                          :label="level"
                          :value="level"
                        />
                      </TinySelect>
                    </div>
                    <TinyButton class="cm-edit-add-year" size="mini" @click="addYear(sub)"
                      >＋ 添加年度目标</TinyButton
                    >
                  </div>
                </div>
                <TinyButton
                  class="cm-edit-add-name"
                  size="mini"
                  @click="task.subtasks.push(newDescription())"
                  >＋ 添加任务名称</TinyButton
                >
              </div>
              <aside class="cm-edit-projects" aria-label="关联项目">
                <div v-for="project in task.projects" :key="project.id" class="cm-project-chip">
                  <strong>{{ project.name }}</strong>
                  <span class="cm-muted">{{ project.code }}</span>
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
                  <button
                    class="cm-mini-delete"
                    type="button"
                    :aria-label="`解绑${project.name}`"
                    @click="task.projects.splice(task.projects.indexOf(project), 1)"
                  >
                    ×
                  </button>
                </div>
                <TinyButton
                  v-if="task.projects.length"
                  class="cm-edit-bind-project"
                  @click="emit('bind', task)"
                  >＋ 绑定项目</TinyButton
                >
                <div v-if="!task.projects.length" class="cm-edit-no-project">
                  <span class="cm-muted">暂无关联项目</span>
                  <TinyButton class="cm-edit-bind-project" @click="emit('bind', task)"
                    >＋ 绑定项目</TinyButton
                  >
                </div>
              </aside>
            </div>
          </div>
        </div>
      </article>
      <p v-if="!goal.tasks.length" class="cm-empty">暂无任务，点击“添加任务”开始维护</p>
    </div>
  </div>
</template>
