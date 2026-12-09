<template>
  <div class="wb-stack">
    <div class="wb-card">
      <div class="panel-head">
        <div>
          <div class="kicker">周一至周日 · 时间块安排</div>
          <h2 class="panel-title">本周日历</h2>
        </div>
        <button type="button" class="dark-btn" @click="showAdd = true">+ 新增日程</button>
      </div>
    </div>

    <div class="wb-card cal-card">
      <div class="week-grid">
        <div class="day-col" v-for="day in weekDays" :key="day.value">
          <div class="day-head" :class="{ today: day.value === todayDow }">
            <span class="day-name">{{ day.label }}</span>
          </div>
          <div class="day-events">
            <div
              v-for="ev in eventsByDay(day.value)"
              :key="ev.id"
              class="event-block"
              :style="{ background: ev.color || '#e8f0fe', borderLeftColor: ev.accent || '#007aff' }"
            >
              <div class="ev-top">
                <span class="ev-title">{{ ev.title }}</span>
                <button type="button" class="ev-del" @click="$emit('delete-event', ev.id)">×</button>
              </div>
              <div class="ev-time">{{ ev.start }} - {{ ev.end }}</div>
            </div>
            <div v-if="!eventsByDay(day.value).length" class="day-empty">空闲</div>
          </div>
        </div>
      </div>
    </div>

    <el-dialog v-model="showAdd" title="新增本周日程" width="440px" append-to-body destroy-on-close>
      <el-form label-width="80px">
        <el-form-item label="日程标题">
          <el-input v-model="form.title" placeholder="例如：架构设计与接口联调" maxlength="80" />
        </el-form-item>
        <el-form-item label="星期">
          <el-select v-model="form.day" style="width: 100%">
            <el-option v-for="d in weekDays" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="开始时间">
          <el-time-select v-model="form.start" start="08:00" step="00:30" end="22:00" style="width: 100%" />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-time-select v-model="form.end" start="08:30" step="00:30" end="23:00" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAdd = false">取消</el-button>
        <el-button type="primary" @click="submitAdd">保存日程</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  schedule: { type: Array, default: () => [] },
})

const emit = defineEmits(['add-event', 'delete-event'])

const weekDays = [
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
  { value: 7, label: '周日' },
]

const todayDow = ((new Date().getDay() + 6) % 7) + 1
const showAdd = ref(false)
const form = reactive({
  title: '',
  day: todayDow,
  start: '09:30',
  end: '11:00',
})

const palette = [
  { color: '#eef4ff', accent: '#007aff' },
  { color: '#edfaf1', accent: '#28cd41' },
  { color: '#fff6e6', accent: '#ff9f0a' },
  { color: '#f5eeff', accent: '#af52de' },
]

function eventsByDay(dayVal) {
  return props.schedule
    .filter(item => Number(item.day) === dayVal)
    .sort((a, b) => String(a.start).localeCompare(String(b.start)))
}

function submitAdd() {
  if (!form.title.trim()) {
    ElMessage.warning('请输入日程标题')
    return
  }
  const style = palette[props.schedule.length % palette.length]
  emit('add-event', {
    id: Date.now(),
    title: form.title.trim(),
    day: Number(form.day),
    start: form.start || '09:00',
    end: form.end || '10:30',
    ...style,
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

.cal-card {
  overflow-x: auto;
}

.week-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(120px, 1fr));
  gap: 10px;
  min-width: 820px;
}

.day-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 360px;
  padding: 10px;
  border-radius: 10px;
  background: #f8f9fb;
}

.day-head {
  text-align: center;
  padding: 6px 0;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #3a3a3c;
}

.day-head.today {
  background: #111113;
  color: #ffffff;
}

.day-events {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.event-block {
  padding: 8px 10px;
  border-radius: 8px;
  border-left: 3px solid #007aff;
}

.ev-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 4px;
}

.ev-title {
  font-size: 12.5px;
  font-weight: 600;
  color: #1d1d1f;
  line-height: 1.4;
}

.ev-del {
  border: none;
  background: transparent;
  color: #8e8e93;
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
}

.ev-time {
  margin-top: 4px;
  font-size: 11px;
  color: #6e6e73;
  font-variant-numeric: tabular-nums;
}

.day-empty {
  text-align: center;
  padding: 20px 0;
  font-size: 12px;
  color: #c0c4cc;
}
</style>
