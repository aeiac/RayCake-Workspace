<template>
  <div class="wb-stack">
    <div class="wb-card">
      <div class="kicker">饮水 · 运动 · 每日习惯</div>
      <h2 class="panel-title">运动健康总览</h2>
    </div>

    <div class="wb-grid-2">
      <!-- 饮水环形进度卡 -->
      <div class="wb-card">
        <div class="card-kicker">饮水打卡</div>
        <div class="card-val-title">{{ todayWater }} / {{ targetWater }} ml</div>

        <div class="water-body">
          <svg viewBox="0 0 120 120" class="water-ring">
            <circle cx="60" cy="60" r="46" fill="none" stroke="#eceef2" stroke-width="10" />
            <circle
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke="#111113"
              stroke-width="10"
              stroke-linecap="round"
              :stroke-dasharray="`${waterDash} ${ringCircumference}`"
              transform="rotate(-90 60 60)"
            />
            <text x="60" y="58" text-anchor="middle" class="ring-pct">{{ waterPercent }}%</text>
            <text x="60" y="75" text-anchor="middle" class="ring-sub">已完成</text>
          </svg>

          <div class="water-actions">
            <div class="water-tip">建议 08:00 - 22:00 每 2 小时补水一次，达标后即完成今日目标。</div>
            <div class="chip-row">
              <button
                v-for="ml in [100, 200, 300, 500]"
                :key="ml"
                type="button"
                class="water-chip"
                @click="$emit('add-water', ml)"
              >
                +{{ ml }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 运动打卡卡 -->
      <div class="wb-card">
        <div class="card-kicker">本周运动</div>
        <div class="card-val-title">{{ todayExerciseMinutes }} 分钟（今日）</div>

        <div class="exercise-form">
          <el-select v-model="exerciseType" style="width: 140px">
            <el-option label="步行" value="步行" />
            <el-option label="跑步" value="跑步" />
            <el-option label="力量训练" value="力量训练" />
            <el-option label="骑行" value="骑行" />
            <el-option label="拉伸放松" value="拉伸放松" />
          </el-select>
          <el-input-number v-model="exerciseMinutes" :min="5" :max="240" :step="5" />
          <span class="unit">分钟</span>
        </div>

        <button type="button" class="dark-btn full-btn" @click="submitExercise">
          记录运动
        </button>
      </div>
    </div>

    <!-- 健康时间线 -->
    <div class="wb-card">
      <div class="card-kicker">最近记录</div>
      <div class="timeline-title">健康时间线</div>

      <div v-if="recentLogs.length" class="timeline-list">
        <div class="timeline-item" v-for="log in recentLogs" :key="log.id">
          <span class="tl-dot" :class="log.type"></span>
          <div class="tl-content">
            <div class="tl-main">
              {{ log.type === 'water' ? `饮水 ${log.amount} ml` : `${log.exerciseType} ${log.minutes} 分钟` }}
            </div>
            <div class="tl-time">{{ log.date }} {{ log.time }}</div>
          </div>
        </div>
      </div>
      <div v-else class="empty-tip">暂无健康记录，点击上方按钮开始今日打卡</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  health: { type: Object, default: () => ({ waterTarget: 2000, logs: [] }) },
})

const emit = defineEmits(['add-water', 'add-exercise'])

const todayKey = new Date().toISOString().slice(0, 10)
const exerciseType = ref('步行')
const exerciseMinutes = ref(30)

const targetWater = computed(() => Number(props.health?.waterTarget || 2000))
const todayWater = computed(() =>
  (props.health?.logs || [])
    .filter(l => l.date === todayKey && l.type === 'water')
    .reduce((s, l) => s + Number(l.amount || 0), 0)
)

const waterPercent = computed(() =>
  Math.min(100, Math.round((todayWater.value / targetWater.value) * 100))
)

const ringCircumference = 2 * Math.PI * 46
const waterDash = computed(() => (waterPercent.value / 100) * ringCircumference)

const todayExerciseMinutes = computed(() =>
  (props.health?.logs || [])
    .filter(l => l.date === todayKey && l.type === 'exercise')
    .reduce((s, l) => s + Number(l.minutes || 0), 0)
)

const recentLogs = computed(() => (props.health?.logs || []).slice(0, 12))

function submitExercise() {
  emit('add-exercise', {
    exerciseType: exerciseType.value,
    minutes: Number(exerciseMinutes.value || 30),
  })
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

.kicker,
.card-kicker {
  font-size: 12px;
  color: #86868b;
}

.panel-title {
  margin: 2px 0 0;
  font-size: 20px;
  font-weight: 700;
  color: #111113;
}

.wb-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

@media (max-width: 820px) {
  .wb-grid-2 {
    grid-template-columns: 1fr;
  }
}

.card-val-title {
  margin-top: 4px;
  font-size: 20px;
  font-weight: 700;
  color: #111113;
  font-variant-numeric: tabular-nums;
}

.water-body {
  margin-top: 14px;
  display: flex;
  align-items: center;
  gap: 18px;
}

.water-ring {
  width: 112px;
  height: 112px;
  flex-shrink: 0;
}

.ring-pct {
  font-size: 20px;
  font-weight: 700;
  fill: #111113;
}

.ring-sub {
  font-size: 11px;
  fill: #86868b;
}

.water-actions {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.water-tip {
  font-size: 12.5px;
  color: #6e6e73;
  line-height: 1.5;
}

.chip-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.water-chip {
  padding: 7px 12px;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
  background: #f8f9fb;
  color: #111113;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.water-chip:hover {
  background: #111113;
  color: #ffffff;
  border-color: #111113;
}

.exercise-form {
  margin: 16px 0 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.unit {
  font-size: 13px;
  color: #6e6e73;
}

.dark-btn {
  padding: 9px 16px;
  border: none;
  border-radius: 9px;
  background: #111113;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.full-btn {
  width: 100%;
}

.timeline-title {
  font-size: 16px;
  font-weight: 700;
  color: #111113;
  margin: 4px 0 12px;
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.timeline-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #f8f9fb;
}

.tl-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #007aff;
}

.tl-dot.exercise {
  background: #34c759;
}

.tl-main {
  font-size: 13.5px;
  font-weight: 600;
  color: #1d1d1f;
}

.tl-time {
  font-size: 11.5px;
  color: #8e8e93;
  font-variant-numeric: tabular-nums;
}

.empty-tip {
  padding: 24px 0;
  text-align: center;
  font-size: 13px;
  color: #8e8e93;
}
</style>
