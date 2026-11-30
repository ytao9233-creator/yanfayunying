<script setup lang="ts">
import { useRouter } from 'boe'

const router = useRouter()

interface NavCard {
  title: string
  desc: string
  icon: string
  path: string
  color: string
}

const cards: NavCard[] = [
  {
    title: 'S&OP计划智能审视',
    desc: 'M0/P0 编辑表，计划版本管理与发版',
    icon: 'icon-plan',
    path: '/data-warehouse/m0-p0-edit',
    color: '#165dff',
  },
  {
    title: '销售基板',
    desc: '工厂-SBU、SBU-工厂别等多维度基板统计',
    icon: 'icon-substrate',
    path: '/production-data/sales-substrate',
    color: '#00b42a',
  },
  {
    title: '销售收入基板',
    desc: 'SOP收入与财务收入基板对比分析',
    icon: 'icon-income',
    path: '/production-data/income-substrate',
    color: '#ff7d00',
  },
  {
    title: '目标GAP审视',
    desc: '季度/月度目标与实际差距分析',
    icon: 'icon-gap',
    path: '/production-data/target-gap',
    color: '#f53f3f',
  },
  {
    title: '同比分析',
    desc: '各维度同比变化分析',
    icon: 'icon-yoy',
    path: '/production-data/yoy-analysis',
    color: '#722ed1',
  },
  {
    title: '环比分析',
    desc: '各维度环比变化分析',
    icon: 'icon-qoq',
    path: '/production-data/qoq-analysis',
    color: '#0fc6c2',
  },
  {
    title: '行动方案',
    desc: '行动方案表生成与管理',
    icon: 'icon-action',
    path: '/production-data/action-plan',
    color: '#eb2f96',
  },
  {
    title: '稼动率指标',
    desc: '产能利用率与设备稼动率分析',
    icon: 'icon-capacity',
    path: '/production-data/capacity-utilization',
    color: '#13c2c2',
  },
  {
    title: '基板数据生成',
    desc: 'SBU-产线别/客户维度基板生成',
    icon: 'icon-generate',
    path: '/data-warehouse/substrate-generate',
    color: '#59b1ff',
  },
]

const handleNavigate = (path: string) => {
  router.push(path)
}
</script>

<template>
  <div class="home-container">
    <div class="home-header">
      <div class="header-content">
        <div class="header-brand">
          <span class="brand-logo">BOE</span>
          <span class="brand-title">S&OP计划智能审视</span>
        </div>
        <div class="header-user">
          <span class="user-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path
                d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
              />
            </svg>
          </span>
        </div>
      </div>
    </div>

    <div class="home-body">
      <div class="welcome-section">
        <h2 class="welcome-title">欢迎使用 S&OP 计划智能审视系统</h2>
        <p class="welcome-desc">集成计划管理、基板分析、目标审视等功能，支持全流程数据驱动决策</p>
      </div>

      <div class="card-grid">
        <div
          v-for="card in cards"
          :key="card.path"
          class="nav-card"
          @click="handleNavigate(card.path)"
        >
          <div class="card-icon" :style="{ backgroundColor: card.color + '15', color: card.color }">
            <svg
              viewBox="0 0 24 24"
              width="24"
              height="24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
          </div>
          <div class="card-content">
            <div class="card-title">{{ card.title }}</div>
            <div class="card-desc">{{ card.desc }}</div>
          </div>
          <div class="card-arrow">
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<route>
{
  "path": "/",
  "name": "Home",
  "redirect": "/production-data/sales-substrate",
  "meta": {
    "requiresAuth": true,
    "title": "首页"
  }
}
</route>

<style scoped>
.home-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background: #f0f2f5;
}

.home-header {
  flex-shrink: 0;
  height: 64px;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
}

.header-content {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 16px;
}

.brand-logo {
  font-size: 28px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 2px;
}

.brand-title {
  font-size: 20px;
  font-weight: 500;
  color: #ffffff;
  padding-left: 16px;
  border-left: 1px solid rgba(255, 255, 255, 0.3);
}

.header-user {
  display: flex;
  align-items: center;
}

.user-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  transition: background 0.2s;
}

.user-icon:hover {
  background: rgba(255, 255, 255, 0.25);
}

.home-body {
  flex: 1;
  overflow-y: auto;
  padding: 32px;
}

.welcome-section {
  margin-bottom: 32px;
  text-align: center;
}

.welcome-title {
  font-size: 24px;
  font-weight: 700;
  color: #1d2129;
  margin: 0 0 8px 0;
}

.welcome-desc {
  font-size: 14px;
  color: #86909c;
  margin: 0;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.nav-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px 24px;
  background: #ffffff;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid #f0f0f0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.nav-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
  border-color: #165dff;
}

.card-icon {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-content {
  flex: 1;
  min-width: 0;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #1d2129;
  margin-bottom: 4px;
}

.card-desc {
  font-size: 12px;
  color: #86909c;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-arrow {
  flex-shrink: 0;
  color: #c9cdd4;
  transition: color 0.2s;
}

.nav-card:hover .card-arrow {
  color: #165dff;
}

@media (max-width: 1024px) {
  .card-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .card-grid {
    grid-template-columns: 1fr;
  }
}
</style>
