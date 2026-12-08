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
  technologyById,
  type HealthStatus,
  type TechnicalStatus,
} from '../data/technical-management'
import '../styles/management.css'

const route = useRoute()
const router = useRouter()
const technology = computed(() => technologyById(String(route.params.id)))
const project = computed(() =>
  technology.value ? projectById(technology.value.projectId) : undefined
)
const editing = ref(false)
const activeSection = ref('basic')
const sections = [
  { id: 'basic', label: '基本信息' },
  { id: 'indicator', label: '技术指标' },
  { id: 'algorithm', label: '算法' },
  { id: 'data', label: '数据' },
  { id: 'training', label: '技术项算力-训练' },
  { id: 'inference', label: '技术项算力-推理' },
  { id: 'risk', label: '问题' },
]
const statusOptions: TechnicalStatus[] = ['开发', '试用', '交付']
const healthOptions: HealthStatus[] = ['正常', '预警', '异常']
const form = reactive({
  name: '',
  center: '',
  department: '',
  owner: '',
  duty: '',
  status: '开发' as TechnicalStatus,
  health: '正常' as HealthStatus,
  category: '',
  principle: '',
  algorithm: '',
  data: '',
  trainingCompute: '',
  inferenceCompute: '',
  risk: '',
})

function startEdit() {
  if (!technology.value) return
  Object.assign(form, technology.value)
  editing.value = true
}

function saveEdit() {
  if (!technology.value || !form.name.trim()) return
  Object.assign(technology.value, form, { name: form.name.trim() })
  editing.value = false
}

function openProject() {
  if (project.value) router.push(`/project-management/project-detail/${project.value.id}`)
}

function openProjectView() {
  if (project.value) router.push(`/technical-management/project-view/${project.value.id}`)
}
</script>

<template>
  <div v-if="technology" class="management-page">
    <section class="management-card">
      <div class="management-toolbar">
        <div class="management-detail-heading">
          <button
            class="management-back"
            type="button"
            @click="router.push('/technical-management/technical-list')"
          >
            ‹
          </button>
          <div>
            <div class="management-card__title">{{ technology.name }}</div>
            <div class="management-muted management-summary">
              <button
                class="management-link management-link-button"
                type="button"
                @click="openProject"
              >
                {{ project?.name || '未关联项目' }}
              </button>
              · 技术详情
            </div>
          </div>
        </div>
        <div class="management-toolbar__actions">
          <TinyButton class="management-button" @click="openProjectView">项目视图</TinyButton
          ><TinyButton
            v-if="project"
            class="management-button"
            @click="router.push(`/technical-management/board/${project.id}`)"
            >技术看板</TinyButton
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
        <nav class="management-anchor" aria-label="技术详情分区">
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
              <label>技术名称<TinyInput v-model="form.name" /></label
              ><label>所属中心<TinyInput v-model="form.center" /></label
              ><label>所属部门<TinyInput v-model="form.department" /></label
              ><label>负责人<TinyInput v-model="form.owner" /></label
              ><label>技术担当<TinyInput v-model="form.duty" /></label
              ><label>技术类型<TinyInput v-model="form.category" /></label
              ><label
                >开发状态<TinySelect v-model="form.status"
                  ><TinyOption
                    v-for="item in statusOptions"
                    :key="item"
                    :value="item"
                    :label="item" /></TinySelect></label
              ><label
                >健康度<TinySelect v-model="form.health"
                  ><TinyOption
                    v-for="item in healthOptions"
                    :key="item"
                    :value="item"
                    :label="item" /></TinySelect
              ></label>
            </div>
            <dl v-else class="management-definition-grid">
              <div>
                <dt>技术名称</dt>
                <dd>{{ technology.name }}</dd>
              </div>
              <div>
                <dt>所属项目</dt>
                <dd>{{ project?.name || '未关联项目' }}</dd>
              </div>
              <div>
                <dt>技术类型</dt>
                <dd>{{ technology.category }}</dd>
              </div>
              <div>
                <dt>所属中心</dt>
                <dd>{{ technology.center }}</dd>
              </div>
              <div>
                <dt>所属部门</dt>
                <dd>{{ technology.department }}</dd>
              </div>
              <div>
                <dt>负责人</dt>
                <dd>{{ technology.owner }}</dd>
              </div>
              <div>
                <dt>技术担当</dt>
                <dd>{{ technology.duty }}</dd>
              </div>
              <div>
                <dt>开发状态</dt>
                <dd>{{ technology.status }}</dd>
              </div>
              <div>
                <dt>健康度</dt>
                <dd>{{ technology.health }}</dd>
              </div>
            </dl>
          </section>
          <section v-show="activeSection === 'indicator'" class="management-detail-section">
            <h3>2. 技术指标</h3>
            <div class="management-table-wrap">
              <table class="management-table">
                <thead>
                  <tr>
                    <th>技术指标</th>
                    <th>目标值</th>
                    <th>当期值</th>
                    <th>上期值</th>
                    <th>单位</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in technology.indicators" :key="item.name">
                    <td>{{ item.name }}</td>
                    <td>{{ item.target }}</td>
                    <td>{{ item.current }}</td>
                    <td>{{ item.previous }}</td>
                    <td>{{ item.unit }}</td>
                  </tr>
                  <tr v-if="!technology.indicators.length">
                    <td colspan="5" class="management-empty">暂无技术指标</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
          <section v-show="activeSection === 'algorithm'" class="management-detail-section">
            <h3>3. 算法</h3>
            <dl class="management-definition-grid">
              <div>
                <dt>技术原理</dt>
                <dd>{{ technology.principle }}</dd>
              </div>
              <div>
                <dt>算法模型</dt>
                <dd>{{ technology.algorithm }}</dd>
              </div>
              <div>
                <dt>技术类型</dt>
                <dd>{{ technology.category }}</dd>
              </div>
            </dl>
          </section>
          <section v-show="activeSection === 'data'" class="management-detail-section">
            <h3>4. 数据</h3>
            <p class="management-paragraph">{{ technology.data }}</p>
          </section>
          <section v-show="activeSection === 'training'" class="management-detail-section">
            <h3>5. 技术项算力-训练</h3>
            <div class="resource-card">
              <strong>{{ technology.trainingCompute }}</strong
              ><span>训练资源配置</span>
            </div>
          </section>
          <section v-show="activeSection === 'inference'" class="management-detail-section">
            <h3>6. 技术项算力-推理</h3>
            <div class="resource-card">
              <strong>{{ technology.inferenceCompute }}</strong
              ><span>推理资源配置</span>
            </div>
          </section>
          <section v-show="activeSection === 'risk'" class="management-detail-section">
            <h3>7. 问题</h3>
            <p class="management-paragraph">{{ technology.risk }}</p>
          </section>
        </div>
      </div>
    </section>
  </div>
  <div v-else class="management-page">
    <section class="management-card management-empty">技术项不存在</section>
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
.resource-card {
  display: flex;
  flex-direction: column;
  gap: 7px;
  width: min(320px, 100%);
  padding: 18px;
  border: 1px solid #d8e6f7;
  border-radius: 6px;
  background: #f7fbff;
  color: #536273;
  font-size: 12px;
}
.resource-card strong {
  color: #1268d5;
  font-size: 22px;
  font-weight: 600;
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
@media (max-width: 720px) {
  .management-edit-grid {
    grid-template-columns: 1fr;
  }
}
</style>

<route>
{
  "path": "/technical-management/technical-detail/:id",
  "name": "TechnicalDetail",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "技术详情" }
}
</route>
