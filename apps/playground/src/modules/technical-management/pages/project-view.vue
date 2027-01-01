<script setup lang="ts">
import {vBoeTable} from '../../../components/boeTable'
import { computed } from 'vue'
import { useRoute, useRouter } from '@boe/plugin-router'
import BoeButton from '../../../components/BoeButton.vue'
import { projectById, projectTechnologies } from '../data/technical-management'
import '../styles/management.css'

const route = useRoute()
const router = useRouter()
const project = computed(() => projectById(String(route.params.id)))
const technologies = computed(() => (project.value ? projectTechnologies(project.value.id) : []))

function openTechnology(id: string) {
  router.push(`/technical-management/technical-detail/${id}`)
}
</script>

<template>
  <div v-if="project" class="management-page">
    <section class="management-card boe-content-surface">
      <div class="management-toolbar">
        <div>
          <div class="management-card__title">{{ project.name }}</div>
          <div class="management-muted management-summary">{{ project.code }} · 项目视图</div>
        </div>
        <div class="management-toolbar__actions">
          <BoeButton

            @click="router.push(`/project-management/project-detail/${project.id}`)"
            >项目详情</BoeButton
          ><BoeButton

            @click="router.push(`/technical-management/board/${project.id}`)"
            >技术看板</BoeButton
          ><BoeButton
            type="primary"
            @click="router.push('/technical-management/technical-list')"
            >返回技术列表</BoeButton
          >
        </div>
      </div>
      <div class="management-card__body">
        <div class="view-summary-grid">
          <div>
            <span>项目进度</span><strong>{{ project.progress }}%</strong>
          </div>
          <div>
            <span>核心技术</span><strong>{{ technologies.length }} 项</strong>
          </div>
          <div>
            <span>项目状态</span><strong>{{ project.status }}</strong>
          </div>
          <div>
            <span>项目负责人</span><strong>{{ project.pm }}</strong>
          </div>
        </div>
      </div>
    </section>

    <section class="management-card boe-content-surface">
      <div class="management-card__header">
        <div class="management-card__title">项目包含的核心技术</div>
        <span class="management-muted">共 {{ technologies.length }} 项</span>
      </div>
      <div v-boe-table class="management-table-wrap table-module-details">
        <table class="boe-table management-table" data-boe-table="basic">
          <thead>
            <tr>
              <th>核心技术名称</th>
              <th>所属中心</th>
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
              <td>{{ technology.center }}</td>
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
              <td colspan="7" class="management-empty">该项目暂无核心技术</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="management-card boe-content-surface">
      <div class="management-card__header">
        <div class="management-card__title">技术资源概览</div>
      </div>
      <div class="resource-grid">
        <div
          v-for="technology in technologies"
          :key="`${technology.id}-compute`"
          class="resource-card"
        >
          <strong>{{ technology.name }}</strong
          ><span>训练：{{ technology.trainingCompute }}</span
          ><span>推理：{{ technology.inferenceCompute }}</span>
        </div>
        <div v-if="!technologies.length" class="management-empty">暂无资源信息</div>
      </div>
    </section>
  </div>
  <div v-else class="management-page">
    <section class="management-card boe-content-surface management-empty">项目不存在</section>
  </div>
</template>

<style scoped>
.management-summary {
  margin-top: 5px;
  font-size: 12px;
}
.management-button {
  min-width: 76px;
}
.management-button--primary {
  color: #fff !important;
  background: #1476e8 !important;
  border-color: #1476e8 !important;
}
.management-link-button {
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
}
.view-summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(150px, 1fr));
  gap: 14px;
}
.view-summary-grid div {
  display: grid;
  gap: 8px;
  padding: 16px;
  border: 1px solid #e0e9f4;
  border-radius: 5px;
  background: #f8fbff;
}
.view-summary-grid span {
  color: #8a98a9;
  font-size: 12px;
}
.view-summary-grid strong {
  color: #26364a;
  font-size: 22px;
  font-weight: 600;
}
.resource-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(180px, 1fr));
  gap: 14px;
  padding: 16px 18px;
}
.resource-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  border: 1px solid #e0e9f4;
  border-radius: 5px;
  background: #f8fbff;
  color: #536273;
  font-size: 12px;
}
.resource-card strong {
  color: #26364a;
  font-size: 14px;
}
@media (max-width: 900px) {
  .view-summary-grid {
    grid-template-columns: repeat(2, minmax(150px, 1fr));
  }
  .resource-grid {
    grid-template-columns: repeat(2, minmax(180px, 1fr));
  }
}
@media (max-width: 600px) {
  .view-summary-grid,
  .resource-grid {
    grid-template-columns: 1fr;
  }
}
</style>

<route>
{
  "path": "/technical-management/project-view/:id",
  "name": "TechnicalProjectView",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "项目视图" }
}
</route>
