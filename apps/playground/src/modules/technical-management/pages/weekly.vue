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
</script>

<template>
  <div v-if="project" class="management-page">
    <section class="management-card boe-content-surface">
      <div class="management-toolbar">
        <div>
          <div class="management-card__title">项目周报看板</div>
          <div class="management-muted management-summary">
            {{ project.name }} · 周期 {{ project.start }} 至 {{ project.end }}
          </div>
        </div>
        <div class="management-toolbar__actions">
          <BoeButton

            @click="router.push(`/technical-management/board/${project.id}`)"
            >技术管理页</BoeButton
          ><BoeButton
            type="primary"
            @click="router.push(`/project-management/project-detail/${project.id}`)"
            >项目详情</BoeButton
          >
        </div>
      </div>
      <div class="management-card__body">
        <div class="weekly-goal">
          <span>项目目标</span>
          <p>{{ project.goal }}</p>
        </div>
        <div class="weekly-progress">
          <strong>{{ project.progress }}%</strong><span>项目进度</span>
          <div class="progress-track"><span :style="{ width: `${project.progress}%` }"></span></div>
        </div>
      </div>
    </section>
    <section class="management-card boe-content-surface">
      <div class="management-card__header"><div class="management-card__title">关键指标</div></div>
      <div v-boe-table class="management-table-wrap table-module-details">
        <table class="boe-table management-table" data-boe-table="basic">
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
    <section class="management-card boe-content-surface">
      <div class="management-card__header">
        <div class="management-card__title">技术落地</div>
        <span class="management-muted">共 {{ technologies.length }} 项技术</span>
      </div>
      <div v-boe-table class="management-table-wrap table-module-details">
        <table class="boe-table management-table" data-boe-table="basic">
          <thead>
            <tr>
              <th>技术项</th>
              <th>负责人</th>
              <th>技术状态</th>
              <th>健康度</th>
              <th>当前问题</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="technology in technologies" :key="technology.id">
              <td>
                <button
                  class="management-link management-link-button"
                  type="button"
                  @click="router.push(`/technical-management/technical-detail/${technology.id}`)"
                >
                  {{ technology.name }}
                </button>
              </td>
              <td>{{ technology.owner }}</td>
              <td>{{ technology.status }}</td>
              <td>{{ technology.health }}</td>
              <td>{{ technology.risk }}</td>
            </tr>
            <tr v-if="!technologies.length">
              <td colspan="5" class="management-empty">暂无技术落地信息</td>
            </tr>
          </tbody>
        </table>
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
.weekly-goal {
  display: grid;
  gap: 8px;
}
.weekly-goal span {
  color: #8a98a9;
  font-size: 12px;
}
.weekly-goal p {
  margin: 0;
  max-width: 1000px;
  color: #536273;
  font-size: 13px;
  line-height: 1.8;
}
.weekly-progress {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 22px;
  color: #8a98a9;
  font-size: 12px;
}
.weekly-progress strong {
  color: #1476e8;
  font-size: 26px;
  font-weight: 600;
}
.progress-track {
  width: min(460px, 48%);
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
.management-link-button {
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
}
@media (max-width: 680px) {
  .weekly-progress {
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
  "path": "/technical-management/weekly/:id",
  "name": "TechnicalWeekly",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "项目周报看板" }
}
</route>
