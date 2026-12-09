<template>
  <div class="wb-stack">
    <div class="wb-card">
      <div class="panel-head">
        <div>
          <div class="kicker">每日执行</div>
          <h2 class="panel-title">今日待办</h2>
        </div>
        <button type="button" class="dark-btn" @click="showAdd = true">+ 新增任务</button>
      </div>

      <div class="stats-strip">
        <div class="stat-item">
          <span class="stat-label">已完成</span>
          <span class="stat-val">{{ doneCount }} / {{ todos.length }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">关键任务</span>
          <span class="stat-val">{{ keyDoneCount }} / {{ keyCount }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">计划时长</span>
          <span class="stat-val">{{ totalMinutesText }}</span>
        </div>
      </div>
    </div>

    <div class="wb-card">
      <div class="list-header">
        <span>任务清单</span>
        <el-radio-group v-model="filterMode" size="small">
          <el-radio-button value="all">全部</el-radio-button>
          <el-radio-button value="key">关键</el-radio-button>
          <el-radio-button value="pending">未完成</el-radio-button>
          <el-radio-button value="done">已完成</el-radio-button>
        </el-radio-group>
      </div>

      <div class="todo-list" v-if="filteredTodos.length">
        <div
          v-for="item in filteredTodos"
          :key="item.id"
          class="todo-row"
          :class="{ done: item.done }"
        >
          <span class="check-circle" :class="{ checked: item.done }" @click="$emit('toggle-todo', item.id)">
            <span v-if="item.done">✓</span>
          </span>
          <div class="todo-info" @click="$emit('toggle-todo', item.id)">
            <div class="todo-title">
              <span v-if="item.isKey" class="key-pill">关键</span>
              <span>{{ item.title }}</span>
            </div>
            <div class="todo-meta">
              {{ item.tag || '日常' }} · 预计 {{ item.minutes || 30 }} 分钟
            </div>
          </div>
          <button type="button" class="del-btn" @click="$emit('delete-todo', item.id)">删除</button>
        </div>
      </div>
      <div v-else class="empty-tip">当前筛选下暂无任务</div>
    </div>

    <el-dialog v-model="showAdd" title="新增待办任务" width="440px" append-to-body destroy-on-close>
      <el-form label-width="80px">
        <el-form-item label="任务内容">
          <el-input v-model="form.title" placeholder="例如：完成博客前台接口联调" maxlength="120" />
        </el-form-item>
        <el-form-item label="分类标签">
          <el-input v-model="form.tag" placeholder="如：开发 / 写作 / 运维" maxlength="30" />
        </el-form-item>
        <el-form-item label="预计时长">
          <el-input-number v-model="form.minutes" :min="5" :max="480" :step="5" />
          <span style="margin-left: 8px; font-size: 12px; color: #86868b">分钟</span>
        </el-form-item>
        <el-form-item label="关键任务">
          <el-switch v-model="form.isKey" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAdd = false">取消</el-button>
        <el-button type="primary" @click="submitAdd">添加</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  todos: { type: Array, default: () => [] },
})

const emit = defineEmits(['add-todo', 'toggle-todo', 'delete-todo'])

const filterMode = ref('all')
const showAdd = ref(false)
const form = reactive({
  title: '',
  tag: '开发',
  minutes: 30,
  isKey: true,
})

const doneCount = computed(() => props.todos.filter(t => t.done).length)
const keyCount = computed(() => props.todos.filter(t => t.isKey).length)
const keyDoneCount = computed(() => props.todos.filter(t => t.isKey && t.done).length)

const totalMinutesText = computed(() => {
  const mins = props.todos.reduce((s, t) => s + Number(t.minutes || 0), 0)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
})

const filteredTodos = computed(() => {
  if (filterMode.value === 'key') return props.todos.filter(t => t.isKey)
  if (filterMode.value === 'pending') return props.todos.filter(t => !t.done)
  if (filterMode.value === 'done') return props.todos.filter(t => t.done)
  return props.todos
})

function submitAdd() {
  if (!form.title.trim()) {
    ElMessage.warning('请输入任务内容')
    return
  }
  emit('add-todo', {
    id: Date.now(),
    title: form.title.trim(),
    tag: form.tag.trim() || '日常',
    minutes: Number(form.minutes || 30),
    isKey: Boolean(form.isKey),
    done: false,
  })
  form.title = ''
  showAdd.value = false
}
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
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.kicker {
  font-size: 12px;
  color: #86868b;
}

.panel-title {
  margin: 2px 0 0;
  font-size: 20px;
  font-weight: 700;
  color: #111113;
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

.stats-strip {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-top: 16px;
}

.stat-item {
  padding: 12px 14px;
  border-radius: 10px;
  background: #f8f9fb;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  font-size: 12px;
  color: #86868b;
}

.stat-val {
  font-size: 20px;
  font-weight: 700;
  color: #111113;
  font-variant-numeric: tabular-nums;
}

.list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  font-size: 14px;
  font-weight: 600;
  color: #111113;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.todo-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: #f8f9fb;
}

.todo-row.done .todo-title {
  text-decoration: line-through;
  color: #8e8e93;
}

.check-circle {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1.5px solid #c7c7cc;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  cursor: pointer;
  flex-shrink: 0;
}

.check-circle.checked {
  background: #111113;
  border-color: #111113;
  color: #ffffff;
}

.todo-info {
  flex: 1;
  cursor: pointer;
}

.todo-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #1d1d1f;
}

.key-pill {
  padding: 1px 6px;
  border-radius: 4px;
  background: #111113;
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
}

.todo-meta {
  margin-top: 3px;
  font-size: 12px;
  color: #86868b;
}

.del-btn {
  border: none;
  background: transparent;
  color: #ff3b30;
  font-size: 12.5px;
  cursor: pointer;
}

.empty-tip {
  padding: 28px 0;
  text-align: center;
  font-size: 13px;
  color: #8e8e93;
}
</style>
