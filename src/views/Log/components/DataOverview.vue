<template>
  <div class="data-overview-page">
    <!-- 顶部数据类型切换栏 -->
    <div class="mac-toolbar-card data-type-bar">
      <div class="data-type-left">
        <span class="data-type-title">数据统计</span>
        <el-radio-group v-model="activeType" size="default">
          <el-radio-button value="article">博客应用</el-radio-button>
          <el-radio-button value="system">系统数据</el-radio-button>
        </el-radio-group>
      </div>
      <span class="data-type-hint">
        {{ activeType === 'article' ? '博客应用发布趋势、分类分布与热门标签统计' : '后台请求趋势、高频接口与安全运行状态' }}
      </span>
    </div>

    <!-- 对应类型可视化内容 -->
    <div class="data-type-body">
      <ArticleStats v-if="activeType === 'article'" />
      <SystemStats v-else />
    </div>
  </div>
</template>

<script setup>
import { ref, defineAsyncComponent } from 'vue'

const ArticleStats = defineAsyncComponent(() => import('./ArticleStats.vue'))
const SystemStats = defineAsyncComponent(() => import('./SystemStats.vue'))

const activeType = ref('article')
</script>

<style scoped>
.data-overview-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.data-type-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.data-type-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.data-type-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--mac-text-primary);
}

.data-type-hint {
  font-size: 12px;
  color: var(--mac-text-secondary);
}

.data-type-body {
  min-width: 0;
}
</style>
