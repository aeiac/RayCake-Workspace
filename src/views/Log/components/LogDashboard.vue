<template>
  <div class="mac-page" v-loading="loading">
    <!-- 顶部栏 -->
    <div class="mac-toolbar-card">
      <div class="dashboard-title">
        <span class="title-main">后台运行与内容数据概览</span>
        <span class="title-sub">基于操作日志与业务表实时聚合</span>
      </div>
      <div class="mac-toolbar-group">
        <el-button type="primary" :loading="loading" @click="fetchDashboard">刷新数据</el-button>
      </div>
    </div>

    <!-- KPI 指标卡片 -->
    <div class="kpi-grid">
      <div class="mac-card kpi-card" v-for="card in kpiCards" :key="card.label">
        <div class="kpi-label">{{ card.label }}</div>
        <div class="kpi-value" :style="{ color: card.color }">{{ card.value }}</div>
        <div class="kpi-sub">{{ card.sub }}</div>
      </div>
    </div>

    <!-- 中间两栏可视化图表 -->
    <div class="charts-row">
      <!-- 近 7 天请求趋势面积折线图 -->
      <div class="mac-card chart-card trend-card">
        <div class="card-header">
          <span>近 7 天后台请求趋势</span>
          <span class="card-badge">总计 {{ trendTotal }} 次</span>
        </div>

        <div class="svg-chart-wrap" v-if="dailyTrend.length">
          <svg :viewBox="`0 0 ${chartW} ${chartH}`" class="trend-svg">
            <defs>
              <linearGradient id="trendAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#007aff" stop-opacity="0.32" />
                <stop offset="100%" stop-color="#007aff" stop-opacity="0.02" />
              </linearGradient>
            </defs>

            <!-- 水平网格线与 Y 轴刻度 -->
            <g v-for="tick in yTicks" :key="tick.y">
              <line
                :x1="padL"
                :y1="tick.y"
                :x2="chartW - padR"
                :y2="tick.y"
                stroke="rgba(0,0,0,0.06)"
                stroke-dasharray="4 3"
              />
              <text
                :x="padL - 8"
                :y="tick.y + 4"
                text-anchor="end"
                class="axis-label"
              >
                {{ tick.label }}
              </text>
            </g>

            <!-- 面积填充 -->
            <path :d="areaPath" fill="url(#trendAreaGrad)" />

            <!-- 折线 -->
            <path
              :d="linePath"
              fill="none"
              stroke="#007aff"
              stroke-width="2.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <!-- 数据节点与 X 轴标签 -->
            <g v-for="(pt, idx) in trendPoints" :key="pt.date">
              <circle
                :cx="pt.x"
                :cy="pt.y"
                :r="hoverIdx === idx ? 6 : 4"
                fill="#ffffff"
                stroke="#007aff"
                stroke-width="2.5"
                class="chart-dot"
                @mouseenter="hoverIdx = idx"
                @mouseleave="hoverIdx = null"
              />
              <text
                :x="pt.x"
                :y="chartH - 8"
                text-anchor="middle"
                class="axis-label"
              >
                {{ pt.label }}
              </text>
              <text
                v-if="hoverIdx === idx || pt.count > 0"
                :x="pt.x"
                :y="pt.y - 10"
                text-anchor="middle"
                class="point-value"
              >
                {{ pt.count }}
              </text>
            </g>
          </svg>
        </div>
      </div>

      <!-- 文章状态分布环形图 -->
      <div class="mac-card chart-card donut-card">
        <div class="card-header">
          <span>文章状态分布</span>
          <span class="card-badge">{{ overview.total_articles }} 篇</span>
        </div>

        <div class="donut-body" v-if="donutSegments.length">
          <svg viewBox="0 0 180 180" class="donut-svg">
            <circle
              cx="90"
              cy="90"
              r="62"
              fill="none"
              stroke="rgba(0,0,0,0.06)"
              stroke-width="22"
            />
            <circle
              v-for="seg in donutSegments"
              :key="seg.label"
              cx="90"
              cy="90"
              r="62"
              fill="none"
              :stroke="seg.color"
              stroke-width="22"
              :stroke-dasharray="`${seg.dash} ${circumference - seg.dash}`"
              :stroke-dashoffset="seg.offset"
              transform="rotate(-90 90 90)"
            />
            <text x="90" y="86" text-anchor="middle" class="donut-total">
              {{ overview.total_articles }}
            </text>
            <text x="90" y="106" text-anchor="middle" class="donut-sub">
              文章总数
            </text>
          </svg>

          <div class="donut-legend">
            <div class="legend-item" v-for="seg in donutSegments" :key="seg.label">
              <span class="legend-dot" :style="{ background: seg.color }"></span>
              <span class="legend-name">{{ seg.label }}</span>
              <span class="legend-val">{{ seg.count }} ({{ seg.percent }}%)</span>
            </div>
          </div>
        </div>
        <div v-else class="empty-chart">暂无文章数据</div>
      </div>
    </div>

    <!-- 高频接口 TOP 8 横向条形图 -->
    <div class="mac-card">
      <div class="card-header">
        <span>高频访问接口 TOP 8</span>
        <span class="card-badge">按累计调用次数排行</span>
      </div>

      <div v-if="topPaths.length" class="bar-list">
        <div class="bar-row" v-for="(item, idx) in topPaths" :key="item.path">
          <div class="bar-rank">{{ idx + 1 }}</div>
          <div class="bar-path" :title="item.path">{{ item.path }}</div>
          <div class="bar-track">
            <div
              class="bar-fill"
              :style="{ width: `${Math.max(6, Math.round((item.count / maxTopPathCount) * 100))}%` }"
            ></div>
          </div>
          <div class="bar-count">{{ item.count }} 次</div>
        </div>
      </div>
      <div v-else class="empty-chart">暂无接口访问记录</div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getLogDashboard } from '../../../api/log'

const loading = ref(false)
const hoverIdx = ref(null)

const overview = reactive({
  total_requests: 0,
  today_requests: 0,
  unique_ips: 0,
  total_articles: 0,
  published_articles: 0,
  total_categories: 0,
  total_tags: 0,
  blacklist_count: 0,
})

const dailyTrend = ref([])
const topPaths = ref([])
const articleStatusDist = ref([])

const kpiCards = computed(() => [
  {
    label: '累计后台请求',
    value: overview.total_requests,
    sub: `今日新增 ${overview.today_requests} 次`,
    color: '#007aff',
  },
  {
    label: '今日请求量',
    value: overview.today_requests,
    sub: `累计独立 IP ${overview.unique_ips} 个`,
    color: '#34c759',
  },
  {
    label: '文章总数',
    value: overview.total_articles,
    sub: `已发布 ${overview.published_articles} 篇`,
    color: '#5856d6',
  },
  {
    label: '分类 / 标签',
    value: `${overview.total_categories} / ${overview.total_tags}`,
    sub: '一级二级分类与标签数',
    color: '#ff9f0a',
  },
  {
    label: '黑名单记录',
    value: overview.blacklist_count,
    sub: '系统安全拦截 IP 数',
    color: '#ff3b30',
  },
])

// 折线图尺寸参数
const chartW = 540
const chartH = 220
const padL = 42
const padR = 20
const padT = 24
const padB = 28

const trendTotal = computed(() =>
  dailyTrend.value.reduce((sum, item) => sum + Number(item.count || 0), 0)
)

const maxTrendCount = computed(() => {
  const max = Math.max(...dailyTrend.value.map(i => Number(i.count || 0)), 0)
  return max <= 4 ? 4 : Math.ceil(max / 4) * 4
})

const yTicks = computed(() => {
  const ticks = []
  const plotH = chartH - padT - padB
  for (let i = 0; i <= 4; i++) {
    const val = Math.round((maxTrendCount.value / 4) * i)
    const y = chartH - padB - (plotH / 4) * i
    ticks.push({ label: val, y })
  }
  return ticks
})

const trendPoints = computed(() => {
  const list = dailyTrend.value
  if (!list.length) return []
  const plotW = chartW - padL - padR
  const plotH = chartH - padT - padB
  const stepX = list.length > 1 ? plotW / (list.length - 1) : 0
  return list.map((item, idx) => {
    const x = padL + stepX * idx
    const ratio = Number(item.count || 0) / maxTrendCount.value
    const y = chartH - padB - plotH * ratio
    return { ...item, x, y }
  })
})

const linePath = computed(() => {
  const pts = trendPoints.value
  if (!pts.length) return ''
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
})

const areaPath = computed(() => {
  const pts = trendPoints.value
  if (!pts.length) return ''
  const baseline = chartH - padB
  return `${linePath.value} L ${pts[pts.length - 1].x} ${baseline} L ${pts[0].x} ${baseline} Z`
})

// 环形图计算
const donutColors = ['#007aff', '#34c759', '#ff9f0a', '#af52de', '#ff3b30', '#5ac8fa', '#8e8e93']
const circumference = 2 * Math.PI * 62

const donutSegments = computed(() => {
  const total = articleStatusDist.value.reduce((s, item) => s + item.count, 0)
  if (total === 0) return []
  let acc = 0
  return articleStatusDist.value.map((item, idx) => {
    const ratio = item.count / total
    const dash = ratio * circumference
    const offset = -acc
    acc += dash
    return {
      label: item.label,
      count: item.count,
      percent: Math.round(ratio * 100),
      color: donutColors[idx % donutColors.length],
      dash,
      offset,
    }
  })
})

const maxTopPathCount = computed(() =>
  Math.max(...topPaths.value.map(i => Number(i.count || 0)), 1)
)

async function fetchDashboard() {
  loading.value = true
  try {
    const res = await getLogDashboard()
    if (res?.code === 200 && res.data) {
      Object.assign(overview, res.data.overview || {})
      dailyTrend.value = res.data.daily_trend || []
      topPaths.value = res.data.top_paths || []
      articleStatusDist.value = res.data.article_status_dist || []
    } else {
      ElMessage.error(res?.msg || '获取可视化统计失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取可视化统计失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchDashboard()
})
</script>

<style scoped>
.dashboard-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.title-main {
  font-size: 15px;
  font-weight: 600;
  color: var(--mac-text-primary, #1d1d1f);
}

.title-sub {
  font-size: 12.5px;
  color: var(--mac-text-secondary, #6e6e73);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 14px;
}

.kpi-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.kpi-label {
  font-size: 12.5px;
  color: var(--mac-text-secondary, #6e6e73);
  font-weight: 500;
}

.kpi-value {
  font-size: 26px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.kpi-sub {
  font-size: 12px;
  color: #8e8e93;
}

.charts-row {
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  gap: 14px;
}

@media (max-width: 960px) {
  .charts-row {
    grid-template-columns: 1fr;
  }
}

.chart-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 600;
  color: var(--mac-text-primary, #1d1d1f);
}

.card-badge {
  font-size: 12px;
  font-weight: 500;
  color: var(--mac-text-secondary, #6e6e73);
}

.svg-chart-wrap {
  width: 100%;
}

.trend-svg {
  width: 100%;
  height: auto;
  display: block;
}

.axis-label {
  font-size: 11px;
  fill: #8e8e93;
}

.point-value {
  font-size: 11px;
  font-weight: 600;
  fill: #007aff;
}

.chart-dot {
  cursor: pointer;
  transition: r 0.15s ease;
}

.donut-body {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  flex-wrap: wrap;
}

.donut-svg {
  width: 165px;
  height: 165px;
  flex-shrink: 0;
}

.donut-total {
  font-size: 22px;
  font-weight: 700;
  fill: #1d1d1f;
}

.donut-sub {
  font-size: 11.5px;
  fill: #8e8e93;
}

.donut-legend {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 130px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-name {
  color: var(--mac-text-primary, #1d1d1f);
}

.legend-val {
  margin-left: auto;
  color: var(--mac-text-secondary, #6e6e73);
  font-variant-numeric: tabular-nums;
}

.bar-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 10px;
}

.bar-row {
  display: grid;
  grid-template-columns: 24px minmax(160px, 240px) 1fr 68px;
  align-items: center;
  gap: 12px;
  font-size: 13px;
}

.bar-rank {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: rgba(0, 122, 255, 0.12);
  color: #007aff;
  font-weight: 600;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bar-path {
  color: var(--mac-text-primary, #1d1d1f);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
}

.bar-track {
  height: 10px;
  border-radius: 99px;
  background: rgba(0, 0, 0, 0.06);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(90deg, #5ac8fa, #007aff);
  transition: width 0.35s ease;
}

.bar-count {
  text-align: right;
  font-weight: 600;
  color: var(--mac-text-secondary, #6e6e73);
  font-variant-numeric: tabular-nums;
}

.empty-chart {
  padding: 40px 0;
  text-align: center;
  font-size: 13px;
  color: #8e8e93;
}
</style>
