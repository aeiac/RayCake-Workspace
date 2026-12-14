<template>
  <div class="mac-page" v-loading="loading">
    <!-- 顶部栏 -->
    <div class="mac-toolbar-card">
      <div class="dashboard-title">
        <span class="title-main">系统运行与安全可视化</span>
        <span class="title-sub">接口请求趋势、高频接口监控与来源 IP 分布</span>
      </div>
      <div class="mac-toolbar-group">
        <el-button type="primary" :loading="loading" @click="fetchStats">刷新数据</el-button>
      </div>
    </div>

    <!-- KPI 卡片 -->
    <div class="kpi-grid">
      <div class="mac-card kpi-card" v-for="card in kpiCards" :key="card.label">
        <div class="kpi-label">{{ card.label }}</div>
        <div class="kpi-value" :style="{ color: card.color }">{{ card.value }}</div>
        <div class="kpi-sub">{{ card.sub }}</div>
      </div>
    </div>

    <!-- 全球访问 IP 定位世界地图 -->
    <WorldIpMap :points="ipGeoPoints" />

    <!-- 近 7 天系统请求趋势 -->
    <div class="mac-card chart-card">
      <div class="card-header">
        <span>近 7 天系统接口请求趋势</span>
        <span class="card-badge">近 7 天累计 {{ trendTotal }} 次</span>
      </div>

      <div class="svg-chart-wrap" v-if="dailyTrend.length">
        <svg :viewBox="`0 0 ${chartW} ${chartH}`" class="trend-svg">
          <defs>
            <linearGradient id="sysAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#007aff" stop-opacity="0.32" />
              <stop offset="100%" stop-color="#007aff" stop-opacity="0.02" />
            </linearGradient>
          </defs>

          <g v-for="tick in yTicks" :key="tick.y">
            <line
              :x1="padL"
              :y1="tick.y"
              :x2="chartW - padR"
              :y2="tick.y"
              stroke="rgba(0,0,0,0.06)"
              stroke-dasharray="4 3"
            />
            <text :x="padL - 8" :y="tick.y + 4" text-anchor="end" class="axis-label">
              {{ tick.label }}
            </text>
          </g>

          <path :d="areaPath" fill="url(#sysAreaGrad)" />
          <path
            :d="linePath"
            fill="none"
            stroke="#007aff"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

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
            <text :x="pt.x" :y="chartH - 8" text-anchor="middle" class="axis-label">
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

    <!-- 下半部分：高频接口 TOP 8 + 高频来源 IP TOP 8 -->
    <div class="charts-row">
      <div class="mac-card chart-card">
        <div class="card-header">
          <span>高频访问接口 TOP 8</span>
          <span class="card-badge">累计调用次数</span>
        </div>

        <div v-if="topPaths.length" class="bar-list">
          <div class="bar-row" v-for="(item, idx) in topPaths" :key="item.path">
            <div class="bar-rank">{{ idx + 1 }}</div>
            <div class="bar-path" :title="item.path">{{ item.path }}</div>
            <div class="bar-track">
              <div
                class="bar-fill blue"
                :style="{ width: `${Math.max(8, Math.round((item.count / maxPathCount) * 100))}%` }"
              ></div>
            </div>
            <div class="bar-count">{{ item.count }} 次</div>
          </div>
        </div>
        <div v-else class="empty-chart">暂无接口访问记录</div>
      </div>

      <div class="mac-card chart-card">
        <div class="card-header">
          <span>高频来源 IP TOP 8</span>
          <span class="card-badge">异常频次排查</span>
        </div>

        <div v-if="topIps.length" class="bar-list">
          <div class="bar-row ip-row" v-for="(item, idx) in topIps" :key="item.ip">
            <div class="bar-rank green-rank">{{ idx + 1 }}</div>
            <div class="bar-path" :title="item.ip">{{ item.ip }}</div>
            <div class="bar-track">
              <div
                class="bar-fill green"
                :style="{ width: `${Math.max(8, Math.round((item.count / maxIpCount) * 100))}%` }"
              ></div>
            </div>
            <div class="bar-count">{{ item.count }} 次</div>
          </div>
        </div>
        <div v-else class="empty-chart">暂无来源 IP 记录</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getSystemStats } from '../../../api/log'
import WorldIpMap from './WorldIpMap.vue'

const loading = ref(false)
const hoverIdx = ref(null)

const overview = reactive({
  total_requests: 0,
  today_requests: 0,
  unique_ips: 0,
  blacklist_count: 0,
  admin_count: 0,
  dock_menu_count: 0,
})

const dailyTrend = ref([])
const topPaths = ref([])
const topIps = ref([])
const ipGeoPoints = ref([])

const kpiCards = computed(() => [
  {
    label: '累计请求量',
    value: overview.total_requests,
    sub: '全部后台接口访问',
    color: '#007aff',
  },
  {
    label: '今日请求量',
    value: overview.today_requests,
    sub: '当日接口调用总计',
    color: '#34c759',
  },
  {
    label: '独立来源 IP',
    value: overview.unique_ips,
    sub: '去重后的访问 IP 数',
    color: '#5856d6',
  },
  {
    label: '黑名单拦截',
    value: overview.blacklist_count,
    sub: '已配置封禁 IP 记录',
    color: '#ff3b30',
  },
  {
    label: '管理员 / Dock 菜单',
    value: `${overview.admin_count} / ${overview.dock_menu_count}`,
    sub: '后台账号与启用菜单数',
    color: '#ff9f0a',
  },
])

const chartW = 760
const chartH = 210
const padL = 44
const padR = 24
const padT = 24
const padB = 28

const trendTotal = computed(() =>
  dailyTrend.value.reduce((s, item) => s + Number(item.count || 0), 0)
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
  return list.map((item, idx) => ({
    ...item,
    x: padL + stepX * idx,
    y: chartH - padB - plotH * (Number(item.count || 0) / maxTrendCount.value),
  }))
})

const linePath = computed(() =>
  trendPoints.value.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
)

const areaPath = computed(() => {
  const pts = trendPoints.value
  if (!pts.length) return ''
  const baseline = chartH - padB
  return `${linePath.value} L ${pts[pts.length - 1].x} ${baseline} L ${pts[0].x} ${baseline} Z`
})

const maxPathCount = computed(() =>
  Math.max(...topPaths.value.map(i => Number(i.count || 0)), 1)
)

const maxIpCount = computed(() =>
  Math.max(...topIps.value.map(i => Number(i.count || 0)), 1)
)

async function fetchStats() {
  loading.value = true
  try {
    const res = await getSystemStats()
    if (res?.code === 200 && res.data) {
      Object.assign(overview, res.data.overview || {})
      dailyTrend.value = res.data.daily_trend || []
      topPaths.value = res.data.top_paths || []
      topIps.value = res.data.top_ips || []
      ipGeoPoints.value = res.data.ip_geo_points || []
    } else {
      ElMessage.error(res?.msg || '获取系统统计失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取系统统计失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchStats()
})
</script>

<style scoped>
.dashboard-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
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
  grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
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
  grid-template-columns: 1.25fr 1fr;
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
}

.bar-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bar-row {
  display: grid;
  grid-template-columns: 24px minmax(140px, 210px) 1fr 62px;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.bar-row.ip-row {
  grid-template-columns: 24px 125px 1fr 62px;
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

.bar-rank.green-rank {
  background: rgba(52, 199, 89, 0.14);
  color: #248a3d;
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

.bar-fill.blue {
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(90deg, #5ac8fa, #007aff);
  transition: width 0.35s ease;
}

.bar-fill.green {
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(90deg, #30d158, #248a3d);
  transition: width 0.35s ease;
}

.bar-count {
  text-align: right;
  font-weight: 600;
  color: var(--mac-text-secondary, #6e6e73);
  font-variant-numeric: tabular-nums;
}

.empty-chart {
  padding: 36px 0;
  text-align: center;
  font-size: 13px;
  color: #8e8e93;
}
</style>
