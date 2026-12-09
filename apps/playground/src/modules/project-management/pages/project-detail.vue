<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from '@boe/plugin-router'
import {
  Button as TinyButton,
  Input as TinyInput,
  Option as TinyOption,
  Select as TinySelect,
} from '@opentiny/vue'
import {
  projectById,
  projectTechnologies,
  type ProjectStatus,
} from '../../technical-management/data/technical-management'
import '../../technical-management/styles/management.css'

const route = useRoute()
const router = useRouter()
const project = computed(() => projectById(String(route.params.id)))
const technologies = computed(() => (project.value ? projectTechnologies(project.value.id) : []))
const editing = ref(false)
const activeSection = ref('basic')
const sections = [
  { id: 'basic', label: '基本信息' },
  { id: 'flow', label: '业务流程' },
  { id: 'progress', label: '项目进度' },
  { id: 'modules', label: '核心模块' },
  { id: 'indicators', label: '关键指标' },
  { id: 'technology', label: '核心技术' },
]
const statuses: ProjectStatus[] = ['在研', '企划', '结题', '取消']
const form = reactive({
  name: '',
  status: '在研' as ProjectStatus,
  organization: '',
  center: '',
  pm: '',
  pmo: '',
  goal: '',
})

function startEdit() {
  if (!project.value) return
  Object.assign(form, {
    name: project.value.name,
    status: project.value.status,
    organization: project.value.organization,
    center: project.value.center,
    pm: project.value.pm,
    pmo: project.value.pmo,
    goal: project.value.goal,
  })
  editing.value = true
}

function saveEdit() {
  if (!project.value || !form.name.trim()) return
  Object.assign(project.value, {
    name: form.name.trim(),
    status: form.status,
    organization: form.organization,
    center: form.center,
    pm: form.pm,
    pmo: form.pmo,
    goal: form.goal,
  })
  editing.value = false
}

function openTechnology(id: string) {
  router.push(`/technical-management/technical-detail/${id}`)
}

function openProjectView() {
  if (project.value) router.push(`/technical-management/project-view/${project.value.id}`)
}

function back() {
  router.push('/project-management/project-list')
}
</script>

<template>
  <div v-if="project" class="management-page">
    <section class="management-card">
      <div class="management-toolbar">
        <div class="management-detail-heading">
          <button class="management-back" type="button" @click="back">‹</button>
          <div>
            <div class="management-card__title">{{ project.name }}</div>
            <div class="management-muted management-summary">{{ project.code }} · 项目详情</div>
          </div>
        </div>
        <div class="management-toolbar__actions">
          <TinyButton class="management-button" @click="openProjectView">技术视图</TinyButton
          ><TinyButton
            v-if="!editing"
            class="management-button management-button--primary"
            @click="startEdit"
            >编辑</TinyButton
          ><template v-else
            ><TinyButton class="management-button" @click="editing = false">取消</TinyButton
            ><TinyButton class="management-button management-button--primary" @click="saveEdit"
              >保存</TinyButton
            ></template
          >
        </div>
      </div>
      <div class="management-detail-layout">
        <nav class="management-anchor" aria-label="项目详情分区">
          <button
            v-for="section in sections"
            :key="section.id"
            :class="{ 'is-active': activeSection === section.id }"
            type="button"
            @click="activeSection = section.id"
          >
            {{ section.label }}
          </button>
        </nav>
        <div class="management-detail-body">
          <section v-show="activeSection === 'basic'" class="management-detail-section">
            <h3>1. 基本信息</h3>
            <div v-if="editing" class="management-edit-grid">
              <label>项目名称<TinyInput v-model="form.name" /></label>
              <label
                >状态<TinySelect v-model="form.status"
                  ><TinyOption
                    v-for="item in statuses"
                    :key="item"
                    :value="item"
                    :label="item" /></TinySelect
              ></label>
              <label>立项组织<TinyInput v-model="form.organization" /></label>
              <label>立项中心<TinyInput v-model="form.center" /></label>
              <label>PM<TinyInput v-model="form.pm" /></label>
              <label>PMO<TinyInput v-model="form.pmo" /></label>
              <label class="management-edit-grid__wide"
                >项目目标<textarea v-model="form.goal" />
              </label>
            </div>
            <dl v-else class="management-definition-grid">
              <div>
                <dt>项目名称</dt>
                <dd>{{ project.name }}</dd>
              </div>
              <div>
                <dt>项目编号</dt>
                <dd>{{ project.code }}</dd>
              </div>
              <div>
                <dt>状态</dt>
                <dd>
                  <span class="management-status management-status--active">{{
                    project.status
                  }}</span>
                </dd>
              </div>
              <div>
                <dt>AI+方向</dt>
                <dd>{{ project.direction }} / {{ project.subDirection }}</dd>
              </div>
              <div>
                <dt>业务领域</dt>
                <dd>{{ project.businessDomain }} / {{ project.businessSubDomain }}</dd>
              </div>
              <div>
                <dt>立项年度</dt>
                <dd>{{ project.year }}</dd>
              </div>
              <div>
                <dt>开始时间</dt>
                <dd>{{ project.start }}</dd>
              </div>
              <div>
                <dt>结束时间</dt>
                <dd>{{ project.end }}</dd>
              </div>
              <div>
                <dt>立项组织</dt>
                <dd>{{ project.organization }}</dd>
              </div>
              <div>
                <dt>立项中心</dt>
                <dd>{{ project.center }}</dd>
              </div>
              <div>
                <dt>PM</dt>
                <dd>{{ project.pm }}</dd>
              </div>
              <div>
                <dt>PMO</dt>
                <dd>{{ project.pmo }}</dd>
              </div>
            </dl>
          </section>

          <section v-show="activeSection === 'flow'" class="management-detail-section">
            <h3>2. 业务流程</h3>
            <p class="management-paragraph">{{ project.goal }}</p>
            <div class="management-flow">
              <span
                v-for="(item, index) in ['业务需求', ...project.modules, '业务验证']"
                :key="item"
                ><b>{{ String(index + 1).padStart(2, '0') }}</b
                >{{ item }}</span
              >
            </div>
          </section>
          <section v-show="activeSection === 'progress'" class="management-detail-section">
            <h3>3. 项目进度</h3>
            <div class="progress-summary">
              <strong>{{ project.progress }}%</strong>
              <div class="progress-track">
                <span :style="{ width: `${project.progress}%` }"></span>
              </div>
              <span class="management-muted">项目整体进度</span>
            </div>
            <dl class="management-definition-grid">
              <div>
                <dt>项目周期</dt>
                <dd>{{ project.start }} 至 {{ project.end }}</dd>
              </div>
              <div>
                <dt>当前状态</dt>
                <dd>{{ project.status }}</dd>
              </div>
              <div>
                <dt>关联技术</dt>
                <dd>{{ technologies.length }} 项</dd>
              </div>
            </dl>
          </section>
          <section v-show="activeSection === 'modules'" class="management-detail-section">
            <h3>4. 核心模块</h3>
            <div class="module-list">
              <span v-for="item in project.modules" :key="item">{{ item }}</span
              ><span v-if="!project.modules.length" class="management-muted">暂无核心模块</span>
            </div>
          </section>
          <section v-show="activeSection === 'indicators'" class="management-detail-section">
            <h3>5. 关键指标</h3>
            <div class="management-table-wrap">
              <table class="management-table">
                <thead>
                  <tr>
                    <th>指标名称</th>
                    <th>目标值</th>
                    <th>当前值</th>
                    <th>单位</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="indicator in project.indicators" :key="indicator.name">
                    <td>{{ indicator.name }}</td>
                    <td>{{ indicator.target }}</td>
                    <td>{{ indicator.current }}</td>
                    <td>{{ indicator.unit }}</td>
                  </tr>
                  <tr v-if="!project.indicators.length">
                    <td colspan="4" class="management-empty">暂无关键指标</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
          <section v-show="activeSection === 'technology'" class="management-detail-section">
            <h3>6. 核心技术</h3>
            <div class="management-table-wrap">
              <table class="management-table">
                <thead>
                  <tr>
                    <th>技术名称</th>
                    <th>所属部门</th>
                    <th>负责人</th>
                    <th>开发状态</th>
                    <th>健康度</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="technology in technologies" :key="technology.id">
                    <td>
                      <button
                        class="management-link management-link-button"
                        type="button"
                        @click="openTechnology(technology.id)"
                      >
                        {{ technology.name }}
                      </button>
                    </td>
                    <td>{{ technology.department }}</td>
                    <td>{{ technology.owner }}</td>
                    <td>{{ technology.status }}</td>
                    <td>{{ technology.health }}</td>
                    <td>
                      <button
                        class="management-link management-link-button"
                        type="button"
                        @click="openTechnology(technology.id)"
                      >
                        查看详情
                      </button>
                    </td>
                  </tr>
                  <tr v-if="!technologies.length">
                    <td colspan="6" class="management-empty">该项目暂无核心技术</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </section>
  </div>
  <div v-else class="management-page">
    <section class="management-card management-empty">项目不存在</section>
  </div>
</template>

<style scoped>
.management-summary {
  margin-top: 5px;
  font-size: 12px;
}
.management-detail-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.management-back {
  width: 28px;
  height: 28px;
  border: 1px solid #d9e2ef;
  border-radius: 4px;
  background: #fff;
  color: #1268d5;
  cursor: pointer;
  font-size: 20px;
  line-height: 1;
}
.management-link-button {
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
}
.management-paragraph {
  margin: 0;
  max-width: 920px;
  color: #536273;
  font-size: 13px;
  line-height: 1.8;
}
.management-flow {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}
.management-flow span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  border: 1px solid #d8e6f7;
  border-radius: 5px;
  background: #f7fbff;
  color: #34506e;
  font-size: 12px;
}
.management-flow b {
  color: #1476e8;
  font-size: 11px;
}
.progress-summary {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 24px;
  color: #536273;
  font-size: 12px;
}
.progress-summary strong {
  color: #1476e8;
  font-size: 28px;
  font-weight: 600;
}
.progress-track {
  width: min(420px, 48%);
  height: 8px;
  overflow: hidden;
  border-radius: 4px;
  background: #e8eff7;
}
.progress-track span {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: #1476e8;
}
.module-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.module-list span {
  padding: 8px 14px;
  border-radius: 4px;
  background: #edf5ff;
  color: #1268d5;
  font-size: 12px;
}
.management-edit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(220px, 1fr));
  gap: 14px 20px;
}
.management-edit-grid label {
  display: grid;
  gap: 6px;
  color: #536273;
  font-size: 12px;
}
.management-edit-grid__wide {
  grid-column: 1 / -1;
}
.management-edit-grid textarea {
  min-height: 82px;
  padding: 8px 10px;
  border: 1px solid #d9e2ef;
  border-radius: 4px;
  resize: vertical;
}
@media (max-width: 720px) {
  .management-edit-grid {
    grid-template-columns: 1fr;
  }
  .management-edit-grid__wide {
    grid-column: auto;
  }
  .progress-summary {
    align-items: flex-start;
    flex-direction: column;
  }
  .progress-track {
    width: 100%;
  }
}
</style>

<route>
{
  "path": "/project-management/project-detail/:id",
  "name": "ProjectDetail",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "项目详情" }
}
</route>
