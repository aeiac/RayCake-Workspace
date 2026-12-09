<template>
  <div class="wb-stack">
    <!-- 顶部问候与今日进度卡 -->
    <div class="wb-card hero-card">
      <div class="hero-top">
        <div>
          <div class="hero-date">{{ todayLabel }}</div>
          <h2 class="hero-title">{{ greeting }}，今天先完成最重要的三件事。</h2>
        </div>
        <div class="hero-right">
          <div class="hero-metric">
            <span class="metric-num">{{ keyDoneCount }}/{{ keyTodos.length || 3 }}</span>
            <span class="metric-label">关键任务</span>
          </div>
          <div class="hero-metric">
            <span class="metric-num">{{ healthTodayWater }} / {{ healthTargetWater }}</span>
            <span class="metric-label">今日饮水 (ml)</span>
          </div>
        </div>
      </div>

      <div class="hero-tip">
        <span class="tip-tag">今日建议</span>
        <span>优先推进关键任务，每专注 25 分钟休息 5 分钟；晚上留 10 分钟写今日复盘。</span>
      </div>
    </div>

    <!-- 第一排：三项关键任务 + 当前专注计时 -->
    <div class="wb-grid-2">
      <div class="wb-card">
        <div class="card-head">
          <div>
            <div class="card-kicker">今日核心</div>
            <div class="card-title">三项关键任务</div>
          </div>
          <button type="button" class="link-btn" @click="$emit('navigate', 'todo')">查看全部</button>
        </div>

        <div class="todo-mini-list" v-if="keyTodos.length">
          <div
            v-for="item in keyTodos"
            :key="item.id"
            class="todo-mini-item"
            :class="{ done: item.done }"
            @click="$emit('toggle-todo', item.id)"
          >
            <span class="check-circle" :class="{ checked: item.done }">
              <span v-if="item.done">✓</span>
            </span>
            <div class="todo-mini-text">
              <div class="todo-mini-title">{{ item.title }}</div>
              <div class="todo-mini-sub">
                {{ item.tag || '核心任务' }} · 预计 {{ item.minutes || 30 }} 分钟
              </div>
            </div>
          </div>
        </div>
        <div v-else class="empty-tip">暂无关键任务，点击右上角「+ 快速新增」添加</div>

        <div class="card-foot">已完成 {{ keyDoneCount }} / {{ keyTodos.length }} 项</div>
      </div>

      <div class="wb-card focus-card">
        <div class="card-head">
          <div>
            <div class="card-kicker">专注计时</div>
            <div class="card-title">当前与下一项</div>
          </div>
          <span class="pill-badge">{{ focusRunning ? '专注中' : '就绪' }}</span>
        </div>

        <div class="focus-current">
          <div class="focus-time-range">{{ nextScheduleText }}</div>
          <div class="focus-task-name">
            {{ activeTaskTitle }}
          </div>
          <div class="focus-clock">{{ formattedTimer }}</div>
          <div class="focus-btns">
            <button type="button" class="dark-btn" @click="toggleTimer">
              {{ focusRunning ? '暂停计时' : '开始专注 (25分)' }}
            </button>
            <button type="button" class="ghost-btn" @click="resetTimer">重置</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 第二排：目标与里程碑 + 博客/工作站实时状态（复用现有项目数据） -->
    <div class="wb-grid-2">
      <div class="wb-card">
        <div class="card-head">
          <div>
            <div class="card-kicker">长期主线</div>
            <div class="card-title">目标与下一里程碑</div>
          </div>
          <button type="button" class="link-btn" @click="$emit('navigate', 'goal')">规划中心</button>
        </div>

        <div class="goal-mini-grid" v-if="goals.length">
          <div class="goal-mini-item" v-for="g in goals.slice(0, 3)" :key="g.id">
            <div class="goal-mini-title">{{ g.title }}</div>
            <div class="goal-mini-desc">{{ g.milestone || '持续推进中' }}</div>
            <div class="goal-mini-progress">
              <div class="progress-track">
                <div class="progress-fill" :style="{ width: `${g.progress || 0}%` }"></div>
              </div>
              <span class="progress-val">{{ g.progress || 0 }}%</span>
            </div>
          </div>
        </div>
        <div v-else class="empty-tip">还没有设定长期目标</div>
      </div>

      <div class="wb-card">
        <div class="card-head">
          <div>
            <div class="card-kicker">个人工作站联动</div>
            <div class="card-title">内容与系统进展</div>
          </div>
          <span class="pill-badge">实时同步</span>
        </div>

        <div class="station-grid">
          <div class="station-box">
            <div class="station-num">{{ summary.articles_total }}</div>
            <div class="station-label">博客文章（已发布 {{ summary.articles_published }}）</div>
          </div>
          <div class="station-box">
            <div class="station-num">{{ summary.worklogs_total }}</div>
            <div class="station-label">Markdown 工作日志</div>
          </div>
          <div class="station-box">
            <div class="station-num">{{ summary.guestbook_pending }}</div>
            <div class="station-label">待审核留言</div>
          </div>
        </div>

        <div v-if="summary.recent_worklogs?.length" class="recent-wl">
          <div class="recent-wl-label">最近更新的 Markdown 文档</div>
          <div class="recent-wl-item" v-for="wl in summary.recent_worklogs.slice(0, 2)" :key="wl.id">
            <span>{{ wl.title }}</span>
            <span class="recent-wl-time">{{ String(wl.updated_at || '').slice(5, 16) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 第三排：健康饮水快捷打卡 + 今日复盘入口 -->
    <div class="wb-grid-2">
      <div class="wb-card">
        <div class="card-head">
          <div>
            <div class="card-kicker">健康</div>
            <div class="card-title">今日饮水与运动</div>
          </div>
          <span class="pill-badge">{{ healthTodayWater }} / {{ healthTargetWater }} ml</span>
        </div>

        <div class="water-quick-row">
          <button
            v-for="ml in [100, 200, 300, 500]"
            :key="ml"
            type="button"
            class="water-chip"
            @click="$emit('add-water', ml)"
          >
            +{{ ml }} ml
          </button>
        </div>
        <div class="card-foot">
          今日运动：{{ healthTodayExerciseMinutes }} 分钟
          <button type="button" class="link-btn" style="margin-left: 10px" @click="$emit('navigate', 'health')">
            进入健康面板 →
          </button>
        </div>
      </div>

      <div class="wb-card review-entry-card">
        <div class="card-head">
          <div>
            <div class="card-kicker">每日沉淀</div>
            <div class="card-title">晚上留 10 分钟复盘</div>
          </div>
          <span class="pill-badge">22:30</span>
        </div>
        <p class="review-entry-desc">
          核对今日关键成果，记录阻碍与状态打分，并明确明天最重要的一件事。支持一键同步为 Markdown 工作日志。
        </p>
        <div style="margin-top: 10px">
          <button type="button" class="dark-btn" @click="$emit('navigate', 'review')">
            进入今日复盘
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  todos: { type: Array, default: () => [] },
  schedule: { type: Array, default: () => [] },
  goals: { type: Array, default: () => [] },
  health: { type: Object, default: () => ({}) },
  summary: { type: Object, default: () => ({}) },
})

defineEmits(['navigate', 'toggle-todo', 'add-water'])

const todayKey = new Date().toISOString().slice(0, 10)

const todayLabel = computed(() => {
  const d = new Date()
  const weeks = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return `${d.getMonth() + 1}月${d.getDate()}日 · ${weeks[d.getDay()]}`
})

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return '早上好'
  if (h < 18) return '下午好'
  return '晚上好'
})

const keyTodos = computed(() => {
  const keys = props.todos.filter(t => t.isKey)
  return (keys.length ? keys : props.todos).slice(0, 3)
})

const keyDoneCount = computed(() => keyTodos.value.filter(t => t.done).length)

const activeTaskTitle = computed(() => {
  const pending = keyTodos.value.find(t => !t.done) || props.todos.find(t => !t.done)
  return pending ? pending.title : '所有待办已完成，可以自由安排深度学习'
})

const nextScheduleText = computed(() => {
  const item = props.schedule[0]
  return item ? `${item.start} - ${item.end} · ${item.title}` : '25 分钟番茄专注时段'
})

const healthTargetWater = computed(() => Number(props.health?.waterTarget || 2000))
const healthTodayWater = computed(() => {
  const logs = props.health?.logs || []
  return logs
    .filter(l => l.date === todayKey && l.type === 'water')
    .reduce((sum, l) => sum + Number(l.amount || 0), 0)
})

const healthTodayExerciseMinutes = computed(() => {
  const logs = props.health?.logs || []
  return logs
    .filter(l => l.date === todayKey && l.type === 'exercise')
    .reduce((sum, l) => sum + Number(l.minutes || 0), 0)
})

// 番茄专注计时器
const remainSeconds = ref(25 * 60)
const focusRunning = ref(false)
let focusTimer = null

const formattedTimer = computed(() => {
  const m = String(Math.floor(remainSeconds.value / 60)).padStart(2, '0')
  const s = String(remainSeconds.value % 60).padStart(2, '0')
  return `${m}:${s}`
})

function toggleTimer() {
  if (focusRunning.value) {
    clearInterval(focusTimer)
    focusRunning.value = false
  } else {
    focusRunning.value = true
    focusTimer = setInterval(() => {
      if (remainSeconds.value > 0) {
        remainSeconds.value--
      } else {
        clearInterval(focusTimer)
        focusRunning.value = false
        ElMessage.success('完成一个 25 分钟专注周期！休息一下吧')
      }
    }, 1000)
  }
}

function resetTimer() {
  clearInterval(focusTimer)
  focusRunning.value = false
  remainSeconds.value = 25 * 60
}

onBeforeUnmount(() => {
  clearInterval(focusTimer)
})
</script>

<style scoped>
.wb-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.wb-card {
  background: #ffffff;
  border-radius: 14px;
  padding: 18px 20px;
  border: 1px solid #eceef2;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

.hero-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}

.hero-date {
  font-size: 12.5px;
  color: #86868b;
}

.hero-title {
  margin: 6px 0 0;
  font-size: 22px;
  font-weight: 700;
  color: #111113;
  letter-spacing: -0.02em;
}

.hero-right {
  display: flex;
  gap: 20px;
}

.hero-metric {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.metric-num {
  font-size: 18px;
  font-weight: 700;
  color: #111113;
  font-variant-numeric: tabular-nums;
}

.metric-label {
  font-size: 12px;
  color: #86868b;
}

.hero-tip {
  margin-top: 14px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #f5f6f8;
  font-size: 13px;
  color: #3a3a3c;
  display: flex;
  align-items: center;
  gap: 8px;
}

.tip-tag {
  padding: 2px 7px;
  border-radius: 5px;
  background: #111113;
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
}

.wb-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

@media (max-width: 860px) {
  .wb-grid-2 {
    grid-template-columns: 1fr;
  }
}

.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 14px;
}

.card-kicker {
  font-size: 11.5px;
  color: #86868b;
}

.card-title {
  font-size: 16px;
  font-weight: 700;
  color: #111113;
  margin-top: 2px;
}

.link-btn {
  border: none;
  background: transparent;
  color: #6e6e73;
  font-size: 12.5px;
  cursor: pointer;
}

.link-btn:hover {
  color: #111113;
}

.pill-badge {
  padding: 3px 9px;
  border-radius: 99px;
  background: #f2f3f5;
  color: #3a3a3c;
  font-size: 11.5px;
  font-weight: 600;
}

.todo-mini-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.todo-mini-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8f9fb;
  cursor: pointer;
  transition: background 0.15s ease;
}

.todo-mini-item:hover {
  background: #f0f2f5;
}

.todo-mini-item.done .todo-mini-title {
  text-decoration: line-through;
  color: #8e8e93;
}

.check-circle {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 1.5px solid #c7c7cc;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  flex-shrink: 0;
  margin-top: 2px;
}

.check-circle.checked {
  background: #111113;
  border-color: #111113;
  color: #ffffff;
}

.todo-mini-title {
  font-size: 13.5px;
  font-weight: 600;
  color: #1d1d1f;
}

.todo-mini-sub {
  font-size: 12px;
  color: #86868b;
  margin-top: 2px;
}

.card-foot {
  margin-top: 12px;
  font-size: 12px;
  color: #86868b;
}

.focus-current {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.focus-time-range {
  font-size: 12px;
  color: #86868b;
}

.focus-task-name {
  font-size: 15px;
  font-weight: 600;
  color: #111113;
}

.focus-clock {
  font-size: 36px;
  font-weight: 700;
  color: #111113;
  font-variant-numeric: tabular-nums;
  margin: 4px 0;
}

.focus-btns {
  display: flex;
  gap: 8px;
}

.dark-btn {
  padding: 8px 16px;
  border: none;
  border-radius: 9px;
  background: #111113;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.dark-btn:hover {
  background: #2c2c2e;
}

.ghost-btn {
  padding: 8px 14px;
  border: 1px solid #d1d5db;
  border-radius: 9px;
  background: #ffffff;
  color: #3a3a3c;
  font-size: 13px;
  cursor: pointer;
}

.goal-mini-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.goal-mini-item {
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8f9fb;
}

.goal-mini-title {
  font-size: 13.5px;
  font-weight: 600;
  color: #111113;
}

.goal-mini-desc {
  font-size: 12px;
  color: #86868b;
  margin: 3px 0 8px;
}

.goal-mini-progress {
  display: flex;
  align-items: center;
  gap: 10px;
}

.progress-track {
  flex: 1;
  height: 6px;
  border-radius: 99px;
  background: #e5e7eb;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 99px;
  background: #111113;
}

.progress-val {
  font-size: 12px;
  font-weight: 600;
  color: #111113;
  font-variant-numeric: tabular-nums;
}

.station-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.station-box {
  padding: 12px;
  border-radius: 10px;
  background: #f8f9fb;
}

.station-num {
  font-size: 22px;
  font-weight: 700;
  color: #111113;
  font-variant-numeric: tabular-nums;
}

.station-label {
  margin-top: 4px;
  font-size: 11.5px;
  color: #86868b;
}

.recent-wl {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #f0f2f5;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.recent-wl-label {
  font-size: 11.5px;
  color: #86868b;
}

.recent-wl-item {
  display: flex;
  justify-content: space-between;
  font-size: 12.5px;
  color: #1d1d1f;
}

.recent-wl-time {
  color: #8e8e93;
  font-variant-numeric: tabular-nums;
}

.water-quick-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.water-chip {
  flex: 1;
  min-width: 72px;
  padding: 10px 8px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  background: #f8f9fb;
  color: #111113;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s ease;
}

.water-chip:hover {
  background: #111113;
  color: #ffffff;
  border-color: #111113;
}

.review-entry-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #6e6e73;
}

.empty-tip {
  padding: 20px 0;
  text-align: center;
  font-size: 13px;
  color: #8e8e93;
}
</style>
