<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from '@boe/plugin-router'
import {
  Button as TinyButton,
  Input as TinyInput,
  Select as TinySelect,
  Option as TinyOption,
} from '@opentiny/vue'
import BoeCard from '../../../components/BoeCard.vue'
import BoeListTable from '../../../components/BoeListTable.vue'
import ProjectBoardDialog from '../components/ProjectBoardDialog.vue'
import {
  projectById,
  projectTechnologies,
  type Project,
} from '../../technical-management/data/technical-management'
import '../../technical-management/styles/management.css'

const route = useRoute(),
  router = useRouter()
const project = computed(() => projectById(String(route.params.id)))
const technologies = computed(() => (project.value ? projectTechnologies(project.value.id) : []))
const editing = ref(false),
  dialog = ref<HTMLDialogElement>(),
  boardOpen = ref(false),
  error = ref('')
const fields = ['落地性', '项目周期', '资源投入', '项目负责人', '立项组织', '当前阶段']
const headerFields = ['项目名称', 'AI+方向', '立项中心', 'PMO', '状态']
const options: Record<string, string[]> = {
  状态: ['企划', '在研', '结题', '取消'],
  当前阶段: ['PDCP', '需求定义', 'TR3', 'ES', 'TR5', 'End-DCP'],
  健康度: ['正常', '关注', '延期', '风险'],
  是否有AI: ['是', '否'],
  升降: ['提升', '降低'],
  是否默认显示: ['是', '否'],
  是否达成: ['是', '否'],
  里程碑状态: ['未开始', '进行中', '已完成'],
}
const groups = [
  { title: '基本信息', tables: [] },
  { title: '业务流程', tables: ['AI应用', '附件'] },
  { title: '项目进度', tables: ['里程碑', '项目进展', '月度进展', '周度进展', '任务', '成果附图'] },
  { title: '核心模块', tables: ['模块'] },
  { title: '关键指标', tables: ['项目关键指标'] },
]
const columns: Record<string, string[]> = {
  AI应用: [
    '流程概要',
    '流程节点',
    '步骤描述',
    '是否有AI',
    '业务痛点',
    'AI应用名称',
    '可影响指标',
    '升降',
    '影响幅度',
  ],
  附件: ['类别', '名称', '描述', '是否默认显示'],
  里程碑: ['里程碑', '里程碑状态', '责任人', '计划完成时间', '实际完成时间'],
  月度进展: ['月份', '月度进展'],
  周度进展: ['周次', '本周进展', '下周计划'],
  任务: ['任务', '任务计划完成时间', '任务实际完成时间', '责任人', '当前进展', '下一步计划'],
  成果附图: ['类别', '名称', '描述'],
  模块: [
    '模块名称',
    '开发内容',
    '模块计划完成时间',
    '模块实际完成时间',
    '主责人',
    '累计进度',
    '当前进展',
    '当前进展完成时间',
    '下一步计划',
    '下一步计划完成时间',
  ],
  项目关键指标: [
    '指标类型',
    '指标性质',
    '所属模块',
    '指标名称',
    '指标定义',
    '计算公式',
    '落地组织',
    '落地工艺段/产品',
    '指标站点/场景',
    '指标单位',
    '评价标准',
    '竞社名称',
    '竞社值',
    '目标值',
    '实际值',
    '是否达成',
    '数据来源',
    '计划完成时间',
    '实际完成时间',
  ],
}
type Row = Record<string, string>
function initial(p: Project) {
  const rows: Record<string, Row[]> = Object.fromEntries(Object.keys(columns).map((k) => [k, []]))
  rows.模块 = p.modules.map((模块名称) => ({ 模块名称 }))
  rows.项目关键指标 = p.indicators.map((i) => ({
    指标名称: i.name,
    指标单位: i.unit,
    目标值: i.target,
    实际值: i.current,
  }))
  const info: Row = {
    项目名称: p.name,
    状态: p.status,
    'AI+方向': p.direction,
    立项中心: p.center,
    PMO: p.pmo,
    项目负责人: p.pm,
    立项组织: p.organization,
    项目周期: p.start + ' 至 ' + p.end,
    项目目标: p.goal,
    项目累计进度: String(p.progress),
  }
  return { info, rows }
}
type Detail = ReturnType<typeof initial>
const detail = ref<Detail>(),
  draft = ref<Detail>()
const data = computed(() => (editing.value ? draft.value : detail.value))
const storageKey = (p: Project) => 'rd.project.detail.v1.' + p.id
function sync(p: Project, d: Detail) {
  const f = d.info
  Object.assign(p, {
    name: f.项目名称,
    status: f.状态,
    direction: f['AI+方向'],
    center: f.立项中心,
    pm: f.项目负责人,
    pmo: f.PMO,
    organization: f.立项组织,
    goal: f.项目目标,
    progress: Number(f.项目累计进度),
    modules: d.rows.模块.map((r) => r.模块名称),
    indicators: d.rows.项目关键指标.map((r) => ({
      name: r.指标名称,
      unit: r.指标单位 || '',
      target: r.目标值 || '',
      current: r.实际值 || '',
    })),
  })
}
watch(
  project,
  (p) => {
    editing.value = false
    error.value = ''
    dialog.value?.close()
    boardOpen.value = false
    if (!p) return
    detail.value = initial(p)
    try {
      const saved = localStorage.getItem(storageKey(p))
      if (saved) {
        const record = JSON.parse(saved)
        sync(p, record)
        detail.value = record
      }
    } catch {
      error.value = '无法读取本地项目详情'
    }
  },
  { immediate: true }
)
function cancel() {
  editing.value = false
  error.value = ''
}
function edit() {
  draft.value = JSON.parse(JSON.stringify(detail.value))
  editing.value = true
}
function save() {
  const d = draft.value,
    p = project.value
  if (!d || !p) return
  if (
    !d.info.项目名称.trim() ||
    d.rows.模块.some((r) => !r.模块名称?.trim()) ||
    d.rows.项目关键指标.some((r) => !r.指标名称?.trim())
  ) {
    error.value = '请补全项目、模块和指标名称'
    return
  }
  if (!/^([0-9]{1,2}|100)$/.test(d.info.项目累计进度)) {
    error.value = '项目累计进度应为 0 至 100 的整数'
    return
  }
  try {
    localStorage.setItem(storageKey(p), JSON.stringify(d))
  } catch {
    error.value = '本地存储空间不足，保存失败'
    return
  }
  sync(p, d)
  detail.value = d
  editing.value = false
  error.value = ''
}
async function upload(event: Event, key: string) {
  const input = event.target as HTMLInputElement,
    file = input.files?.[0],
    target = draft.value
  if (!file || !target) return
  input.value = ''
  if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    error.value = '请选择 10 MB 以内的 PNG 或 JPG 图片'
    return
  }
  const reader = new FileReader()
  reader.onload = () =>
    target.rows[key].push({
      类别: key === '附件' ? '流程图' : key,
      名称: file.name,
      图片: String(reader.result),
    })
  reader.readAsDataURL(file)
}
</script>
<template>
  <div v-if="project && data" :key="project.id" class="page-container detail">
    <BoeCard class="detail-header"
      ><div class="management-toolbar">
        <div>
          <div class="detail-heading">
            <button
              class="detail-back"
              type="button"
              aria-label="返回项目清单"
              @click="router.push('/project-management/project-list')"
            >
              ‹
            </button>
            <h2>
              {{ project.name }} <span>{{ project.status }}</span>
            </h2>
          </div>
          <div class="meta">
            <span>项目编号：{{ project.code }}</span
            ><span>AI+方向：{{ project.direction }}</span
            ><span>立项组织：{{ project.organization }}</span
            ><span>立项中心：{{ project.center }}</span>
          </div>
        </div>
        <div class="management-toolbar__actions">
          <template v-if="!editing"
            ><TinyButton class="management-button" @click="boardOpen = true"
              >看板预览</TinyButton
            ><TinyButton type="primary" @click="edit">编辑</TinyButton></template
          >
          <template v-else
            ><TinyButton @click="cancel">取消</TinyButton
            ><TinyButton type="primary" @click="save">保存</TinyButton></template
          >
        </div>
      </div></BoeCard
    >
    <div v-if="error" role="alert">{{ error }}</div>
    <div class="sections">
      <BoeCard
        v-for="(group, index) in groups"
        :key="group.title"
        :title="index + 1 + '. ' + group.title"
      >
        <template #actions>
          <TinyButton v-if="index === 4" @click="dialog?.showModal()"
            >核心技术（{{ technologies.length }}）</TinyButton
          >
        </template>
        <div v-if="index === 0" class="grid">
          <label
            v-for="k in [...(editing ? headerFields : []), ...fields, '项目目标']"
            :key="k"
            :class="{ wide: k === '项目目标' }"
            >{{ k }}
            <strong v-if="!editing">{{ data.info[k] || '—' }}</strong>
            <TinySelect v-else-if="options[k]" v-model="data.info[k]"
              ><TinyOption v-for="o in options[k]" :key="o" :label="o" :value="o"
            /></TinySelect>
            <TinyInput v-else v-model="data.info[k]" :maxlength="k === '项目目标' ? 500 : 50" />
          </label>
        </div>
        <template v-for="key in group.tables" :key="key">
          <div class="sub">
            <b>{{ key }}</b>
            <div v-if="editing && columns[key]">
              <label v-if="['附件', '成果附图'].includes(key)" class="management-link"
                >上传{{ key === '附件' ? '流程图' : key
                }}<input
                  hidden
                  type="file"
                  accept="image/png,image/jpeg"
                  @change="upload($event, key)"
              /></label>
              <TinyButton size="small" @click="data.rows[key].push({})"
                >新增{{
                  key === 'AI应用' ? '环节' : key === '项目关键指标' ? '指标' : key
                }}</TinyButton
              >
            </div>
          </div>
          <template v-if="key === 'AI应用'">
            <div class="line">
              流程概要 <TinyInput v-if="editing" v-model="data.info.流程概要" maxlength="50" /><span
                v-else
                >{{ data.info.流程概要 || '—' }}</span
              >
            </div>
            <div class="line">
              流程节点
              <span v-for="(row, i) in data.rows[key]" :key="i"
                >{{ i + 1 }}. {{ row.流程节点 || '—' }}</span
              ><span v-if="!data.rows[key].length">—</span>
            </div>
          </template>
          <div v-if="key === '项目进展'" class="grid">
            <label v-for="k in ['项目累计进度', '依据说明', '当前阶段', '健康度']" :key="k"
              >{{ k }}
              <strong v-if="!editing"
                >{{ data.info[k] || '—' }}{{ k === '项目累计进度' ? '%' : '' }}</strong
              >
              <TinySelect v-else-if="options[k]" v-model="data.info[k]"
                ><TinyOption v-for="o in options[k]" :key="o" :label="o" :value="o"
              /></TinySelect>
              <TinyInput v-else v-model="data.info[k]"
            /></label>
          </div>
          <BoeListTable v-else :class="{ readonly: !editing }">
            <thead>
              <tr>
                <th>{{ key === 'AI应用' ? '环节' : '序号' }}</th>
                <th v-for="col in columns[key]" :key="col">
                  {{ col === '里程碑状态' ? '状态' : col }}
                </th>
                <th v-if="editing">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, i) in data.rows[key]" :key="i">
                <td>{{ i + 1 }}</td>
                <td v-for="col in columns[key]" :key="col">
                  <TinySelect v-if="editing && options[col]" v-model="row[col]"
                    ><TinyOption v-for="o in options[col]" :key="o" :label="o" :value="o"
                  /></TinySelect>
                  <TinyInput v-else-if="editing" v-model="row[col]" />
                  <a v-else-if="col === '名称' && row.图片" :href="row.图片" :download="row.名称"
                    ><img :src="row.图片" :alt="row.名称" />{{ row.名称 }}</a
                  >
                  <template v-else>{{ row[col] || '—' }}</template>
                </td>
                <td v-if="editing" class="action">
                  <button @click="data.rows[key].splice(i, 1)">删除</button>
                </td>
              </tr>
              <tr v-if="!data.rows[key].length">
                <td class="empty" :colspan="columns[key].length + (editing ? 2 : 1)">暂无数据</td>
              </tr>
            </tbody>
          </BoeListTable>
        </template>
      </BoeCard>
    </div>
    <dialog ref="dialog">
      <div class="sub">
        <b>核心技术（{{ technologies.length }}）</b>
        <div>
          <TinyButton @click="router.push('/technical-management/project-view/' + project.id)"
            >去维护</TinyButton
          ><TinyButton @click="dialog?.close()">关闭</TinyButton>
        </div>
      </div>
      <BoeListTable class="readonly"
        ><thead>
          <tr>
            <th
              v-for="k in [
                '技术名称',
                '负责人',
                '状态',
                '健康度',
                '指标名称',
                '目标值',
                '实际值',
                '单位',
              ]"
              :key="k"
            >
              {{ k }}
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-for="t in technologies" :key="t.id"
            ><tr v-for="(ind, i) in t.indicators.length ? t.indicators : [null]" :key="i">
              <template v-if="!i"
                ><td :rowspan="t.indicators.length || 1">
                  <button @click="router.push('/technical-management/technical-detail/' + t.id)">
                    {{ t.name }}
                  </button>
                </td>
                <td
                  v-for="k in ['owner', 'status', 'health'] as const"
                  :key="k"
                  :rowspan="t.indicators.length || 1"
                >
                  {{ t[k] }}
                </td></template
              >
              <td>{{ ind?.name || '—' }}</td>
              <td>{{ ind?.target || '—' }}</td>
              <td>{{ ind?.current || '—' }}</td>
              <td>{{ ind?.unit || '—' }}</td>
            </tr></template
          >
          <tr v-if="!technologies.length">
            <td colspan="8">暂无核心技术</td>
          </tr>
        </tbody></BoeListTable
      >
    </dialog>
    <ProjectBoardDialog
      v-if="boardOpen && detail"
      :project="project"
      :technologies="technologies"
      :attachments="[...detail.rows.附件, ...detail.rows.成果附图]"
      @close="boardOpen = false"
      @open-technology="router.push('/technical-management/technical-detail/' + $event)"
      @open-weekly="router.push('/technical-management/weekly/' + project.id)"
    />
  </div>
  <div v-else>
    未找到项目
    <button class="management-link" @click="router.push('/project-management/project-list')">
      返回项目清单
    </button>
  </div>
</template>
<style scoped>
.detail {
  gap: 16px;
}
.detail > .boe-card {
  flex: none;
}
.detail-header :deep(.boe-card-body) {
  padding: 12px;
}
.sections {
  flex: 1;
  min-height: 0;
  overflow: auto;
}
.sections .boe-card + .boe-card {
  margin-top: 16px;
}
.management-toolbar {
  padding: 0;
}
.detail-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.detail-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #23364e;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
}
.detail-back:hover {
  color: #1268d5;
}
.detail-back:focus-visible {
  outline: 2px solid #1268d5;
  outline-offset: 2px;
}
h2 {
  font-size: 19px;
  margin: 0;
  font-weight: 600;
}
h2 span,
.line span {
  font-size: 13px;
  color: #1268d5;
  background: #edf5ff;
  padding: 3px 9px;
  border-radius: 4px;
  vertical-align: middle;
}
.meta,
.line,
.sub,
.sub div {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.meta,
.grid label,
.line {
  color: #607086;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
  gap: 18px;
}
.grid label {
  display: grid;
  gap: 5px;
}
strong {
  color: #23364e;
  font-weight: 500;
  overflow-wrap: anywhere;
}
.wide {
  grid-column: 1/-1;
}
.sub {
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 14px;
}
.sub:not(:first-child) {
  margin-top: 24px;
}
.line {
  margin-bottom: 14px;
}
.boe-list {
  border: 1px solid #e7edf5;
  border-radius: 5px;
  overflow: hidden;
}
.readonly :deep(.boe-table th:last-child) {
  right: auto;
  text-align: left;
  border: 0;
}
.detail :deep(.boe-table td:not(.action, .empty)) {
  min-width: 115px;
  max-width: 330px;
  white-space: normal;
  overflow-wrap: anywhere;
}
.detail :deep(.boe-table td:first-child) {
  min-width: 56px;
}
.detail :deep(.boe-table input) {
  min-width: 135px;
}
.empty {
  text-align: center !important;
  color: #8291a5;
}
dialog {
  width: min(1080px, 90vw);
  margin: auto;
  padding: 20px;
  border: none;
  border-radius: 8px;
}
dialog::backdrop {
  background: #152d504d;
}
img {
  width: 90px;
}
[role='alert'] {
  position: sticky;
  top: 0;
  z-index: 6;
  color: #ba3030;
  background: white;
  padding: 10px;
}
</style>
<route>
{
  "path": "/project-management/project-detail/:id",
  "name": "ProjectDetail",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "项目详情" }
}
</route>
