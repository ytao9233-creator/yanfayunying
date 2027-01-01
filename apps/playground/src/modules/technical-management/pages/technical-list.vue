<script setup lang="ts">
import BoeDialog from '../../../components/BoeDialog.vue'
import { computed, reactive, ref } from 'vue'
import BlankCardPage from '../../../components/BlankCardPage.vue'
import BoeListTable from '../../../components/BoeListTable.vue'
import { useRouter } from '@boe/plugin-router'
import BoeButton from '../../../components/BoeButton.vue'
import BoeInput from '../../../components/BoeInput.vue'
import BoeSelect from '../../../components/BoeSelect.vue'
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
  <BlankCardPage class="list-view" filter-label="技术检索">
    <template #actions>
      <div class="management-filter technical-filter" @keydown.enter.prevent="query">
        <div class="management-field">
          <label>项目名称</label
          ><BoeSelect
            v-model="draft.projectId"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...projects.map((item) => ({ value: item.id, label: item.name })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>核心技术名称</label
          ><BoeInput v-model="draft.name" placeholder="请输入技术名称" clearable />
        </div>
        <div class="management-field">
          <label>技术所属中心</label
          ><BoeSelect
            v-model="draft.center"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...centers.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>技术所属部门</label
          ><BoeSelect
            v-model="draft.department"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...departments.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>技术负责人</label
          ><BoeSelect
            v-model="draft.owner"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...owners.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>技术担当</label
          ><BoeSelect
            v-model="draft.duty"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...duties.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>开发状态</label
          ><BoeSelect
            v-model="draft.status"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...technicalStatuses.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>技术健康度</label
          ><BoeSelect
            v-model="draft.health"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...healthStatuses.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>立项中心</label
          ><BoeSelect
            v-model="draft.projectCenter"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...projectCenters.map((v) => ({ value: v, label: v })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>PM</label
          ><BoeSelect
            v-model="draft.pm"
            clearable
            :options="[{ value: '', label: '全部' }, ...pms.map((v) => ({ value: v, label: v }))]"
          />
        </div>
        <div class="management-toolbar__actions management-filter-actions">
          <BoeButton type="primary" @click="query">查询</BoeButton
          ><BoeButton @click="reset">重置</BoeButton>
        </div>
      </div>
    </template>
    <div class="management-toolbar">
      <div>
        <div class="management-card__title">技术列表</div>
        <div class="management-muted management-summary">
          共 {{ filteredTechnologies.length }} 项技术 ·
          {{ new Set(filteredTechnologies.map((row) => row.projectId)).size }} 个项目
        </div>
      </div>
      <div class="management-toolbar__actions">
        <BoeButton type="primary" @click="openCreate">新增技术</BoeButton>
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
  </BlankCardPage>
  <BoeDialog v-if="showCreate" title="新增技术" @close="showCreate = false"
    ><div class="management-dialog__body">
      <div class="management-form-field">
        <label>选择项目</label
        ><BoeSelect
          v-model="createForm.projectId"
          placeholder="请选择项目"
          :options="projects.map((project) => ({ value: project.id, label: project.name }))"
        />
      </div>
      <div class="management-form-field">
        <label>技术名称</label><BoeInput v-model="createForm.name" placeholder="请输入技术名称" />
      </div>
      <div class="management-form-field">
        <label>技术负责人</label><BoeInput v-model="createForm.owner" placeholder="请输入负责人" />
      </div>
      <div class="management-form-field">
        <label>技术担当</label><BoeInput v-model="createForm.duty" placeholder="请输入担当" />
      </div>
    </div>
    <div v-if="message" role="alert" style="padding-inline: 20px">{{ message }}</div>
    <template #footer>
      <BoeButton @click="showCreate = false">取消</BoeButton
      ><BoeButton type="primary" @click="submitCreate">保存</BoeButton>
    </template></BoeDialog
  >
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
</style>

<route>
{
  "path": "/technical-management/technical-list",
  "name": "TechnicalList",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "技术列表" }
}
</route>
