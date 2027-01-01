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
const riskCount = computed(() => technologies.value.filter((item) => item.health !== '正常').length)
</script>

<template>
  <div v-if="project" class="management-page">
    <section class="management-card boe-content-surface">
      <div class="management-toolbar">
        <div>
          <div class="management-card__title">技术管理看板</div>
          <div class="management-muted management-summary">
            {{ project.name }} · {{ project.code }}
          </div>
        </div>
        <div class="management-toolbar__actions">
          <BoeButton
            v-if="route.query.from === 'project-detail'"

            @click="router.push(`/project-management/project-detail/${project.id}`)"
            >返回项目详情</BoeButton
          >
          <BoeButton

            @click="router.push(`/technical-management/project-view/${project.id}`)"
            >项目视图</BoeButton
          ><BoeButton
            type="primary"
            @click="router.push(`/technical-management/weekly/${project.id}`)"
            >周报看板</BoeButton
          >
        </div>
      </div>
      <div class="management-card__body">
        <div class="board-metrics">
          <div>
            <span>项目进度</span><strong>{{ project.progress }}%</strong>
          </div>
          <div>
            <span>核心技术</span><strong>{{ technologies.length }} 项</strong>
          </div>
          <div>
            <span>技术指标</span><strong>{{ project.indicators.length }} 项</strong>
          </div>
          <div>
            <span>健康预警</span
            ><strong :class="{ 'board-danger': riskCount > 0 }">{{ riskCount }} 项</strong>
          </div>
        </div>
      </div>
    </section>

    <section class="board-grid">
      <article class="management-card boe-content-surface">
        <div class="management-card__header">
          <div class="management-card__title">技术指标</div>
        </div>
        <div class="management-card__body">
          <div v-for="indicator in project.indicators" :key="indicator.name" class="board-item">
            <span>{{ indicator.name }}</span
            ><strong>{{ indicator.current }}{{ indicator.unit }}</strong
            ><small>目标 {{ indicator.target }}{{ indicator.unit }}</small>
          </div>
          <div v-if="!project.indicators.length" class="management-empty">暂无技术指标</div>
        </div>
      </article>
      <article class="management-card boe-content-surface">
        <div class="management-card__header">
          <div class="management-card__title">核心技术</div>
        </div>
        <div class="management-card__body">
          <button
            v-for="technology in technologies"
            :key="technology.id"
            class="board-tech-item"
            type="button"
            @click="router.push(`/technical-management/technical-detail/${technology.id}`)"
          >
            <span>{{ technology.name }}</span
            ><span
              class="management-status"
              :class="
                technology.health === '正常'
                  ? 'management-status--normal'
                  : 'management-status--warning'
              "
              >{{ technology.health }}</span
            >
          </button>
          <div v-if="!technologies.length" class="management-empty">暂无核心技术</div>
        </div>
      </article>
    </section>

    <section class="management-card boe-content-surface">
      <div class="management-card__header">
        <div class="management-card__title">技术风险</div>
        <span class="management-muted">点击技术名称查看详情</span>
      </div>
      <div v-boe-table class="management-table-wrap table-module-details">
        <table class="boe-table management-table" data-boe-table="basic">
          <thead>
            <tr>
              <th>技术名称</th>
              <th>健康度</th>
              <th>风险说明</th>
              <th>开发状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="technology in technologies" :key="`${technology.id}-risk`">
              <td>
                <button
                  class="management-link management-link-button"
                  type="button"
                  @click="router.push(`/technical-management/technical-detail/${technology.id}`)"
                >
                  {{ technology.name }}
                </button>
              </td>
              <td>{{ technology.health }}</td>
              <td>{{ technology.risk }}</td>
              <td>{{ technology.status }}</td>
            </tr>
            <tr v-if="!technologies.length">
              <td colspan="4" class="management-empty">暂无风险信息</td>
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
.board-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(150px, 1fr));
  gap: 12px;
}
.board-metrics div {
  display: grid;
  gap: 8px;
  padding: 16px;
  border: 1px solid #e0e9f4;
  border-radius: 5px;
  background: #f8fbff;
}
.board-metrics span {
  color: #8a98a9;
  font-size: 12px;
}
.board-metrics strong {
  color: #26364a;
  font-size: 24px;
  font-weight: 600;
}
.board-danger {
  color: #c74343 !important;
}
.board-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 14px;
}
.board-item {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px 14px;
  padding: 12px 0;
  border-bottom: 1px solid #edf1f6;
}
.board-item:last-child {
  border-bottom: 0;
}
.board-item span {
  color: #536273;
  font-size: 12px;
}
.board-item strong {
  color: #26364a;
  font-size: 18px;
}
.board-item small {
  grid-column: 1 / -1;
  color: #8a98a9;
  font-size: 11px;
}
.board-tech-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 12px 0;
  border: 0;
  border-bottom: 1px solid #edf1f6;
  background: transparent;
  color: #1268d5;
  cursor: pointer;
  font-size: 12px;
  text-align: left;
}
.board-tech-item:last-of-type {
  border-bottom: 0;
}
.management-link-button {
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
}
@media (max-width: 800px) {
  .board-metrics {
    grid-template-columns: repeat(2, minmax(150px, 1fr));
  }
  .board-grid {
    grid-template-columns: 1fr;
  }
}
</style>

<route>
{
  "path": "/technical-management/board/:id",
  "name": "TechnicalBoard",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "技术管理看板" }
}
</route>
