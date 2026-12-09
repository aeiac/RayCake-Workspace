<template>
  <div class="mac-card heatmap-card" v-loading="loading">
    <!-- 头部标题与近一年总数 -->
    <div class="heatmap-header">
      <div class="heatmap-title">
        <span class="title-icon" aria-hidden="true">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
            <path d="M2.5 3.5v13h15" stroke="#0066ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
            <rect x="5" y="10" width="2.2" height="4.5" rx="0.8" fill="#0066ff" />
            <rect x="9" y="6.5" width="2.2" height="8" rx="0.8" fill="#0066ff" />
            <rect x="13" y="8.5" width="2.2" height="6" rx="0.8" fill="#0066ff" />
          </svg>
        </span>
        <span>文章更新记录</span>
      </div>
      <div class="heatmap-summary">近一年 · {{ totalCount }} 篇文章</div>
    </div>

    <!-- 热力图滚动容器 -->
    <div class="heatmap-scroll">
      <div class="heatmap-inner">
        <!-- 月份刻度行 -->
        <div class="month-row">
          <div
            v-for="week in weeks"
            :key="week.key"
            class="month-cell"
          >
            <span v-if="week.monthLabel">{{ week.monthLabel }}</span>
          </div>
        </div>

        <!-- 53 周 × 7 天方格矩阵 -->
        <div class="weeks-grid">
          <div
            v-for="week in weeks"
            :key="week.key"
            class="week-col"
          >
            <el-tooltip
              v-for="day in week.days"
              :key="day.date"
              :disabled="day.isFuture"
              :content="`${day.date} · ${day.count} 篇文章`"
              placement="top"
              :show-after="120"
            >
              <div
                class="day-cell"
                :class="[
                  day.isFuture ? 'level-future' : `level-${day.level}`
                ]"
              />
            </el-tooltip>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部图例 -->
    <div class="heatmap-legend">
      <span>少</span>
      <span class="legend-cell level-0"></span>
      <span class="legend-cell level-1"></span>
      <span class="legend-cell level-2"></span>
      <span class="legend-cell level-3"></span>
      <span class="legend-cell level-4"></span>
      <span>多</span>
      <span class="legend-hint">颜色越深表示当天发布越多</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getArticleHeatmap } from '../../../api/article'

const loading = ref(false)
const totalCount = ref(0)
const dailyMap = ref({})

function formatDate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function getLevel(count) {
  if (count <= 0) return 0
  if (count === 1) return 1
  if (count === 2) return 2
  if (count === 3) return 3
  return 4
}

/**
 * 构建近一年（53 周 × 7 天，周一到周日对齐）热力网格
 */
const weeks = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayStr = formatDate(today)

  // 找到本周日作为最后一格（周一=0 ... 周日=6）
  const todayDow = (today.getDay() + 6) % 7
  const endSunday = new Date(today)
  endSunday.setDate(today.getDate() + (6 - todayDow))

  // 向前推 53 周的周一
  const startMonday = new Date(endSunday)
  startMonday.setDate(endSunday.getDate() - 53 * 7 + 1)

  const result = []
  let prevMonth = -1

  for (let w = 0; w < 53; w++) {
    const days = []
    let monthLabel = ''

    for (let d = 0; d < 7; d++) {
      const cur = new Date(startMonday)
      cur.setDate(startMonday.getDate() + w * 7 + d)
      const dateStr = formatDate(cur)
      const isFuture = dateStr > todayStr
      const count = isFuture ? 0 : Number(dailyMap.value[dateStr] || 0)

      // 在每周第一天或新月第一天出现时标注月份（避免相邻两列重复）
      const m = cur.getMonth()
      if (d === 0 && m !== prevMonth && !isFuture) {
        monthLabel = `${m + 1}月`
        prevMonth = m
      }

      days.push({
        date: dateStr,
        count,
        level: getLevel(count),
        isFuture,
      })
    }

    result.push({
      key: `w-${w}`,
      monthLabel,
      days,
    })
  }

  return result
})

async function fetchHeatmap() {
  loading.value = true
  try {
    const res = await getArticleHeatmap()
    if (res?.code === 200 && res.data) {
      totalCount.value = Number(res.data.total ?? 0)
      dailyMap.value = res.data.daily || {}
    }
  } catch (error) {
    console.error('加载文章热力图失败:', error)
  } finally {
    loading.value = false
  }
}

defineExpose({
  refresh: fetchHeatmap,
})

onMounted(() => {
  fetchHeatmap()
})
</script>

<style scoped>
.heatmap-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 20px;
}

.heatmap-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.heatmap-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--mac-text-primary, #1d1d1f);
}

.title-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.heatmap-summary {
  font-size: 13px;
  color: var(--mac-text-secondary, #6e6e73);
  font-variant-numeric: tabular-nums;
}

.heatmap-scroll {
  width: 100%;
  overflow-x: auto;
  padding-bottom: 2px;
}

.heatmap-inner {
  display: inline-flex;
  flex-direction: column;
  gap: 6px;
  min-width: max-content;
}

.month-row {
  display: flex;
  gap: 4px;
  height: 16px;
}

.month-cell {
  width: 12px;
  font-size: 11px;
  color: #86868b;
  white-space: nowrap;
  overflow: visible;
  line-height: 16px;
}

.weeks-grid {
  display: flex;
  gap: 4px;
}

.week-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.day-cell {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  box-sizing: border-box;
  transition: transform 0.12s ease;
}

.day-cell:not(.level-future):hover {
  transform: scale(1.25);
  cursor: pointer;
}

/* 5 档苹果蓝配色（对齐截图） */
.level-0 {
  background-color: #e8eaed;
}

.level-1 {
  background-color: #b7d3fb;
}

.level-2 {
  background-color: #79aef8;
}

.level-3 {
  background-color: #3680f5;
}

.level-4 {
  background-color: #0052d9;
}

.level-future {
  background-color: transparent;
  border: 1px solid #e5e7eb;
}

.heatmap-legend {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: #86868b;
}

.legend-cell {
  width: 11px;
  height: 11px;
  border-radius: 3px;
  display: inline-block;
}

.legend-hint {
  margin-left: 8px;
  color: #9ca3af;
}
</style>
