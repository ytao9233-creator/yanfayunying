<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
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
})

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

const filteredTechnologies = computed(() => {
  const name = filters.name.trim().toLowerCase()
  return managementState.technologies.filter((technology) => {
    return (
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
})

const pageCount = computed(() =>
  Math.max(1, Math.ceil(filteredTechnologies.value.length / pageSize.value))
)
const pagedTechnologies = computed(() =>
  filteredTechnologies.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value)
)

function projectName(id: string) {
  return projects.value.find((project) => project.id === id)?.name || '未关联项目'
}

function statusClass(status: TechnicalStatus | HealthStatus) {
  if (status === '正常' || status === '交付') return 'management-status--normal'
  if (status === '预警' || status === '开发' || status === '试用')
    return 'management-status--warning'
  return 'management-status--danger'
}

function query() {
  page.value = 1
  message.value = `已筛选 ${filteredTechnologies.value.length} 项技术`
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
  })
  page.value = 1
  message.value = '已重置筛选条件'
}

function openDetail(technology: CoreTechnology) {
  router.push(`/technical-management/technical-detail/${technology.id}`)
}

function openProject(technology: CoreTechnology) {
  router.push(`/technical-management/project-view/${technology.projectId}`)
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
  <div class="management-page">
    <section class="management-card">
      <div class="management-toolbar">
        <div>
          <div class="management-card__title">技术列表</div>
          <div class="management-muted management-summary">
            共 {{ filteredTechnologies.length }} 项技术 · {{ projects.length }} 个项目
          </div>
        </div>
        <div class="management-toolbar__actions">
          <TinyButton
            class="management-button management-button--primary"
            @click="showCreate = true"
            >新增技术</TinyButton
          >
        </div>
      </div>

      <div class="management-filter technical-filter">
        <div class="management-field">
          <label>项目名称</label
          ><TinySelect v-model="filters.projectId" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in projects"
              :key="item.id"
              :value="item.id"
              :label="item.name"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>核心技术名称</label
          ><TinyInput v-model="filters.name" placeholder="请输入技术名称" clearable />
        </div>
        <div class="management-field">
          <label>技术所属中心</label
          ><TinySelect v-model="filters.center" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in centers"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>技术所属部门</label
          ><TinySelect v-model="filters.department" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in departments"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>技术负责人</label
          ><TinySelect v-model="filters.owner" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in owners"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>技术担当</label
          ><TinySelect v-model="filters.duty" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in duties"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>开发状态</label
          ><TinySelect v-model="filters.status" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in technicalStatuses"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>技术健康度</label
          ><TinySelect v-model="filters.health" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in healthStatuses"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-toolbar__actions management-filter-actions">
          <TinyButton class="management-button management-button--primary" @click="query"
            >查询</TinyButton
          ><TinyButton class="management-button" @click="reset">重置</TinyButton
          ><span class="management-muted">{{ message }}</span>
        </div>
      </div>

      <div class="management-table-wrap">
        <table class="management-table technical-table">
          <thead>
            <tr>
              <th>项目名称</th>
              <th>核心技术名称</th>
              <th>所属中心</th>
              <th>所属部门</th>
              <th>负责人</th>
              <th>担当</th>
              <th>开发状态</th>
              <th>健康度</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="technology in pagedTechnologies" :key="technology.id">
              <td>
                <button
                  class="management-link management-link-button"
                  type="button"
                  @click="openProject(technology)"
                >
                  {{ projectName(technology.projectId) }}
                </button>
              </td>
              <td>
                <button
                  class="management-link management-link-button"
                  type="button"
                  @click="openDetail(technology)"
                >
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
                <span class="management-status" :class="statusClass(technology.health)">{{
                  technology.health
                }}</span>
              </td>
              <td class="management-toolbar__actions">
                <button
                  class="management-link management-link-button"
                  type="button"
                  @click="openProject(technology)"
                >
                  项目视图</button
                ><button
                  class="management-link management-link-button"
                  type="button"
                  @click="openDetail(technology)"
                >
                  详情
                </button>
              </td>
            </tr>
            <tr v-if="!pagedTechnologies.length">
              <td colspan="9" class="management-empty">没有匹配的技术项</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="management-pagination">
        <span>共 {{ filteredTechnologies.length }} 条</span
        ><select v-model.number="pageSize" class="management-page-size" @change="page = 1">
          <option :value="10">10条/页</option>
          <option :value="20">20条/页</option>
          <option :value="50">50条/页</option>
        </select>
        <div class="management-pagination__buttons">
          <button :disabled="page === 1" type="button" @click="page -= 1">‹</button
          ><button
            v-for="item in pageCount"
            :key="item"
            :class="{ 'is-active': item === page }"
            type="button"
            @click="page = item"
          >
            {{ item }}</button
          ><button :disabled="page === pageCount" type="button" @click="page += 1">›</button>
        </div>
      </div>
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
            ><select v-model="createForm.projectId">
              <option value="">请选择项目</option>
              <option v-for="project in projects" :key="project.id" :value="project.id">
                {{ project.name }}
              </option>
            </select>
          </div>
          <div class="management-form-field">
            <label>技术名称</label><input v-model="createForm.name" placeholder="请输入技术名称" />
          </div>
          <div class="management-form-field">
            <label>技术负责人</label><input v-model="createForm.owner" placeholder="请输入负责人" />
          </div>
          <div class="management-form-field">
            <label>技术担当</label><input v-model="createForm.duty" placeholder="请输入担当" />
          </div>
        </div>
        <footer class="management-dialog__footer">
          <TinyButton class="management-button" @click="showCreate = false">取消</TinyButton
          ><TinyButton class="management-button management-button--primary" @click="submitCreate"
            >保存</TinyButton
          >
        </footer>
      </section>
    </div>
  </div>
</template>

<style scoped>
.management-summary {
  margin-top: 5px;
  font-size: 12px;
}
.management-filter-actions {
  align-self: center;
}
.management-link-button {
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
}
.management-page-size {
  height: 28px;
  border: 1px solid #d9e2ef;
  border-radius: 4px;
  background: #fff;
  color: #536273;
  font-size: 12px;
}
.management-close {
  border: 0;
  background: transparent;
  color: #8a98a9;
  cursor: pointer;
  font-size: 22px;
  line-height: 1;
}
.management-button {
  min-width: 76px;
}
.management-button--primary {
  color: #fff !important;
  background: #1476e8 !important;
  border-color: #1476e8 !important;
}
.technical-table {
  min-width: 1100px;
}
.technical-table td:last-child {
  white-space: nowrap;
}
</style>

<route>
{
  "path": "/technical-management/technical-list",
  "name": "TechnicalList",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "技术列表" }
}
</route>
