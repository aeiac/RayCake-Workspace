<template>
  <div class="mac-page info-page">
    <!-- 上半部分：三列卡片布局 -->
    <div class="top-columns">
      <!-- 左列：头像 -->
      <div class="left-column mac-card">
        <div class="profile-header">
          <el-avatar
            :size="112"
            shape="circle"
            :src="profile.avatar"
            class="avatar"
          >
            {{ profile.nickname ? profile.nickname[0] : 'U' }}
          </el-avatar>

          <h1>{{ profile.nickname || profile.username || '管理员' }}</h1>
          <p class="email">{{ profile.email || '未绑定邮箱' }}</p>
          <p class="bio">{{ profile.bio || '这个人很神秘，没有填写简介。' }}</p>

          <div class="avatar-actions">
            <el-upload
              class="upload-btn"
              :show-file-list="false"
              :auto-upload="false"
              :on-change="handleAvatarChange"
            >
              <el-button size="small" plain>更改头像</el-button>
            </el-upload>
            <el-button size="small" type="primary" @click="saveProfile">
              保存资料
            </el-button>
          </div>
        </div>
      </div>

      <!-- 中列：可编辑个人信息 -->
      <div class="middle-column mac-card">
        <div class="info-section">
          <h2>账户信息</h2>
          <div class="info-list-grid">
            <div v-for="field in editableFields" :key="field.key" class="info-item">
              <span class="label">{{ field.label }}</span>
              <component
                :is="field.type || 'el-input'"
                v-model="profile[field.key]"
                v-bind="field.props"
              ></component>
            </div>
          </div>
        </div>
      </div>

      <!-- 右列：系统信息 -->
      <div class="right-column mac-card">
        <div class="info-section">
          <h2>系统信息</h2>
          <div class="info-list-grid">
            <div v-for="field in readonlyFields" :key="field.key" class="info-item">
              <span class="label">{{ field.label }}</span>
              <span class="value">{{ profile[field.key] || '未知' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 下半部分：贡献图 -->
    <div class="mac-card">
      <div class="contributions-graph">
        <div class="graph-header">
          <h3>{{ contributions.total }} 次贡献（过去一年）</h3>
        </div>
        <div class="graph-grid">
          <div
            v-for="(day, index) in contributions.days"
            :key="index"
            class="graph-day"
            :class="day.level"
          ></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const profile = reactive({
  id: null,
  username: '',
  password: '',
  salt: '',
  nickname: '',
  status: 1,
  avatar: '',
  phone: '',
  email: '',
  last_login_ip: '',
  last_login_time: '',
  created_at: '',
  updated_at: '',
  bio: ''
})

const editableFields = [
  { key: 'nickname', label: '昵称', type: 'el-input', props: { placeholder: '未填写' } },
  { key: 'password', label: '密码', type: 'el-input', props: { type: 'password', placeholder: '修改密码' } },
  { key: 'phone', label: '电话', type: 'el-input', props: { placeholder: '未填写' } },
  { key: 'email', label: '邮箱', type: 'el-input', props: { placeholder: '未填写' } },
]

const readonlyFields = [
  { key: 'last_login_ip', label: '最后登录 IP' },
  { key: 'last_login_time', label: '最后登录时间' },
  { key: 'created_at', label: '创建时间' },
  { key: 'updated_at', label: '更新时间' }
]

const contributions = reactive({
  total: 211,
  days: Array.from({ length: 53 * 7 }, () => ({ level: '' }))
})

const handleAvatarChange = (file) => {
  const reader = new FileReader()
  reader.onload = (e) => {
    profile.avatar = e.target.result
  }
  reader.readAsDataURL(file.raw)
}

const saveProfile = () => {
  localStorage.setItem('userinfo', JSON.stringify(profile))
  ElMessage.success('资料已保存')
}

onMounted(() => {
  const stored = localStorage.getItem('userinfo')
  if (stored) Object.assign(profile, JSON.parse(stored))

  contributions.days.forEach(day => {
    const rand = Math.random()
    if (rand < 0.3) day.level = 'low'
    else if (rand < 0.6) day.level = 'medium'
    else if (rand < 0.8) day.level = 'high'
    else day.level = 'very-high'
  })
})
</script>

<style scoped>
.info-page {
  max-width: 1400px;
  margin: 0 auto;
}

/* 三列布局 */
.top-columns {
  display: flex;
  gap: 16px;
}

/* 左列 */
.left-column {
  flex: 0 0 240px;
  display: flex;
  justify-content: center;
  align-items: center;
}

/* 中列 */
.middle-column,
.right-column {
  flex: 1;
}

/* 头像 */
.profile-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.avatar {
  border: 2px solid rgba(255, 255, 255, 0.8);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  object-fit: cover;
}
.profile-header h1 {
  margin: 12px 0 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--mac-text-primary, #1d1d1f);
}
.email {
  font-size: 13px;
  color: var(--mac-text-secondary, #6e6e73);
  margin: 4px 0 0;
}
.bio {
  margin: 8px 0 0;
  font-size: 13px;
  color: #6e6e73;
}
.avatar-actions {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  justify-content: center;
}

/* 信息列表 */
.info-section h2 {
  font-size: 15px;
  font-weight: 600;
  color: var(--mac-text-primary, #1d1d1f);
  margin: 0 0 14px;
}
.info-list-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 14px;
}
.info-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.label {
  font-size: 12.5px;
  color: var(--mac-text-secondary, #6e6e73);
}
.value {
  font-size: 13.5px;
  color: var(--mac-text-primary, #1d1d1f);
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.03);
}
.el-input,
.el-select {
  width: 100%;
}

/* 贡献图 */
.graph-header h3 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
  color: var(--mac-text-primary, #1d1d1f);
}
.graph-grid {
  display: grid;
  grid-template-columns: repeat(53, 1fr);
  gap: 3px;
}
.graph-day {
  width: 11px;
  height: 11px;
  border-radius: 3px;
  background-color: rgba(0, 0, 0, 0.06);
}
.graph-day.low { background-color: #c6e2ff; }
.graph-day.medium { background-color: #79bbff; }
.graph-day.high { background-color: #3395ff; }
.graph-day.very-high { background-color: #007aff; }

/* 响应式 */
@media (max-width: 1024px) {
  .top-columns {
    flex-direction: column;
  }
  .left-column,
  .middle-column,
  .right-column {
    min-width: 100%;
  }
  .info-list-grid {
    grid-template-columns: 1fr;
  }
  .graph-grid {
    grid-template-columns: repeat(20, 1fr);
  }
}
</style>