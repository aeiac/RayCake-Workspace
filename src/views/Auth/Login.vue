<template>
  <div class="mac-login">
    <LiquidGlass variant="panel" class="login-box">
      <div class="avatar-ring">
        <svg class="avatar-svg" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="24" r="12" fill="rgba(255,255,255,0.92)" />
          <path d="M12 54c0-11.046 8.954-18 20-18s20 6.954 20 18" fill="rgba(255,255,255,0.88)" />
        </svg>
      </div>
      <div class="login-title">RayCake Blog</div>
      <div class="login-subtitle">管理后台</div>
      <input
        v-model="username"
        type="text"
        placeholder="用户名"
        class="input"
        @keyup.enter="handleLogin"
      />
      <input
        v-model="password"
        type="password"
        placeholder="密码"
        class="input"
        @keyup.enter="handleLogin"
      />
      <button class="login-btn" @click="handleLogin">登录</button>
    </LiquidGlass>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import LiquidGlass from '../../components/glass/LiquidGlass.vue'
import { login } from '../../api/auth.js'
import { ElMessage, ElLoading } from 'element-plus'
import { useRouter } from 'vue-router'

const username = ref('')
const password = ref('')
const router = useRouter()

// 禁止滚动
function preventDefault(e: Event) { e.preventDefault() }
onMounted(() => {
  document.body.style.overflow = 'hidden'
  document.addEventListener('touchmove', preventDefault, { passive: false })
})
onUnmounted(() => {
  document.body.style.overflow = ''
  document.removeEventListener('touchmove', preventDefault)
})

async function handleLogin() {
  if (!username.value || !password.value) {
    ElMessage.warning('请输入用户名和密码')
    return
  }

  // 🔹 全屏 loading
  const loading = ElLoading.service({
    lock: true,
    text: '登录中...',
    background: 'rgba(0, 0, 0, 0.7)'
  })

  try {
    const result = await login(username.value, password.value)

    if (result?.code !== 200) {
      ElMessage.error(result.msg || '登录失败')
      return
    }
    localStorage.setItem('token', result.data.token)
    localStorage.setItem('userinfo', JSON.stringify(result.data))
	
    ElMessage.success('登录成功！')
    router.push('/index')
  } catch (err) {
    console.error(err)
    ElMessage.error('登录请求失败，请稍后重试')
  } finally {
    loading.close() // 🔹 关闭全屏 loading
  }
}
</script>

<style scoped>
html, body {
  height: 100%;
  overflow: hidden;
}

.mac-login {
  height: 100vh;
  background: url('../../../public/login-back.jpg') no-repeat center center;
  background-size: cover;
  display: flex;
  justify-content: center;
  align-items: center;
}

.login-box {
  width: 330px;
  padding: 36px 28px 32px;
  box-sizing: border-box;
}

.avatar-ring {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  margin-bottom: 14px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.36), rgba(255, 255, 255, 0.12));
  border: 1.5px solid rgba(255, 255, 255, 0.55);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.avatar-svg {
  width: 56px;
  height: 56px;
}

.login-title {
  font-size: 18px;
  font-weight: 600;
  color: #ffffff;
  letter-spacing: -0.01em;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
}

.login-subtitle {
  font-size: 12.5px;
  color: rgba(255, 255, 255, 0.78);
  margin: 4px 0 18px;
}

.input {
  width: 100%;
  padding: 10px 14px;
  margin: 6px 0;
  font-size: 14.5px;
  border-radius: 10px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  outline: none;
  box-shadow:
    inset 0 1px 2px rgba(0, 0, 0, 0.2),
    inset 0 0 0 1px rgba(255, 255, 255, 0.3);
  transition: background 0.18s ease, box-shadow 0.18s ease;
  box-sizing: border-box;
}

.input:focus {
  background: rgba(255, 255, 255, 0.28);
  box-shadow:
    inset 0 0 0 1.5px rgba(255, 255, 255, 0.72),
    0 0 0 3px rgba(0, 122, 255, 0.35);
}

.input::placeholder {
  color: rgba(255, 255, 255, 0.68);
}

.login-btn {
  margin-top: 16px;
  width: 100%;
  padding: 10px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(180deg, #1a88ff, #007aff);
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 122, 255, 0.38);
  transition: filter 0.16s ease, transform 0.12s ease;
}

.login-btn:hover {
  filter: brightness(1.08);
}

.login-btn:active {
  transform: scale(0.985);
}
</style>
