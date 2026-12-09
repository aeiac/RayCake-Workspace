<template>
  <div class="workbench-app">
    <!-- 左侧极简分组导航栏（复刻视频结构） -->
    <aside class="wb-sidebar">
      <div class="wb-brand">
        <div class="brand-title">个人成长工作台</div>
        <div class="brand-sub">Work · Blog · Life</div>
      </div>

      <div class="nav-groups">
        <div class="nav-group" v-for="group in navGroups" :key="group.title">
          <div class="nav-group-title">{{ group.title }}</div>
          <div
            v-for="item in group.items"
            :key="item.key"
            class="nav-item"
            :class="{ active: activeTab === item.key }"
            @click="activeTab = item.key"
          >
            <span class="nav-label">{{ item.label }}</span>
            <span v-if="item.badge !== undefined" class="nav-badge">{{ item.badge }}</span>
          </div>
        </div>
      </div>
    </aside>

    <!-- 右侧主画布 -->
    <section class="wb-content-wrap">
      <!-- 顶部栏 -->
      <header class="wb-topbar">
        <div class="topbar-date">{{ topDateText }}</div>
        <div class="topbar-right">
          <button type="button" class="quick-add-btn" @click="quickAddVisible = true">
            + 快速新增
          </button>
        </div>
      </header>

      <!-- 主内容滚动区 -->
      <main class="wb-main" v-loading="loading">
        <OverviewPanel
          v-if="activeTab === 'overview'"
          :todos="state.todos"
          :schedule="state.schedule"
          :goals="state.goals"
          :health="state.health"
          :summary="projectSummary"
          @navigate="(tab) => activeTab = tab"
          @toggle-todo="toggleTodo"
          @add-water="addWater"
        />

        <TodoPanel
          v-else-if="activeTab === 'todo'"
          :todos="state.todos"
          @add-todo="addTodo"
          @toggle-todo="toggleTodo"
          @delete-todo="deleteTodo"
        />

        <CalendarPanel
          v-else-if="activeTab === 'calendar'"
          :schedule="state.schedule"
          @add-event="addEvent"
          @delete-event="deleteEvent"
        />

        <GoalPanel
          v-else-if="activeTab === 'goal'"
          :goals="state.goals"
          @add-goal="addGoal"
          @update-goal-progress="updateGoalProgress"
          @delete-goal="deleteGoal"
        />

        <ResourcePanel
          v-else-if="activeTab === 'resource'"
          :resources="state.resources"
          @add-resource="addResource"
          @delete-resource="deleteResource"
        />

        <HealthPanel
          v-else-if="activeTab === 'health'"
          :health="state.health"
          @add-water="addWater"
          @add-exercise="addExercise"
        />

        <ReviewPanel
          v-else-if="activeTab === 'review'"
          :reviews="state.reviews"
          @save-review="saveReview"
        />
      </main>
    </section>

    <!-- 顶部「+ 快速新增」弹窗 -->
    <el-dialog
      v-model="quickAddVisible"
      title="快速新增待办"
      width="430px"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="80px">
        <el-form-item label="任务标题">
          <el-input v-model="quickForm.title" placeholder="输入今天要完成的事..." maxlength="120" />
        </el-form-item>
        <el-form-item label="标签">
          <el-input v-model="quickForm.tag" placeholder="如：开发 / 写作 / 学习" maxlength="30" />
        </el-form-item>
        <el-form-item label="关键任务">
          <el-switch v-model="quickForm.isKey" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="quickAddVisible = false">取消</el-button>
        <el-button type="primary" @click="submitQuickAdd">添加</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  loadWorkbench,
  saveWorkbenchModule,
  readLocalWorkbench,
  writeLocalWorkbench,
} from '../../api/workbench'
import OverviewPanel from './components/OverviewPanel.vue'
import TodoPanel from './components/TodoPanel.vue'
import CalendarPanel from './components/CalendarPanel.vue'
import GoalPanel from './components/GoalPanel.vue'
import ResourcePanel from './components/ResourcePanel.vue'
import HealthPanel from './components/HealthPanel.vue'
import ReviewPanel from './components/ReviewPanel.vue'

const activeTab = ref('overview')
const loading = ref(false)
const quickAddVisible = ref(false)
const quickForm = reactive({
  title: '',
  tag: '核心',
  isKey: true,
})

const projectSummary = reactive({
  articles_total: 0,
  articles_published: 0,
  worklogs_total: 0,
  guestbook_pending: 0,
  recent_worklogs: [],
})

const state = reactive({
  todos: [
    { id: 1, title: '完善个人工作站核心功能', tag: '开发', minutes: 60, isKey: true, done: false },
    { id: 2, title: '整理一篇技术博客文章', tag: '写作', minutes: 45, isKey: true, done: false },
    { id: 3, title: '处理留言板待审核内容', tag: '运营', minutes: 15, isKey: true, done: false },
  ],
  schedule: [
    { id: 1, day: 1, title: '项目架构与接口开发', start: '09:30', end: '11:30', color: '#eef4ff', accent: '#007aff' },
    { id: 2, day: 3, title: '技术博客写作与整理', start: '14:30', end: '16:00', color: '#edfaf1', accent: '#28cd41' },
  ],
  goals: [
    { id: 1, title: '个人工作站 2.0 上线', category: '项目', milestone: '前后端联调与生产部署', progress: 65 },
    { id: 2, title: '全年输出 30 篇高质量技术文章', category: '写作', milestone: '保持每周至少 1 篇更新', progress: 30 },
  ],
  resources: [],
  health: {
    waterTarget: 2000,
    logs: [],
  },
  reviews: {},
})

const topDateText = computed(() => {
  const d = new Date()
  const weeks = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${weeks[d.getDay()]}`
})

const pendingTodoCount = computed(() => state.todos.filter(t => !t.done).length)

const navGroups = computed(() => [
  {
    title: '总览与计划',
    items: [
      { key: 'overview', label: '今日总览' },
      { key: 'todo', label: '今日待办', badge: pendingTodoCount.value },
      { key: 'calendar', label: '周日历' },
      { key: 'goal', label: '目标与规划', badge: state.goals.length },
    ],
  },
  {
    title: '知识与资料',
    items: [
      { key: 'resource', label: '统一资料库', badge: state.resources.length },
    ],
  },
  {
    title: '健康与复盘',
    items: [
      { key: 'health', label: '运动健康' },
      { key: 'review', label: '今日复盘' },
    ],
  },
])

async function persistModule(moduleKey) {
  writeLocalWorkbench({
    todos: state.todos,
    schedule: state.schedule,
    goals: state.goals,
    resources: state.resources,
    health: state.health,
    reviews: state.reviews,
  })
  try {
    await saveWorkbenchModule(moduleKey, state[moduleKey])
  } catch {
    // 后端未执行 migrate 时静默保留本地持久化
  }
}

async function initWorkbench() {
  loading.value = true
  // 先读取本地缓存保证首屏无闪烁
  const local = readLocalWorkbench()
  for (const key of ['todos', 'schedule', 'goals', 'resources', 'health', 'reviews']) {
    if (local[key] !== undefined) {
      state[key] = local[key]
    }
  }

  try {
    const res = await loadWorkbench()
    if (res?.code === 200 && res.data) {
      const remoteModules = res.data.modules || {}
      for (const key of ['todos', 'schedule', 'goals', 'resources', 'health', 'reviews']) {
        if (remoteModules[key] !== undefined) {
          state[key] = remoteModules[key]
        }
      }
      if (res.data.summary) {
        Object.assign(projectSummary, res.data.summary)
      }
    }
  } catch (error) {
    console.error('加载工作台远端数据失败，已使用本地数据:', error)
  } finally {
    loading.value = false
  }
}

// 待办操作
function addTodo(item) {
  state.todos = [item, ...state.todos]
  persistModule('todos')
  ElMessage.success('已添加待办')
}

function toggleTodo(id) {
  state.todos = state.todos.map(t => (t.id === id ? { ...t, done: !t.done } : t))
  persistModule('todos')
}

function deleteTodo(id) {
  state.todos = state.todos.filter(t => t.id !== id)
  persistModule('todos')
}

function submitQuickAdd() {
  if (!quickForm.title.trim()) {
    ElMessage.warning('请输入任务标题')
    return
  }
  addTodo({
    id: Date.now(),
    title: quickForm.title.trim(),
    tag: quickForm.tag.trim() || '核心',
    minutes: 30,
    isKey: Boolean(quickForm.isKey),
    done: false,
  })
  quickForm.title = ''
  quickAddVisible.value = false
}

// 日程操作
function addEvent(ev) {
  state.schedule = [...state.schedule, ev]
  persistModule('schedule')
  ElMessage.success('已添加日程')
}

function deleteEvent(id) {
  state.schedule = state.schedule.filter(e => e.id !== id)
  persistModule('schedule')
}

// 目标操作
function addGoal(goal) {
  state.goals = [goal, ...state.goals]
  persistModule('goals')
  ElMessage.success('已创建目标')
}

function updateGoalProgress(id, progress) {
  state.goals = state.goals.map(g => (g.id === id ? { ...g, progress: Number(progress) } : g))
  persistModule('goals')
}

function deleteGoal(id) {
  state.goals = state.goals.filter(g => g.id !== id)
  persistModule('goals')
}

// 资料库操作
function addResource(item) {
  state.resources = [item, ...state.resources]
  persistModule('resources')
  ElMessage.success('已保存资料')
}

function deleteResource(id) {
  state.resources = state.resources.filter(r => r.id !== id)
  persistModule('resources')
}

// 健康操作
function addWater(ml) {
  const now = new Date()
  const record = {
    id: Date.now(),
    type: 'water',
    amount: ml,
    date: now.toISOString().slice(0, 10),
    time: now.toTimeString().slice(0, 5),
  }
  state.health = {
    waterTarget: state.health?.waterTarget || 2000,
    logs: [record, ...(state.health?.logs || [])],
  }
  persistModule('health')
  ElMessage.success(`已打卡饮水 +${ml} ml`)
}

function addExercise({ exerciseType, minutes }) {
  const now = new Date()
  const record = {
    id: Date.now(),
    type: 'exercise',
    exerciseType,
    minutes,
    date: now.toISOString().slice(0, 10),
    time: now.toTimeString().slice(0, 5),
  }
  state.health = {
    waterTarget: state.health?.waterTarget || 2000,
    logs: [record, ...(state.health?.logs || [])],
  }
  persistModule('health')
  ElMessage.success(`已记录 ${exerciseType} ${minutes} 分钟`)
}

// 复盘操作
function saveReview(dateKey, reviewData) {
  state.reviews = {
    ...state.reviews,
    [dateKey]: reviewData,
  }
  persistModule('reviews')
}

onMounted(() => {
  initWorkbench()
})
</script>

<style scoped>
.workbench-app {
  display: flex;
  height: 100%;
  background: #f5f6f8;
  color: #111113;
  font-family: var(--mac-font);
}

.wb-sidebar {
  width: 210px;
  flex-shrink: 0;
  background: #ffffff;
  border-right: 1px solid #eceef2;
  padding: 18px 12px;
  box-sizing: border-box;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.wb-brand {
  padding: 0 8px;
}

.brand-title {
  font-size: 15px;
  font-weight: 700;
  color: #111113;
}

.brand-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: #86868b;
}

.nav-groups {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.nav-group-title {
  padding: 0 10px 6px;
  font-size: 11px;
  font-weight: 600;
  color: #9ca3af;
}

.nav-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 9px;
  font-size: 13.5px;
  font-weight: 500;
  color: #3a3a3c;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.nav-item:hover {
  background: #f3f4f6;
}

.nav-item.active {
  background: #eef0f4;
  color: #111113;
  font-weight: 600;
}

.nav-badge {
  min-width: 20px;
  height: 18px;
  padding: 0 6px;
  border-radius: 99px;
  background: #e5e7eb;
  color: #3a3a3c;
  font-size: 11px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-variant-numeric: tabular-nums;
}

.wb-content-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.wb-topbar {
  height: 52px;
  padding: 0 22px;
  background: #ffffff;
  border-bottom: 1px solid #eceef2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.topbar-date {
  font-size: 13px;
  font-weight: 500;
  color: #6e6e73;
}

.quick-add-btn {
  padding: 7px 14px;
  border: none;
  border-radius: 9px;
  background: #111113;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease;
}

.quick-add-btn:hover {
  background: #2c2c2e;
}

.wb-main {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 20px 22px 28px;
  box-sizing: border-box;
}
</style>
