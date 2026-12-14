<template>
  <LiquidGlass variant="bar" class="mac-navbar">
    <!-- 左侧应用图标 + 用户信息 -->
    <div class="mac-navbar-left">
		<img
		  :src="user.avatar || defaultAvatar"
		  alt="User Avatar"
		  class="app-icon"
		  @click="$emit('avatar-click')"
		/>
      <span v-if="user.nickname" class="user-name">{{ user.nickname }}</span>
	  <ul class="menu-list">
	    <li
        v-for="item in systemSettings.topBarMenuItems"
        :key="item.id"
        class="menu-item"
        @click="handleMenuClick(item)"
      >
        {{ item.label }}
      </li>
	  </ul>
    </div>

    <!-- 中间菜单 -->
    <div class="mac-navbar-center"></div>

    <!-- 右侧状态图标 -->
    <div class="mac-navbar-right">
      <span
        v-if="systemSettings.topBarShowSearch"
        class="status-icon"
        title="Spotlight 聚焦搜索 (Ctrl+K)"
        @click="$emit('open-spotlight')"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </span>
      <span
        v-if="systemSettings.topBarShowThemeToggle"
        class="status-icon"
        :title="isDark ? '切换为浅色主题' : '切换为暗黑工作站主题'"
        @click="toggleTheme"
      >
        <svg
          v-if="isDark"
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
        <svg
          v-else
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      </span>
      <span v-if="systemSettings.topBarShowStatusIcons" class="status-icon" title="音量">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
      </span>
      <span v-if="systemSettings.topBarShowStatusIcons" class="status-icon" title="电量 100%">
        <svg viewBox="0 0 26 14" width="20" height="12" fill="none" stroke="currentColor" stroke-width="1.6">
          <rect x="1" y="2" width="20" height="10" rx="2.5" />
          <rect x="3.2" y="4.2" width="15.6" height="5.6" rx="1" fill="currentColor" stroke="none" />
          <path d="M23 5v4" stroke-linecap="round" />
        </svg>
      </span>
      <span class="status-icon logout-btn" @click="handleLogout" title="退出登录">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      </span>
      <span v-if="systemSettings.topBarShowClock" class="time">{{ currentTime }}</span>
    </div>
  </LiquidGlass>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import LiquidGlass from '../glass/LiquidGlass.vue'
import { useRouter } from 'vue-router'
import { ElLoading, ElMessage } from 'element-plus'

import 'element-plus/theme-chalk/el-loading.css'
import { out } from '../../api/auth'
import { systemSettings } from '../../utils/settingsStore'

const emit = defineEmits(['avatar-click', 'open-spotlight', 'open-module'])

function handleMenuClick(item) {
  const target = String(item?.target || '').trim()
  if (!target) return
  if (target === 'spotlight') {
    emit('open-spotlight')
    return
  }
  if (/^https?:\/\//i.test(target)) {
    window.open(target, '_blank', 'noopener,noreferrer')
    return
  }
  emit('open-module', { moduleKey: target, title: item.label || '应用' })
}

const formatMacTime = () => {
  const now = new Date()
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const month = now.getMonth() + 1
  const day = now.getDate()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  return `${month}月${day}日 ${weekdays[now.getDay()]} ${hh}:${mm}`
}

const router = useRouter()
const currentTime = ref(formatMacTime())
const user = ref({})
const defaultAvatar = 'https://cdn-icons-png.flaticon.com/512/149/149071.png'
const isDark = ref(document.documentElement.getAttribute('data-theme') === 'dark')

const toggleTheme = () => {
  const nextDark = !isDark.value
  isDark.value = nextDark
  if (nextDark) {
    document.documentElement.setAttribute('data-theme', 'dark')
    document.documentElement.classList.add('dark')
    localStorage.setItem('raycake_theme', 'dark')
  } else {
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.classList.remove('dark')
    localStorage.setItem('raycake_theme', 'light')
  }
}

// 加载本地用户信息
onMounted(() => {
  const info = localStorage.getItem('userinfo')
  if (info) {
    try {
      user.value = JSON.parse(info)
    } catch (e) {
      console.error('userinfo 解析失败:', e)
    }
  }

  timer = setInterval(() => {
    currentTime.value = formatMacTime()
  }, 1000)
})

onUnmounted(() => {
  clearInterval(timer)
})

let timer

// 退出函数（带 Element Plus Loading）
const handleLogout = async () => {
  const loading = ElLoading.service({
    lock: true,
    text: '正在退出，请稍候...',
    background: 'rgba(0, 0, 0, 0.4)',
  })

  try {
    await out()
    localStorage.removeItem('token')
    localStorage.removeItem('userinfo')
    await new Promise(resolve => setTimeout(resolve, 800))
    ElMessage.success('退出成功')
    router.push('/login')
  } catch (error) {
    console.error('退出失败:', error)
    ElMessage.error('退出失败，请稍后重试')
  } finally {
    loading.close()
  }
}
</script>

<style scoped>
.mac-navbar {
  height: 28px;
  padding: 0 14px;
  box-sizing: border-box;
  color: rgba(255, 255, 255, 0.96);
  font-size: 13px;
  font-weight: 500;
  font-family: var(--mac-font);
  letter-spacing: -0.01em;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.28);
  user-select: none;
}

.mac-navbar-left,
.mac-navbar-center,
.mac-navbar-right {
  display: flex;
  align-items: center;
  height: 100%;
}

.app-icon {
  width: 20px;
  height: 20px;
  margin-right: 6px;
  border-radius: 50%;
  object-fit: cover;
  cursor: pointer;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35);
  transition: transform 0.16s ease;
}

.app-icon:hover {
  transform: scale(1.06);
}

.user-name {
  margin-right: 10px;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
}

.menu-list {
  display: flex;
  align-items: center;
  list-style: none;
  padding: 0;
  margin: 0;
  gap: 2px;
}

.menu-item {
  cursor: pointer;
  padding: 2px 9px;
  border-radius: 5px;
  line-height: 20px;
  transition: background 0.15s ease;
}

.menu-item:hover {
  background: rgba(255, 255, 255, 0.18);
}

.mac-navbar-right {
  gap: 4px;
  flex-shrink: 0;
}

.status-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 22px;
  padding: 0 6px;
  border-radius: 5px;
  cursor: pointer;
  transition: background 0.15s ease, opacity 0.15s ease;
}

.status-icon:hover {
  background: rgba(255, 255, 255, 0.18);
}

.logout-btn:hover {
  background: rgba(255, 59, 48, 0.35);
}

.time {
  margin-left: 4px;
  padding: 2px 6px;
  border-radius: 5px;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
