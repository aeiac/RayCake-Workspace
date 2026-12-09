<template>
  <div class="wb-stack">
    <div class="wb-card">
      <div class="panel-head">
        <div>
          <div class="kicker">阶段目标 · 里程碑追踪</div>
          <h2 class="panel-title">目标与规划中心</h2>
        </div>
        <button type="button" class="dark-btn" @click="showAdd = true">+ 新建目标</button>
      </div>
    </div>

    <div class="goal-grid" v-if="goals.length">
      <div class="wb-card goal-card" v-for="item in goals" :key="item.id">
        <div class="goal-top">
          <span class="goal-badge">{{ item.category || '主线目标' }}</span>
          <button type="button" class="del-btn" @click="$emit('delete-goal', item.id)">删除</button>
        </div>
        <h3 class="goal-title">{{ item.title }}</h3>
        <p class="goal-milestone">下一里程碑：{{ item.milestone || '持续推进中' }}</p>

        <div class="goal-slider-row">
          <span class="slider-label">当前进度</span>
          <span class="slider-val">{{ item.progress }}%</span>
        </div>
        <el-slider
          :model-value="item.progress"
          :show-tooltip="false"
          @update:model-value="(val) => $emit('update-goal-progress', item.id, val)"
        />
      </div>
    </div>
    <div v-else class="wb-card empty-tip">还没有设定目标，点击右上角「+ 新建目标」开始规划</div>

    <el-dialog v-model="showAdd" title="新建长期目标" width="440px" append-to-body destroy-on-close>
      <el-form label-width="90px">
        <el-form-item label="目标名称">
          <el-input v-model="form.title" placeholder="例如：上线个人博客 2.0 完整版" maxlength="100" />
        </el-form-item>
        <el-form-item label="归属领域">
          <el-input v-model="form.category" placeholder="如：项目 / 学习 / 生活" maxlength="30" />
        </el-form-item>
        <el-form-item label="下一里程碑">
          <el-input v-model="form.milestone" placeholder="例如：完成前台 V1 接口与部署" maxlength="120" />
        </el-form-item>
        <el-form-item label="初始进度">
          <el-slider v-model="form.progress" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAdd = false">取消</el-button>
        <el-button type="primary" @click="submitAdd">创建目标</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'

defineProps({
  goals: { type: Array, default: () => [] },
})

const emit = defineEmits(['add-goal', 'update-goal-progress', 'delete-goal'])

const showAdd = ref(false)
const form = reactive({
  title: '',
  category: '项目',
  milestone: '',
  progress: 20,
})

function submitAdd() {
  if (!form.title.trim()) {
    ElMessage.warning('请输入目标名称')
    return
  }
  emit('add-goal', {
    id: Date.now(),
    title: form.title.trim(),
    category: form.category.trim() || '主线',
    milestone: form.milestone.trim() || '拆分第一步行动',
    progress: Number(form.progress || 0),
  })
  form.title = ''
  form.milestone = ''
  form.progress = 20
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

.goal-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
}

.goal-card {
  display: flex;
  flex-direction: column;
}

.goal-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.goal-badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: #f2f3f5;
  color: #3a3a3c;
  font-size: 11.5px;
  font-weight: 600;
}

.del-btn {
  border: none;
  background: transparent;
  color: #ff3b30;
  font-size: 12px;
  cursor: pointer;
}

.goal-title {
  margin: 10px 0 6px;
  font-size: 16px;
  font-weight: 700;
  color: #111113;
}

.goal-milestone {
  margin: 0 0 14px;
  font-size: 12.5px;
  color: #6e6e73;
  line-height: 1.5;
}

.goal-slider-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #86868b;
}

.slider-val {
  font-weight: 700;
  color: #111113;
  font-variant-numeric: tabular-nums;
}

.empty-tip {
  padding: 36px 0;
  text-align: center;
  font-size: 13px;
  color: #8e8e93;
}
</style>
