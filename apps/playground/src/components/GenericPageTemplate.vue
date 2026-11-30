<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    description?: string
  }>(),
  {
    title: '二级导航事例',
    description: '这里是通用页面模板，可按业务需要配置筛选条件、数据列表和操作区。',
  }
)
</script>

<template>
  <div class="template-page">
    <header class="page-header">
      <div>
        <div class="breadcrumb">一级导航事例 / 二级导航事例</div>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </div>
      <div class="header-actions">
        <button type="button" class="button button-secondary">重置</button>
        <button type="button" class="button button-primary">保存</button>
      </div>
    </header>

    <section class="filter-card">
      <div class="section-title">查询条件</div>
      <div class="filter-row">
        <label class="filter-field">
          <span>示例条件</span>
          <input placeholder="请输入示例内容" />
        </label>
        <label class="filter-field">
          <span>状态</span>
          <select>
            <option>全部</option>
            <option>启用</option>
            <option>停用</option>
          </select>
        </label>
        <button type="button" class="button button-primary query-button">查询</button>
      </div>
    </section>

    <section class="content-card">
      <div class="section-header">
        <div>
          <div class="section-title">数据列表</div>
          <div class="section-caption">通用内容区域</div>
        </div>
        <button type="button" class="button button-secondary">新增</button>
      </div>

      <div class="empty-state">
        <div class="empty-icon">+</div>
        <div class="empty-title">暂无数据</div>
        <div class="empty-description">清除业务示例数据后，可从这里开始配置实际内容。</div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.template-page {
  min-height: 100%;
  padding: 24px;
  background: #f5f7fa;
  color: #1d2129;
  box-sizing: border-box;
}

.page-header,
.filter-card,
.content-card {
  background: #fff;
  border: 1px solid #e5e6eb;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(31, 56, 88, 0.04);
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding: 24px 28px;
}

.breadcrumb {
  margin-bottom: 10px;
  color: #86909c;
  font-size: 13px;
}

h1 {
  margin: 0;
  font-size: 24px;
  line-height: 1.35;
  font-weight: 700;
}

.page-header p {
  margin: 8px 0 0;
  color: #86909c;
  font-size: 14px;
}

.header-actions,
.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.button {
  height: 36px;
  padding: 0 18px;
  border-radius: 6px;
  border: 1px solid transparent;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.button-primary {
  background: #2468f2;
  color: #fff;
}

.button-primary:hover {
  background: #165dca;
}

.button-secondary {
  background: #fff;
  border-color: #c9cdd4;
  color: #4e5969;
}

.button-secondary:hover {
  border-color: #2468f2;
  color: #2468f2;
}

.filter-card,
.content-card {
  margin-top: 16px;
  padding: 20px 24px;
}

.section-title {
  color: #1d2129;
  font-size: 16px;
  font-weight: 600;
}

.filter-row {
  margin-top: 18px;
  align-items: flex-end;
}

.filter-field {
  display: flex;
  flex: 0 1 280px;
  flex-direction: column;
  gap: 8px;
  color: #4e5969;
  font-size: 13px;
}

input,
select {
  width: 100%;
  height: 36px;
  box-sizing: border-box;
  padding: 0 12px;
  border: 1px solid #c9cdd4;
  border-radius: 6px;
  background: #fff;
  color: #1d2129;
  font: inherit;
  outline: none;
}

input:focus,
select:focus {
  border-color: #2468f2;
  box-shadow: 0 0 0 2px rgba(36, 104, 242, 0.12);
}

.query-button {
  min-width: 76px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-caption {
  margin-top: 6px;
  color: #86909c;
  font-size: 13px;
}

.empty-state {
  display: flex;
  min-height: 280px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #86909c;
  text-align: center;
}

.empty-icon {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 50%;
  background: #edf3ff;
  color: #2468f2;
  font-size: 28px;
  font-weight: 300;
}

.empty-title {
  margin-top: 16px;
  color: #4e5969;
  font-size: 15px;
  font-weight: 600;
}

.empty-description {
  margin-top: 8px;
  font-size: 13px;
}

@media (max-width: 720px) {
  .template-page {
    padding: 16px;
  }

  .page-header,
  .filter-row {
    flex-direction: column;
    align-items: stretch;
  }

  .header-actions {
    justify-content: flex-end;
  }

  .filter-field {
    flex-basis: auto;
  }
}
</style>
