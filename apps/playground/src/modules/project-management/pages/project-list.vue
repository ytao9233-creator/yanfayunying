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

const draft = reactive({ ...filters })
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
  Object.assign(filters, draft)
  page.value = 1
  message.value = ''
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
  Object.assign(draft, filters)
  message.value = ''
}

function openDetail(project: Project) {
  router.push(`/project-management/project-detail/${project.id}`)
}

function openCreate() {
  message.value = ''
  showCreate.value = true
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
  <BlankCardPage class="list-view" filter-label="项目检索">
    <template #actions>
      <div class="management-filter" @keydown.enter.prevent="query">
        <div class="management-field">
          <label>AI+方向</label
          ><BoeSelect
            v-model="draft.direction"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...directions.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>立项组织</label
          ><BoeSelect
            v-model="draft.organization"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...organizations.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>立项中心</label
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
          <label>项目名称</label
          ><BoeInput v-model="draft.name" placeholder="请输入项目名称" clearable />
        </div>
        <div class="management-field">
          <label>项目编号</label
          ><BoeInput v-model="draft.code" placeholder="请输入项目编号" clearable />
        </div>
        <div class="management-field">
          <label>项目年度</label
          ><BoeSelect
            v-model="draft.year"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...years.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>PM</label
          ><BoeSelect
            v-model="draft.pm"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...pms.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>PMO</label
          ><BoeSelect
            v-model="draft.pmo"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...pmos.map((item) => ({ value: item, label: item })),
            ]"
          />
        </div>
        <div class="management-field">
          <label>状态</label
          ><BoeSelect
            v-model="draft.status"
            clearable
            :options="[
              { value: '', label: '全部' },
              ...statuses.map((item) => ({ value: item, label: item })),
            ]"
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
        <div class="management-card__title">项目清单</div>
        <div class="management-muted management-summary">
          共 {{ filteredProjects.length }} 个项目
        </div>
      </div>
      <div class="management-toolbar__actions">
        <BoeButton @click="exportList">导出清单</BoeButton>
        <BoeButton @click="importInput?.click()">导入清单</BoeButton>
        <BoeButton type="primary" @click="openCreate">新建项目</BoeButton>
        <input ref="importInput" hidden type="file" accept=".csv,text/csv" @change="importList" />
      </div>
    </div>
    <div v-if="message" role="status" style="padding: 0 20px 12px">{{ message }}</div>
    <BoeListTable v-model:page="page" v-model:size="pageSize" :total="filteredProjects.length"
      ><thead>
        <tr>
          <th>序号</th>
          <th>项目编号</th>
          <th class="anchor">项目名称</th>
          <th>AI+方向</th>
          <th>AI+细分方向</th>
          <th>业务领域</th>
          <th>业务细分领域</th>
          <th>立项年份</th>
          <th>开始时间</th>
          <th>结束时间</th>
          <th>状态</th>
          <th>立项组织</th>
          <th>立项中心</th>

          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(project, index) in pagedProjects" :key="project.id">
          <td>{{ (page - 1) * pageSize + index + 1 }}</td>
          <td>{{ project.code }}</td>
          <td class="anchor">
            <button type="button" @click="openDetail(project)">
              {{ project.name }}
            </button>
          </td>
          <td>{{ project.direction }}</td>
          <td>{{ project.subDirection || '—' }}</td>
          <td>{{ project.businessDomain }}</td>
          <td>{{ project.businessSubDomain || '—' }}</td>
          <td>{{ project.year }}</td>
          <td>{{ project.start || '—' }}</td>
          <td>{{ project.end || '—' }}</td>
          <td>
            <span class="management-status" :class="projectStatusClass(project.status)">{{
              project.status
            }}</span>
          </td>
          <td>{{ project.organization }}</td>
          <td>{{ project.center }}</td>
          <td class="action">
            <button type="button" @click="openDetail(project)">详情</button>
          </td>
        </tr>
        <tr v-if="!pagedProjects.length">
          <td colspan="14" class="management-empty">没有匹配的项目</td>
        </tr>
      </tbody>
    </BoeListTable>
  </BlankCardPage>
  <BoeDialog v-if="showCreate" title="新建项目" @close="showCreate = false"
    ><div class="management-dialog__body">
      <div class="management-form-field">
        <label>项目名称</label><BoeInput v-model="createForm.name" placeholder="请输入项目名称" />
      </div>
      <div class="management-form-field">
        <label>项目编号</label><BoeInput v-model="createForm.code" placeholder="可选" />
      </div>
      <div class="management-form-field">
        <label>立项组织</label
        ><BoeInput v-model="createForm.organization" placeholder="请输入立项组织" />
      </div>
      <div class="management-form-field">
        <label>状态</label
        ><BoeSelect
          v-model="createForm.status"
          :options="statuses.map((item) => ({ value: item, label: item }))"
        />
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
  "path": "/project-management/project-list",
  "name": "ProjectList",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "项目清单" }
}
</route>
