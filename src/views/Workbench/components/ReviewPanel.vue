<template>
  <div class="wb-stack">
    <div class="wb-card">
      <div class="panel-head">
        <div>
          <div class="kicker">每日复盘 · 状态打分</div>
          <h2 class="panel-title">今日复盘（{{ todayKey }}）</h2>
        </div>
        <div class="head-actions">
          <button type="button" class="ghost-btn" :disabled="syncing" @click="syncToWorklog">
            {{ syncing ? '同步中...' : '同步到工作日志' }}
          </button>
          <button type="button" class="dark-btn" @click="saveToday">提交今日复盘</button>
        </div>
      </div>
    </div>

    <div class="wb-grid-2">
      <!-- 左侧：三问核心复盘 -->
      <div class="wb-card">
        <div class="section-title">三问核心复盘</div>

        <div class="q-item">
          <label>今天完成了什么？</label>
          <el-input
            v-model="form.doneText"
            type="textarea"
            :rows="3"
            placeholder="记录完成项或可验证成果..."
          />
        </div>

        <div class="q-item">
          <label>今天最大的阻碍是什么？</label>
          <el-input
            v-model="form.blockerText"
            type="textarea"
            :rows="3"
            placeholder="记录任务、时间、技术或精力方面的阻碍..."
          />
        </div>

        <div class="q-item">
          <label>明天最重要的一件事？</label>
          <el-input
            v-model="form.tomorrowOne"
            placeholder="只写一件最重要的事"
            maxlength="120"
          />
        </div>
      </div>

      <!-- 右侧：5维打分 + 自由记录 -->
      <div class="wb-card">
        <div class="section-title">五维状态评分（1 至 5 级）</div>

        <div class="score-list">
          <div class="score-row" v-for="dim in dimensions" :key="dim.key">
            <span class="score-label">{{ dim.label }}</span>
            <div class="score-nums">
              <button
                v-for="n in 5"
                :key="n"
                type="button"
                class="score-btn"
                :class="{ active: form.scores[dim.key] === n }"
                @click="form.scores[dim.key] = n"
              >
                {{ n }}
              </button>
            </div>
          </div>
        </div>

        <div class="q-item" style="margin-top: 14px">
          <label>自由记录（支持 Markdown）</label>
          <el-input
            v-model="form.freeNote"
            type="textarea"
            :rows="4"
            placeholder="今天学到了什么、临时灵感或其他想法..."
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { addWorkLog } from '../../../api/worklog'

const props = defineProps({
  reviews: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['save-review'])

const todayKey = new Date().toISOString().slice(0, 10)
const syncing = ref(false)

const dimensions = [
  { key: 'energy', label: '精力' },
  { key: 'stress', label: '压力' },
  { key: 'satisfaction', label: '满意度' },
  { key: 'focus', label: '专注度' },
  { key: 'body', label: '身体状态' },
]

const form = reactive({
  doneText: '',
  blockerText: '',
  tomorrowOne: '',
  freeNote: '',
  scores: {
    energy: 4,
    stress: 2,
    satisfaction: 4,
    focus: 4,
    body: 4,
  },
})

function loadTodayReview() {
  const existing = props.reviews?.[todayKey]
  if (existing) {
    form.doneText = existing.doneText || ''
    form.blockerText = existing.blockerText || ''
    form.tomorrowOne = existing.tomorrowOne || ''
    form.freeNote = existing.freeNote || ''
    form.scores = {
      energy: existing.scores?.energy ?? 4,
      stress: existing.scores?.stress ?? 2,
      satisfaction: existing.scores?.satisfaction ?? 4,
      focus: existing.scores?.focus ?? 4,
      body: existing.scores?.body ?? 4,
    }
  }
}

watch(() => props.reviews, loadTodayReview, { immediate: true, deep: true })

function saveToday() {
  emit('save-review', todayKey, {
    doneText: form.doneText,
    blockerText: form.blockerText,
    tomorrowOne: form.tomorrowOne,
    freeNote: form.freeNote,
    scores: { ...form.scores },
    updatedAt: new Date().toLocaleString(),
  })
  ElMessage.success('今日复盘已保存')
}

async function syncToWorklog() {
  const md = [
    `# ${todayKey} 每日复盘`,
    '',
    '## 今日完成',
    form.doneText || '- 暂无',
    '',
    '## 最大阻碍',
    form.blockerText || '- 暂无',
    '',
    '## 明天最重要的一件事',
    form.tomorrowOne || '- 待定',
    '',
    '## 状态评分（1-5）',
    `- 精力：${form.scores.energy} / 5`,
    `- 压力：${form.scores.stress} / 5`,
    `- 满意度：${form.scores.satisfaction} / 5`,
    `- 专注度：${form.scores.focus} / 5`,
    `- 身体状态：${form.scores.body} / 5`,
    '',
    form.freeNote ? `## 自由记录\n${form.freeNote}` : '',
  ].join('\n')

  syncing.value = true
  try {
    const res = await addWorkLog({
      title: `${todayKey} 每日复盘`,
      content: md,
    })
    if (res?.code === 200) {
      ElMessage.success('已同步生成一篇 Markdown 工作日志')
    } else {
      ElMessage.error(res?.msg || '同步失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '同步失败')
  } finally {
    syncing.value = false
  }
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
  flex-wrap: wrap;
  gap: 10px;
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

.head-actions {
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

.ghost-btn {
  padding: 8px 14px;
  border: 1px solid #d1d5db;
  border-radius: 9px;
  background: #ffffff;
  color: #1d1d1f;
  font-size: 13px;
  cursor: pointer;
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

.section-title {
  font-size: 15px;
  font-weight: 700;
  color: #111113;
  margin-bottom: 14px;
}

.q-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
}

.q-item label {
  font-size: 13px;
  font-weight: 600;
  color: #3a3a3c;
}

.score-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.score-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.score-label {
  font-size: 13.5px;
  color: #3a3a3c;
  font-weight: 500;
}

.score-nums {
  display: flex;
  gap: 6px;
}

.score-btn {
  width: 30px;
  height: 28px;
  border-radius: 7px;
  border: 1px solid #e5e7eb;
  background: #f8f9fb;
  color: #3a3a3c;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.score-btn.active {
  background: #111113;
  border-color: #111113;
  color: #ffffff;
}
</style>
