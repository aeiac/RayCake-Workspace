<template>
  <div class="desktop-widgets">
    <!-- 时钟与日期小组件 -->
    <LiquidGlass v-if="systemSettings.showClockWidget" variant="panel" class="widget-card clock-widget">
      <div class="widget-greeting">{{ greeting }}</div>
      <div class="widget-time">{{ timeStr }}</div>
      <div class="widget-date">{{ dateStr }}</div>
    </LiquidGlass>

    <!-- 快捷便签小组件（自动持久化到 localStorage） -->
    <LiquidGlass v-if="systemSettings.showNoteWidget" variant="panel" class="widget-card note-widget">
      <div class="note-header">
        <span>快捷便签</span>
        <button v-if="noteText" type="button" class="note-clear" @click="clearNote">清空</button>
      </div>
      <textarea
        v-model="noteText"
        class="note-textarea"
        placeholder="随手记录灵感、待办或临时命令..."
        @input="saveNote"
      ></textarea>
    </LiquidGlass>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import LiquidGlass from '../glass/LiquidGlass.vue'
import { systemSettings } from '../../utils/settingsStore'

const STORAGE_KEY = 'raycake_desktop_quick_note'

const timeStr = ref('')
const dateStr = ref('')
const greeting = ref('')
const noteText = ref(localStorage.getItem(STORAGE_KEY) || '')

function updateClock() {
  const now = new Date()
  const h = now.getHours()
  const m = String(now.getMinutes()).padStart(2, '0')
  timeStr.value = `${String(h).padStart(2, '0')}:${m}`

  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  dateStr.value = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · ${weekdays[now.getDay()]}`

  if (h < 6) greeting.value = '夜深了，注意休息'
  else if (h < 12) greeting.value = '上午好，开始高效工作'
  else if (h < 14) greeting.value = '中午好，记得午休'
  else if (h < 18) greeting.value = '下午好，保持专注'
  else greeting.value = '晚上好，欢迎回到工作站'
}

function saveNote() {
  localStorage.setItem(STORAGE_KEY, noteText.value)
}

function clearNote() {
  noteText.value = ''
  localStorage.removeItem(STORAGE_KEY)
}

let timer = null
onMounted(() => {
  updateClock()
  timer = setInterval(updateClock, 1000)
})

onUnmounted(() => {
  clearInterval(timer)
})
</script>

<style scoped>
.desktop-widgets {
  position: fixed;
  top: 48px;
  right: 22px;
  z-index: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 248px;
}

.widget-card {
  padding: 16px 18px;
  box-sizing: border-box;
  color: #ffffff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
}

.widget-card :deep(.lg__content) {
  align-items: stretch;
}

.widget-greeting {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.85);
}

.widget-time {
  margin-top: 4px;
  font-size: 42px;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.widget-date {
  margin-top: 6px;
  font-size: 12.5px;
  color: rgba(255, 255, 255, 0.88);
}

.note-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
}

.note-clear {
  border: none;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 5px;
  cursor: pointer;
}

.note-clear:hover {
  background: rgba(255, 255, 255, 0.32);
}

.note-textarea {
  width: 100%;
  min-height: 110px;
  border: none;
  outline: none;
  resize: vertical;
  background: rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  padding: 10px 12px;
  box-sizing: border-box;
  color: #ffffff;
  font-size: 13px;
  line-height: 1.6;
  font-family: var(--mac-font);
}

.note-textarea::placeholder {
  color: rgba(255, 255, 255, 0.65);
}

@media (max-width: 768px) {
  .desktop-widgets {
    display: none;
  }
}
</style>
