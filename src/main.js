import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import './assets/css/liquid-glass.css'
import router from './router'
import App from './App.vue'

// 恢复用户上次选择的主题（默认浅色，样式完全不变）
const savedTheme = localStorage.getItem('raycake_theme')
if (savedTheme === 'dark') {
  document.documentElement.setAttribute('data-theme', 'dark')
  document.documentElement.classList.add('dark')
}

createApp(App)
  .use(ElementPlus)
  .use(router)
  .mount('#app')