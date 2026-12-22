<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import BoeListTable from '../../../components/BoeListTable.vue'
import { useRouter } from '@boe/plugin-router'
import {
  Button as TinyButton,
  Input as TinyInput,
  Option as TinyOption,
  Select as TinySelect,
} from '@opentiny/vue'
import {
  addTechnology,
  managementState,
  type CoreTechnology,
  type HealthStatus,
  type TechnicalStatus,
} from '../data/technical-management'
import '../styles/management.css'

const router = useRouter()
const message = ref('')
const page = ref(1)
const pageSize = ref(10)
const showCreate = ref(false)

const filters = reactive({
  projectId: '',
  name: '',
  center: '',
  department: '',
  owner: '',
  duty: '',
  status: '',
  health: '',
  pm: '',
  projectCenter: '',
})

const draft = reactive({ ...filters })
const createForm = reactive({ projectId: '', name: '', owner: '', duty: '' })
const technicalStatuses: TechnicalStatus[] = ['开发', '试用', '交付']
const healthStatuses: HealthStatus[] = ['正常', '预警', '异常']

const projects = computed(() => managementState.projects)
const centers = computed(() => [
  ...new Set(managementState.technologies.map((item) => item.center)),
])
const departments = computed(() => [
  ...new Set(managementState.technologies.map((item) => item.department)),
])
const owners = computed(() => [...new Set(managementState.technologies.map((item) => item.owner))])
const duties = computed(() => [...new Set(managementState.technologies.map((item) => item.duty))])

const projectMap = computed(() => new Map(projects.value.map((p) => [p.id, p])))
const projectCenters = computed(() => [
  ...new Set(projects.value.map((p) => p.center).filter(Boolean)),
])
const pms = computed(() => [...new Set(projects.value.map((p) => p.pm).filter(Boolean))])
const filteredTechnologies = computed(() => {
  const name = filters.name.trim().toLowerCase()
  return managementState.technologies
    .filter((technology) => {
      const parent = projectMap.value.get(technology.projectId)
      return (
        (!filters.pm || parent?.pm === filters.pm) &&
        (!filters.projectCenter || parent?.center === filters.projectCenter) &&
        (!filters.projectId || technology.projectId === filters.projectId) &&
        (!name || technology.name.toLowerCase().includes(name)) &&
        (!filters.center || technology.center === filters.center) &&
        (!filters.department || technology.department === filters.department) &&
        (!filters.owner || technology.owner === filters.owner) &&
        (!filters.duty || technology.duty === filters.duty) &&
        (!filters.status || technology.status === filters.status) &&
        (!filters.health || technology.health === filters.health)
      )
    })
    .sort((a, b) => a.projectId.localeCompare(b.projectId, undefined, { numeric: true }) * -1)
})

const pagedTechnologies = computed(() =>
  filteredTechnologies.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value)
)

const groups = computed(() => {
  const map = new Map<string, CoreTechnology[]>()
  for (const row of pagedTechnologies.value) {
    if (!map.has(row.projectId)) map.set(row.projectId, [])
    map.get(row.projectId)!.push(row)
  }
  return [...map].map(([id, rows]) => ({ id, rows, project: projectMap.value.get(id) }))
})
function statusClass(status: TechnicalStatus | HealthStatus) {
  if (status === '正常' || status === '交付') return 'management-status--normal'
  if (status === '预警' || status === '开发' || status === '试用')
    return 'management-status--warning'
  return 'management-status--danger'
}

function query() {
  Object.assign(filters, draft)
  page.value = 1
  message.value = ''
}

function reset() {
  Object.assign(filters, {
    projectId: '',
    name: '',
    center: '',
    department: '',
    owner: '',
    duty: '',
    status: '',
    health: '',
    pm: '',
    projectCenter: '',
  })
  page.value = 1
  Object.assign(draft, filters)
  message.value = ''
}

function openDetail(technology: CoreTechnology) {
  router.push(`/technical-management/technical-detail/${technology.id}`)
}

function openProject(technology: CoreTechnology) {
  router.push(`/technical-management/project-view/${technology.projectId}`)
}

function openCreate() {
  message.value = ''
  showCreate.value = true
}

function submitCreate() {
  if (!createForm.projectId || !createForm.name.trim()) {
    message.value = '请选择项目并填写技术名称'
    return
  }
  const technology = addTechnology({ ...createForm, name: createForm.name.trim() })
  showCreate.value = false
  Object.assign(createForm, { projectId: '', name: '', owner: '', duty: '' })
  message.value = `已新增技术：${technology.name}`
}
</script>

<template>
  <div class="management-page list-view">
    <section class="management-card">
      <div class="management-toolbar">
        <div>
          <div class="management-card__title">技术列表</div>
          <div class="management-muted management-summary">
            共 {{ filteredTechnologies.length }} 项技术 ·
            {{ new Set(filteredTechnologies.map((row) => row.projectId)).size }} 个项目
          </div>
        </div>
        <div class="management-toolbar__actions">
          <TinyButton type="primary" @click="openCreate">新增技术</TinyButton>
        </div>
      </div>

      <div @keydown.enter.prevent="query" class="management-filter technical-filter">
        <div class="management-field">
          <label>项目名称</label
          ><TinySelect v-model="draft.projectId" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in projects"
              :key="item.id"
              :value="item.id"
              :label="item.name"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>核心技术名称</label
          ><TinyInput v-model="draft.name" placeholder="请输入技术名称" clearable />
        </div>
        <div class="management-field">
          <label>技术所属中心</label
          ><TinySelect v-model="draft.center" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in centers"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>技术所属部门</label
          ><TinySelect v-model="draft.department" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in departments"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>技术负责人</label
          ><TinySelect v-model="draft.owner" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in owners"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>技术担当</label
          ><TinySelect v-model="draft.duty" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in duties"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>开发状态</label
          ><TinySelect v-model="draft.status" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in technicalStatuses"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>技术健康度</label
          ><TinySelect v-model="draft.health" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in healthStatuses"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>立项中心</label
          ><TinySelect v-model="draft.projectCenter" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="v in projectCenters"
              :key="v"
              :value="v"
              :label="v"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>PM</label
          ><TinySelect v-model="draft.pm" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="v in pms"
              :key="v"
              :value="v"
              :label="v"
          /></TinySelect>
        </div>
        <div class="management-toolbar__actions management-filter-actions">
          <TinyButton type="primary" @click="query">查询</TinyButton
          ><TinyButton class="management-button" @click="reset">重置</TinyButton>
        </div>
      </div>

      <div v-if="message" role="status" style="padding: 0 20px 12px">{{ message }}</div>
      <BoeListTable v-model:page="page" v-model:size="pageSize" :total="filteredTechnologies.length"
        ><thead>
          <tr>
            <th class="anchor">项目名称</th>
            <th>核心技术名称</th>
            <th>技术所属中心</th>
            <th>技术所属部门</th>
            <th>技术负责人</th>
            <th>技术担当</th>
            <th>技术开发状态</th>
            <th>技术健康度</th>
            <th>AI+方向</th>
            <th>立项中心</th>
            <th>PM</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="group in groups" :key="group.id"
            ><tr v-for="(technology, index) in group.rows" :key="technology.id">
              <td v-if="index === 0" class="anchor" :rowspan="group.rows.length">
                <button @click="openProject(technology)">
                  {{ group.project?.name || '未关联项目' }}
                </button>
                <div style="color: #777f8b; font-size: 12px">{{ group.project?.code }}</div>
                <button @click="router.push('/technical-management/board/' + group.id)">
                  看板预览
                </button>
              </td>
              <td>
                <button type="button" @click="openDetail(technology)">
                  {{ technology.name }}
                </button>
              </td>
              <td>{{ technology.center }}</td>
              <td>{{ technology.department }}</td>
              <td>{{ technology.owner }}</td>
              <td>{{ technology.duty }}</td>
              <td>
                <span class="management-status" :class="statusClass(technology.status)">{{
                  technology.status
                }}</span>
              </td>
              <td>
                <span class="health" :class="statusClass(technology.health)">{{
                  technology.health
                }}</span>
              </td>
              <td>{{ group.project?.direction }}</td>
              <td>{{ group.project?.center }}</td>
              <td>{{ group.project?.pm }}</td>
              <td class="action"><button @click="openDetail(technology)">编辑详情</button></td>
            </tr></template
          >
          <tr v-if="!pagedTechnologies.length">
            <td colspan="12" class="management-empty">没有匹配的技术项</td>
          </tr>
        </tbody>
      </BoeListTable>
    </section>

    <div v-if="showCreate" class="management-dialog-mask" @click.self="showCreate = false">
      <section
        class="management-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-technology-title"
      >
        <header class="management-dialog__header">
          <strong id="create-technology-title">新增技术</strong
          ><button
            class="management-close"
            type="button"
            aria-label="关闭"
            @click="showCreate = false"
          >
            ×
          </button>
        </header>
        <div class="management-dialog__body">
          <div class="management-form-field">
            <label>选择项目</label
            ><TinySelect v-model="createForm.projectId" placeholder="请选择项目"
              ><TinyOption
                v-for="project in projects"
                :key="project.id"
                :value="project.id"
                :label="project.name"
            /></TinySelect>
          </div>
          <div class="management-form-field">
            <label>技术名称</label
            ><TinyInput v-model="createForm.name" placeholder="请输入技术名称" />
          </div>
          <div class="management-form-field">
            <label>技术负责人</label
            ><TinyInput v-model="createForm.owner" placeholder="请输入负责人" />
          </div>
          <div class="management-form-field">
            <label>技术担当</label><TinyInput v-model="createForm.duty" placeholder="请输入担当" />
          </div>
        </div>
        <div v-if="message" role="alert" style="padding-inline: 20px">{{ message }}</div>
        <footer class="management-dialog__footer">
          <TinyButton class="management-button" @click="showCreate = false">取消</TinyButton
          ><TinyButton type="primary" @click="submitCreate">保存</TinyButton>
        </footer>
      </section>
    </div>
  </div>
</template>

<style scoped>
.health {
  background: none;
  color: #303133;
}
.health:before {
  content: '';
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 6px;
  border-radius: 50%;
  background: var(--health, #ee4545);
}
.health.management-status--normal {
  --health: #12ac6d;
}
.health.management-status--warning {
  --health: #fa9c18;
}
.management-summary {
  margin-top: 5px;
  font-size: 12px;
}
.management-filter-actions {
  align-self: center;
}
.management-close {
  border: 0;
  background: transparent;
  color: #8a98a9;
  cursor: pointer;
  font-size: 22px;
  line-height: 1;
}
</style>

<route>
{
  "path": "/technical-management/technical-list",
  "name": "TechnicalList",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "技术列表" }
}
</route>
