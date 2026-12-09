<template>
  <div class="mac-page" v-loading="loading">
    <!-- 顶部栏 -->
    <div class="mac-toolbar-card">
      <div class="dashboard-title">
        <span class="title-main">文章数据可视化</span>
        <span class="title-sub">文章创作趋势、状态占比、一级/二级分类与热门标签统计</span>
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

    <!-- 第一排图表：近 7 天发文趋势 + 文章状态环形图 -->
    <div class="charts-row">
      <div class="mac-card chart-card">
        <div class="card-header">
          <span>近 7 天文章创作趋势</span>
          <span class="card-badge">近 7 天共 {{ trendTotal }} 篇</span>
        </div>

        <div class="svg-chart-wrap" v-if="dailyTrend.length">
          <svg :viewBox="`0 0 ${chartW} ${chartH}`" class="trend-svg">
            <defs>
              <linearGradient id="articleAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#5856d6" stop-opacity="0.32" />
                <stop offset="100%" stop-color="#5856d6" stop-opacity="0.02" />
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

            <path :d="areaPath" fill="url(#articleAreaGrad)" />
            <path
              :d="linePath"
              fill="none"
              stroke="#5856d6"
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
                stroke="#5856d6"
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

      <div class="mac-card chart-card">
        <div class="card-header">
          <span>文章状态分布</span>
          <span class="card-badge">总计 {{ overview.total_articles }} 篇</span>
        </div>

        <div class="donut-body" v-if="donutSegments.length">
          <svg viewBox="0 0 180 180" class="donut-svg">
            <circle cx="90" cy="90" r="62" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="22" />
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
            <text x="90" y="106" text-anchor="middle" class="donut-sub">文章总数</text>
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

    <!-- 第二排图表：分类文章数 TOP 8 + 热门标签 TOP 10 -->
    <div class="charts-row equal">
      <div class="mac-card chart-card">
        <div class="card-header">
          <span>分类文章分布 TOP 8</span>
          <span class="card-badge">含一级 / 二级分类</span>
        </div>

        <div v-if="categoryDist.length" class="bar-list">
          <div class="bar-row" v-for="(item, idx) in categoryDist" :key="item.id">
            <div class="bar-rank">{{ idx + 1 }}</div>
            <div class="bar-name" :title="item.label">
              <el-tag :type="item.level === 1 ? 'primary' : 'success'" size="small" style="margin-right: 6px">
                {{ item.level === 1 ? '一级' : '二级' }}
              </el-tag>
              <span>{{ item.label }}</span>
            </div>
            <div class="bar-track">
              <div
                class="bar-fill purple"
                :style="{ width: `${item.count > 0 ? Math.max(8, Math.round((item.count / maxCategoryCount) * 100)) : 0}%` }"
              ></div>
            </div>
            <div class="bar-count">{{ item.count }} 篇</div>
          </div>
        </div>
        <div v-else class="empty-chart">暂无分类数据</div>
      </div>

      <div class="mac-card chart-card">
        <div class="card-header">
          <span>热门标签关联 TOP 10</span>
          <span class="card-badge">共 {{ overview.total_tags }} 个标签</span>
        </div>

        <div v-if="tagDist.length" class="tag-cloud">
          <div class="tag-pill" v-for="tag in tagDist" :key="tag.id">
            <span class="tag-color-dot" :style="{ background: tag.color }"></span>
            <span class="tag-pill-name">{{ tag.name }}</span>
            <span class="tag-pill-count">{{ tag.count }} 篇</span>
          </div>
        </div>
        <div v-else class="empty-chart">暂无标签数据</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getArticleStats } from '../../../api/log'

const loading = ref(false)
const hoverIdx = ref(null)

const overview = reactive({
  total_articles: 0,
  published_articles: 0,
  draft_articles: 0,
  secret_articles: 0,
  level1_categories: 0,
  level2_categories: 0,
  total_tags: 0,
  total_likes: 0,
  total_views: 0,
})

const dailyTrend = ref([])
const statusDist = ref([])
const categoryDist = ref([])
const tagDist = ref([])

const kpiCards = computed(() => [
  {
    label: '文章总数',
    value: overview.total_articles,
    sub: `已发布 ${overview.published_articles} 篇`,
    color: '#5856d6',
  },
  {
    label: '草稿箱',
    value: overview.draft_articles,
    sub: '待编辑完善的草稿',
    color: '#ff9f0a',
  },
  {
    label: '加密文章',
    value: overview.secret_articles,
    sub: '设置了访问密码的文章',
    color: '#ff3b30',
  },
  {
    label: '一级 / 二级分类',
    value: `${overview.level1_categories} / ${overview.level2_categories}`,
    sub: `共 ${overview.level1_categories + overview.level2_categories} 个分类`,
    color: '#007aff',
  },
  {
    label: '文章标签',
    value: overview.total_tags,
    sub: '支持多对多文章聚合',
    color: '#34c759',
  },
  {
    label: '总点赞 / 阅读',
    value: `${overview.total_likes} / ${overview.total_views}`,
    sub: '全站文章累计互动量',
    color: '#ff2d55',
  },
])

const chartW = 540
const chartH = 210
const padL = 40
const padR = 20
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

const donutColors = ['#5856d6', '#34c759', '#ff9f0a', '#007aff', '#ff3b30', '#af52de', '#8e8e93']
const circumference = 2 * Math.PI * 62

const donutSegments = computed(() => {
  const total = statusDist.value.reduce((s, item) => s + item.count, 0)
  if (total === 0) return []
  let acc = 0
  return statusDist.value.map((item, idx) => {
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

const maxCategoryCount = computed(() =>
  Math.max(...categoryDist.value.map(i => Number(i.count || 0)), 1)
)

async function fetchStats() {
  loading.value = true
  try {
    const res = await getArticleStats()
    if (res?.code === 200 && res.data) {
      Object.assign(overview, res.data.overview || {})
      dailyTrend.value = res.data.daily_trend || []
      statusDist.value = res.data.status_dist || []
      categoryDist.value = res.data.category_dist || []
      tagDist.value = res.data.tag_dist || []
    } else {
      ElMessage.error(res?.msg || '获取文章数据统计失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取文章数据统计失败')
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
  grid-template-columns: 1.4fr 1fr;
  gap: 14px;
}

.charts-row.equal {
  grid-template-columns: 1.2fr 1fr;
}

@media (max-width: 960px) {
  .charts-row,
  .charts-row.equal {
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
  fill: #5856d6;
}

.chart-dot {
  cursor: pointer;
}

.donut-body {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  flex-wrap: wrap;
}

.donut-svg {
  width: 160px;
  height: 160px;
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

.legend-val {
  margin-left: auto;
  color: var(--mac-text-secondary, #6e6e73);
  font-variant-numeric: tabular-nums;
}

.bar-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bar-row {
  display: grid;
  grid-template-columns: 24px minmax(130px, 190px) 1fr 56px;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.bar-rank {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: rgba(88, 86, 214, 0.12);
  color: #5856d6;
  font-weight: 600;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bar-name {
  display: flex;
  align-items: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar-track {
  height: 10px;
  border-radius: 99px;
  background: rgba(0, 0, 0, 0.06);
  overflow: hidden;
}

.bar-fill.purple {
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(90deg, #af52de, #5856d6);
  transition: width 0.35s ease;
}

.bar-count {
  text-align: right;
  font-weight: 600;
  color: var(--mac-text-secondary, #6e6e73);
  font-variant-numeric: tabular-nums;
}

.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.tag-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border-radius: 10px;
  background: rgba(242, 242, 247, 0.85);
  border: 1px solid rgba(0, 0, 0, 0.05);
  font-size: 13px;
}

.tag-color-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.tag-pill-name {
  font-weight: 500;
  color: var(--mac-text-primary, #1d1d1f);
}

.tag-pill-count {
  font-size: 12px;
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
