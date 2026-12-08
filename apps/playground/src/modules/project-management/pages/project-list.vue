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
  addProject,
  managementState,
  type Project,
  type ProjectStatus,
} from '../../technical-management/data/technical-management'
import '../../technical-management/styles/management.css'

const router = useRouter()
const importInput = ref<HTMLInputElement>()
const message = ref('')
const showCreate = ref(false)
const page = ref(1)
const pageSize = ref(10)

const filters = reactive({
  direction: '',
  organization: '',
  center: '',
  name: '',
  code: '',
  year: '',
  pm: '',
  pmo: '',
  status: '',
})

const createForm = reactive({
  name: '',
  code: '',
  organization: '',
  status: '企划' as ProjectStatus,
})

const directions = computed(() => [
  ...new Set(managementState.projects.map((item) => item.direction)),
])
const organizations = computed(() => [
  ...new Set(managementState.projects.map((item) => item.organization)),
])
const centers = computed(() => [...new Set(managementState.projects.map((item) => item.center))])
const years = computed(() => [...new Set(managementState.projects.map((item) => item.year))])
const pms = computed(() => [...new Set(managementState.projects.map((item) => item.pm))])
const pmos = computed(() => [...new Set(managementState.projects.map((item) => item.pmo))])
const statuses: ProjectStatus[] = ['在研', '企划', '结题', '取消']

const filteredProjects = computed(() => {
  const search = filters.name.trim().toLowerCase()
  const code = filters.code.trim().toLowerCase()
  return managementState.projects.filter((project) => {
    return (
      (!filters.direction || project.direction === filters.direction) &&
      (!filters.organization || project.organization === filters.organization) &&
      (!filters.center || project.center === filters.center) &&
      (!search || project.name.toLowerCase().includes(search)) &&
      (!code || project.code.toLowerCase().includes(code)) &&
      (!filters.year || project.year.includes(filters.year)) &&
      (!filters.pm || project.pm === filters.pm) &&
      (!filters.pmo || project.pmo === filters.pmo) &&
      (!filters.status || project.status === filters.status)
    )
  })
})

const pageCount = computed(() =>
  Math.max(1, Math.ceil(filteredProjects.value.length / pageSize.value))
)
const pagedProjects = computed(() =>
  filteredProjects.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value)
)

function projectStatusClass(status: ProjectStatus) {
  return status === '在研'
    ? 'management-status--active'
    : status === '企划'
      ? 'management-status--planning'
      : status === '结题'
        ? 'management-status--done'
        : 'management-status--cancel'
}

function query() {
  page.value = 1
  message.value = `已筛选 ${filteredProjects.value.length} 个项目`
}

function reset() {
  Object.assign(filters, {
    direction: '',
    organization: '',
    center: '',
    name: '',
    code: '',
    year: '',
    pm: '',
    pmo: '',
    status: '',
  })
  page.value = 1
  message.value = '已重置筛选条件'
}

function openDetail(project: Project) {
  router.push(`/project-management/project-detail/${project.id}`)
}

function submitCreate() {
  if (!createForm.name.trim()) {
    message.value = '请填写项目名称'
    return
  }
  const project = addProject({ ...createForm, name: createForm.name.trim() })
  showCreate.value = false
  Object.assign(createForm, { name: '', code: '', organization: '', status: '企划' })
  message.value = `已创建项目：${project.name}`
}

function exportList() {
  const headers = ['项目编号', '项目名称', 'AI+方向', '立项组织', '立项中心', '年度', '状态', 'PM']
  const rows = filteredProjects.value.map((item) => [
    item.code,
    item.name,
    item.direction,
    item.organization,
    item.center,
    item.year,
    item.status,
    item.pm,
  ])
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','))
    .join('\n')
  const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = '项目清单.csv'
  link.click()
  URL.revokeObjectURL(url)
  message.value = `已导出 ${rows.length} 个项目`
}

function importList(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    const lines = String(reader.result || '')
      .split(/\r?\n/)
      .filter(Boolean)
      .slice(1)
    let count = 0
    for (const line of lines) {
      const cells = line.split(',').map((cell) => cell.replace(/^"|"$/g, '').replaceAll('""', '"'))
      if (!cells[1]) continue
      addProject({
        code: cells[0],
        name: cells[1],
        organization: cells[3] || '',
        status: (statuses.includes(cells[6] as ProjectStatus) ? cells[6] : '企划') as ProjectStatus,
      })
      count += 1
    }
    message.value = count ? `已导入 ${count} 个项目` : '未识别到可导入的项目'
    if (importInput.value) importInput.value.value = ''
  }
  reader.readAsText(file)
}
</script>

<template>
  <div class="management-page">
    <section class="management-card">
      <div class="management-toolbar">
        <div>
          <div class="management-card__title">项目清单</div>
          <div class="management-muted management-summary">
            共 {{ filteredProjects.length }} 个项目
          </div>
        </div>
        <div class="management-toolbar__actions">
          <TinyButton class="management-button" @click="exportList">导出清单</TinyButton>
          <TinyButton class="management-button" @click="importInput?.click()">导入清单</TinyButton>
          <TinyButton
            class="management-button management-button--primary"
            @click="showCreate = true"
            >新建项目</TinyButton
          >
          <input ref="importInput" hidden type="file" accept=".csv,text/csv" @change="importList" />
        </div>
      </div>

      <div class="management-filter">
        <div class="management-field">
          <label>AI+方向</label
          ><TinySelect v-model="filters.direction" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in directions"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>立项组织</label
          ><TinySelect v-model="filters.organization" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in organizations"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>立项中心</label
          ><TinySelect v-model="filters.center" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in centers"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>项目名称</label
          ><TinyInput v-model="filters.name" placeholder="请输入项目名称" clearable />
        </div>
        <div class="management-field">
          <label>项目编号</label
          ><TinyInput v-model="filters.code" placeholder="请输入项目编号" clearable />
        </div>
        <div class="management-field">
          <label>项目年度</label
          ><TinySelect v-model="filters.year" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in years"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>PM</label
          ><TinySelect v-model="filters.pm" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in pms"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>PMO</label
          ><TinySelect v-model="filters.pmo" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in pmos"
              :key="item"
              :value="item"
              :label="item"
          /></TinySelect>
        </div>
        <div class="management-field">
          <label>状态</label
          ><TinySelect v-model="filters.status" clearable
            ><TinyOption value="" label="全部" /><TinyOption
              v-for="item in statuses"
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
        <table class="management-table">
          <thead>
            <tr>
              <th>序号</th>
              <th>项目编号</th>
              <th>项目名称</th>
              <th>AI+方向</th>
              <th>业务领域</th>
              <th>立项年份</th>
              <th>状态</th>
              <th>立项组织</th>
              <th>立项中心</th>
              <th>PM</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(project, index) in pagedProjects" :key="project.id">
              <td>{{ (page - 1) * pageSize + index + 1 }}</td>
              <td>{{ project.code }}</td>
              <td>
                <button
                  class="management-link management-link-button"
                  type="button"
                  @click="openDetail(project)"
                >
                  {{ project.name }}
                </button>
              </td>
              <td>{{ project.direction }}</td>
              <td>{{ project.businessDomain }}</td>
              <td>{{ project.year }}</td>
              <td>
                <span class="management-status" :class="projectStatusClass(project.status)">{{
                  project.status
                }}</span>
              </td>
              <td>{{ project.organization }}</td>
              <td>{{ project.center }}</td>
              <td>{{ project.pm }}</td>
              <td>
                <button
                  class="management-link management-link-button"
                  type="button"
                  @click="openDetail(project)"
                >
                  详情
                </button>
              </td>
            </tr>
            <tr v-if="!pagedProjects.length">
              <td colspan="11" class="management-empty">没有匹配的项目</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="management-pagination">
        <span>共 {{ filteredProjects.length }} 条</span>
        <select v-model.number="pageSize" class="management-page-size" @change="page = 1">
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
        aria-labelledby="create-project-title"
      >
        <header class="management-dialog__header">
          <strong id="create-project-title">新建项目</strong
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
            <label>项目名称</label><input v-model="createForm.name" placeholder="请输入项目名称" />
          </div>
          <div class="management-form-field">
            <label>项目编号</label><input v-model="createForm.code" placeholder="可选" />
          </div>
          <div class="management-form-field">
            <label>立项组织</label
            ><input v-model="createForm.organization" placeholder="请输入立项组织" />
          </div>
          <div class="management-form-field">
            <label>状态</label
            ><select v-model="createForm.status">
              <option v-for="item in statuses" :key="item" :value="item">{{ item }}</option>
            </select>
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
</style>

<route>
{
  "path": "/project-management/project-list",
  "name": "ProjectList",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "项目清单" }
}
</route>
