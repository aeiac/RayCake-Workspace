<template>
  <div class="settings-app">
    <!-- 左侧 macOS 风格分组导航 -->
    <aside class="settings-sidebar">
      <div class="settings-brand">
        <div class="settings-title">系统设置</div>
        <div class="settings-sub">RayCake Workstation</div>
      </div>

      <div class="settings-nav">
        <div
          v-for="tab in navTabs"
          :key="tab.key"
          class="settings-nav-item"
          :class="{ active: activeSection === tab.key }"
          @click="activeSection = tab.key"
        >
          <span class="nav-dot" :style="{ background: tab.color }"></span>
          <span>{{ tab.label }}</span>
        </div>
      </div>
    </aside>

    <!-- 右侧配置内容区 -->
    <main class="settings-main">
      <!-- 1. 外观与壁纸 -->
      <section v-if="activeSection === 'appearance'" class="settings-section">
        <h2 class="sec-heading">外观与壁纸</h2>
        <p class="sec-desc">切换浅色/暗黑工作站皮肤，自定义桌面壁纸与背景柔化效果。</p>

        <div class="set-card">
          <div class="set-row">
            <div>
              <div class="set-label">工作站主题外观</div>
              <div class="set-hint">浅色为默认液态玻璃风格，暗黑模式适合夜间专注工作</div>
            </div>
            <el-radio-group v-model="themeMode" size="small" @change="applyTheme">
              <el-radio-button value="light">浅色默认</el-radio-button>
              <el-radio-button value="dark">暗黑模式</el-radio-button>
            </el-radio-group>
          </div>
        </div>

        <div class="set-card">
          <div class="set-block-title">Dock 菜单栏位置</div>
          <div class="set-hint" style="margin-top: -6px">支持上下左右停靠及底栏左/中/右对齐，切换后即时生效</div>
          <div class="dock-pos-grid">
            <div
              v-for="opt in dockPositionOptions"
              :key="opt.value"
              class="dock-pos-card"
              :class="{ active: systemSettings.dockPosition === opt.value }"
              @click="selectDockPosition(opt.value)"
            >
              <div class="dock-pos-preview" :class="`prev-${opt.value}`">
                <span class="dock-pos-bar"></span>
              </div>
              <div class="dock-pos-label">{{ opt.label }}</div>
            </div>
          </div>
        </div>

        <div class="set-card">
          <div class="set-block-title">桌面壁纸</div>
          <div class="wallpaper-grid">
            <div
              v-for="wp in BUILTIN_WALLPAPERS"
              :key="wp.id"
              class="wp-card"
              :class="{ active: systemSettings.wallpaperId === wp.id }"
              @click="selectPresetWallpaper(wp.id)"
            >
              <div
                class="wp-thumb"
                :style="
                  wp.type === 'default'
                    ? { backgroundImage: `url(${wp.preview})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                    : { background: wp.value }
                "
              ></div>
              <div class="wp-name">{{ wp.name }}</div>
            </div>
          </div>

          <div class="custom-wp-bar">
            <el-input
              v-model="customWpInput"
              placeholder="输入自定义壁纸图片 URL，或右侧直接上传本地图片..."
              clearable
            />
            <el-button @click="applyCustomWallpaperUrl">应用 URL</el-button>
            <el-button type="primary" :loading="uploadingWp" @click="triggerWallpaperUpload">
              上传壁纸
            </el-button>
            <input
              ref="wpFileInputRef"
              type="file"
              accept="image/*"
              style="display: none"
              @change="handleWallpaperFileChange"
            />
          </div>
        </div>

        <div class="set-card">
          <div class="set-row slider-row">
            <div>
              <div class="set-label">壁纸柔化模糊度 ({{ systemSettings.wallpaperBlur }}px)</div>
              <div class="set-hint">轻微高斯模糊可让桌面窗口与小组件更清晰突出</div>
            </div>
            <el-slider
              :model-value="systemSettings.wallpaperBlur"
              :min="0"
              :max="16"
              style="width: 190px"
              @update:model-value="(v) => updateSystemSettings({ wallpaperBlur: v })"
            />
          </div>

          <div class="set-divider"></div>

          <div class="set-row slider-row">
            <div>
              <div class="set-label">壁纸暗度遮罩 ({{ systemSettings.wallpaperDim }}%)</div>
              <div class="set-hint">降低高亮壁纸刺眼感，提升文字可读性</div>
            </div>
            <el-slider
              :model-value="systemSettings.wallpaperDim"
              :min="0"
              :max="60"
              style="width: 190px"
              @update:model-value="(v) => updateSystemSettings({ wallpaperDim: v })"
            />
          </div>
        </div>
      </section>

      <!-- 2. 顶部任务栏个性化 -->
      <section v-else-if="activeSection === 'topbar'" class="settings-section">
        <h2 class="sec-heading">顶部任务栏</h2>
        <p class="sec-desc">控制顶部菜单栏的显示/隐藏、右侧状态图标显隐，并自由定制左侧快捷菜单项。</p>

        <div class="set-card">
          <div class="set-row">
            <div>
              <div class="set-label">显示顶部任务栏</div>
              <div class="set-hint">隐藏后可通过桌面右键菜单随时重新开启</div>
            </div>
            <el-switch
              :model-value="systemSettings.showTopBar"
              @update:model-value="(v) => updateSystemSettings({ showTopBar: v })"
            />
          </div>

          <div class="set-divider"></div>

          <div class="set-row">
            <div>
              <div class="set-label">Spotlight 聚焦搜索图标</div>
              <div class="set-hint">在顶部右侧显示放大镜图标（仍可用 Ctrl+K 唤出）</div>
            </div>
            <el-switch
              :model-value="systemSettings.topBarShowSearch"
              :disabled="!systemSettings.showTopBar"
              @update:model-value="(v) => updateSystemSettings({ topBarShowSearch: v })"
            />
          </div>

          <div class="set-divider"></div>

          <div class="set-row">
            <div>
              <div class="set-label">浅色 / 暗黑主题切换按钮</div>
              <div class="set-hint">在顶部右侧显示一键切换皮肤按钮</div>
            </div>
            <el-switch
              :model-value="systemSettings.topBarShowThemeToggle"
              :disabled="!systemSettings.showTopBar"
              @update:model-value="(v) => updateSystemSettings({ topBarShowThemeToggle: v })"
            />
          </div>

          <div class="set-divider"></div>

          <div class="set-row">
            <div>
              <div class="set-label">音量与电量状态图标</div>
              <div class="set-hint">模拟 macOS 顶部右侧系统状态图标</div>
            </div>
            <el-switch
              :model-value="systemSettings.topBarShowStatusIcons"
              :disabled="!systemSettings.showTopBar"
              @update:model-value="(v) => updateSystemSettings({ topBarShowStatusIcons: v })"
            />
          </div>

          <div class="set-divider"></div>

          <div class="set-row">
            <div>
              <div class="set-label">顶部时钟与日期</div>
              <div class="set-hint">在顶部最右侧显示实时日期与时间</div>
            </div>
            <el-switch
              :model-value="systemSettings.topBarShowClock"
              :disabled="!systemSettings.showTopBar"
              @update:model-value="(v) => updateSystemSettings({ topBarShowClock: v })"
            />
          </div>
        </div>

        <div class="set-card">
          <div class="topbar-menu-head">
            <div>
              <div class="set-block-title">自定义顶部左侧菜单项</div>
              <div class="set-hint">配置菜单名称与点击后打开的应用窗口或外部网址</div>
            </div>
            <el-button type="primary" size="small" @click="addTopBarMenuItem">+ 新增菜单项</el-button>
          </div>

          <div class="topbar-menu-list">
            <div
              v-for="(item, idx) in systemSettings.topBarMenuItems"
              :key="item.id"
              class="topbar-menu-row"
            >
              <el-input
                :model-value="item.label"
                size="small"
                placeholder="菜单名称"
                style="width: 120px"
                @update:model-value="(v) => updateTopBarMenuItem(idx, { label: v })"
              />
              <el-select
                :model-value="item.target"
                filterable
                allow-create
                default-first-option
                size="small"
                placeholder="选择打开模块或输入 https:// 网址"
                style="flex: 1"
                @update:model-value="(v) => updateTopBarMenuItem(idx, { target: v })"
              >
                <el-option
                  v-for="m in topBarTargetOptions"
                  :key="m.value"
                  :label="m.label"
                  :value="m.value"
                />
              </el-select>
              <div class="topbar-menu-ops">
                <el-button size="small" :disabled="idx === 0" @click="moveTopBarMenuItem(idx, -1)">
                  ↑
                </el-button>
                <el-button
                  size="small"
                  :disabled="idx === systemSettings.topBarMenuItems.length - 1"
                  @click="moveTopBarMenuItem(idx, 1)"
                >
                  ↓
                </el-button>
                <el-button size="small" type="danger" plain @click="removeTopBarMenuItem(idx)">
                  删除
                </el-button>
              </div>
            </div>
            <div v-if="!systemSettings.topBarMenuItems.length" class="set-hint">
              当前暂无顶部菜单项，点击右上角「+ 新增菜单项」添加。
            </div>
          </div>
        </div>
      </section>

      <!-- 3. 桌面与小组件 -->
      <section v-else-if="activeSection === 'widgets'" class="settings-section">
        <h2 class="sec-heading">桌面与小组件</h2>
        <p class="sec-desc">自由控制桌面右侧常驻小组件的显示与关闭，修改后立即生效。</p>

        <div class="set-card">
          <div class="set-row">
            <div>
              <div class="set-label">启用桌面小组件</div>
              <div class="set-hint">关闭后将隐藏桌面全部小组件，保持极简纯净桌面</div>
            </div>
            <el-switch
              :model-value="systemSettings.widgetsEnabled"
              @update:model-value="(v) => updateSystemSettings({ widgetsEnabled: v })"
            />
          </div>

          <div class="set-divider"></div>

          <div class="set-row">
            <div>
              <div class="set-label">时钟与日期问候卡片</div>
              <div class="set-hint">在桌面右上角展示实时时钟、日期与时段问候</div>
            </div>
            <el-switch
              :model-value="systemSettings.showClockWidget"
              :disabled="!systemSettings.widgetsEnabled"
              @update:model-value="(v) => updateSystemSettings({ showClockWidget: v })"
            />
          </div>

          <div class="set-divider"></div>

          <div class="set-row">
            <div>
              <div class="set-label">快捷便签卡片</div>
              <div class="set-hint">在桌面随手记录临时灵感、待办或常用命令</div>
            </div>
            <el-switch
              :model-value="systemSettings.showNoteWidget"
              :disabled="!systemSettings.widgetsEnabled"
              @update:model-value="(v) => updateSystemSettings({ showNoteWidget: v })"
            />
          </div>
        </div>
      </section>

      <!-- 3. 上传与存储限制 -->
      <section v-else-if="activeSection === 'upload'" class="settings-section">
        <h2 class="sec-heading">上传与存储限制</h2>
        <p class="sec-desc">统一约束文件中心、文章配图及项目资源库的上传大小、格式白名单与默认存储引擎。</p>

        <div class="set-card">
          <div class="set-row">
            <div>
              <div class="set-label">单文件最大上传限制 (MB)</div>
              <div class="set-hint">超过该体积的文件将在上传前直接拦截提示</div>
            </div>
            <el-input-number
              :model-value="systemSettings.uploadMaxSizeMB"
              :min="1"
              :max="500"
              :step="5"
              @update:model-value="(v) => updateSystemSettings({ uploadMaxSizeMB: Number(v) || 20 })"
            />
          </div>

          <div class="set-divider"></div>

          <div class="set-row">
            <div>
              <div class="set-label">默认存储引擎</div>
              <div class="set-hint">上传文件未显式指定存储类型时的默认目标</div>
            </div>
            <el-select
              :model-value="systemSettings.defaultStorageType"
              style="width: 150px"
              @update:model-value="(v) => updateSystemSettings({ defaultStorageType: v })"
            >
              <el-option label="本地存储 (local)" value="local" />
              <el-option label="阿里云 OSS (oss)" value="oss" />
              <el-option label="腾讯云 COS (cos)" value="cos" />
            </el-select>
          </div>
        </div>

        <div class="set-card">
          <div class="set-block-title">允许上传的文件格式白名单</div>
          <div class="ext-preset-groups">
            <el-button size="small" @click="addExtGroup(['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'])">
              + 常用图片
            </el-button>
            <el-button size="small" @click="addExtGroup(['mp4', 'mov', 'webm', 'mp3', 'wav'])">
              + 常用音视频
            </el-button>
            <el-button size="small" @click="addExtGroup(['pdf', 'md', 'txt', 'doc', 'docx', 'xls', 'xlsx'])">
              + 常用文档
            </el-button>
            <el-button size="small" @click="addExtGroup(['zip', 'rar', '7z', 'tar', 'gz'])">
              + 压缩包
            </el-button>
          </div>

          <div class="ext-tags-wrap">
            <el-tag
              v-for="ext in systemSettings.uploadAllowedExts"
              :key="ext"
              closable
              size="default"
              @close="removeExt(ext)"
            >
              .{{ ext }}
            </el-tag>
          </div>

          <div class="ext-add-row">
            <el-input
              v-model="newExtInput"
              size="small"
              placeholder="输入自定义扩展名（如：json、apk），回车添加"
              style="width: 280px"
              @keyup.enter="addCustomExt"
            />
            <el-button size="small" type="primary" @click="addCustomExt">添加后缀</el-button>
          </div>
        </div>
      </section>

      <!-- 4. 关于与重置 -->
      <section v-else-if="activeSection === 'about'" class="settings-section">
        <h2 class="sec-heading">关于与重置</h2>
        <p class="sec-desc">查看工作站基础运行环境，或一键恢复所有个性化配置为默认值。</p>

        <div class="set-card">
          <div class="set-row">
            <span class="set-label">工作站名称</span>
            <span class="set-val">RayCake 个人工作站</span>
          </div>
          <div class="set-divider"></div>
          <div class="set-row">
            <span class="set-label">后端 API 地址</span>
            <code class="set-code">{{ apiBaseUrl }}</code>
          </div>
          <div class="set-divider"></div>
          <div class="set-row">
            <div>
              <div class="set-label">恢复默认设置</div>
              <div class="set-hint">将壁纸、桌面组件开关与上传限制恢复为初始状态</div>
            </div>
            <el-button type="danger" plain @click="handleResetAll">恢复默认</el-button>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { uploadFile } from '../../api/file'
import {
  BUILTIN_WALLPAPERS,
  systemSettings,
  initSystemSettings,
  updateSystemSettings,
  resetSystemSettings,
} from '../../utils/settingsStore'

const activeSection = ref('appearance')
const themeMode = ref(
  document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
)
const customWpInput = ref(systemSettings.customWallpaperUrl || '')
const wpFileInputRef = ref(null)
const uploadingWp = ref(false)
const newExtInput = ref('')

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://192.168.1.3:8080/admin'
const apiOrigin = apiBaseUrl.replace(/\/admin\/?$/i, '')

const navTabs = [
  { key: 'appearance', label: '外观与壁纸', color: '#007aff' },
  { key: 'topbar', label: '顶部任务栏', color: '#5856d6' },
  { key: 'widgets', label: '桌面与小组件', color: '#34c759' },
  { key: 'upload', label: '上传与存储限制', color: '#ff9500' },
  { key: 'about', label: '关于与重置', color: '#8e8e93' },
]

const topBarTargetOptions = [
  { value: 'settings', label: '系统设置' },
  { value: 'workbench', label: '个人工作台' },
  { value: 'article', label: '博客应用（文章/留言板）' },
  { value: 'worklog', label: '工作日志 (Markdown)' },
  { value: 'log', label: '日志与数据' },
  { value: 'files', label: '文件中心' },
  { value: 'system', label: '系统管理' },
  { value: 'trash', label: '全局回收站' },
  { value: 'spotlight', label: '聚焦搜索 (Spotlight)' },
]

function addTopBarMenuItem() {
  const next = [
    ...(systemSettings.topBarMenuItems || []),
    { id: `tb_${Date.now()}`, label: '新菜单', target: 'workbench' },
  ]
  updateSystemSettings({ topBarMenuItems: next })
}

function updateTopBarMenuItem(idx, patch) {
  const next = (systemSettings.topBarMenuItems || []).map((item, i) =>
    i === idx ? { ...item, ...patch } : item
  )
  updateSystemSettings({ topBarMenuItems: next })
}

function moveTopBarMenuItem(idx, delta) {
  const list = [...(systemSettings.topBarMenuItems || [])]
  const targetIdx = idx + delta
  if (targetIdx < 0 || targetIdx >= list.length) return
  const [moved] = list.splice(idx, 1)
  list.splice(targetIdx, 0, moved)
  updateSystemSettings({ topBarMenuItems: list })
}

function removeTopBarMenuItem(idx) {
  const next = (systemSettings.topBarMenuItems || []).filter((_, i) => i !== idx)
  updateSystemSettings({ topBarMenuItems: next })
}

const dockPositionOptions = [
  { value: 'bottom-center', label: '底部居中' },
  { value: 'bottom-left', label: '底部靠左' },
  { value: 'bottom-right', label: '底部靠右' },
  { value: 'top-center', label: '顶部居中' },
  { value: 'left', label: '屏幕左侧' },
  { value: 'right', label: '屏幕右侧' },
]

function selectDockPosition(pos) {
  updateSystemSettings({ dockPosition: pos })
  ElMessage.success('已更新 Dock 菜单栏位置')
}

function applyTheme(mode) {
  if (mode === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark')
    document.documentElement.classList.add('dark')
    localStorage.setItem('raycake_theme', 'dark')
  } else {
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.classList.remove('dark')
    localStorage.setItem('raycake_theme', 'light')
  }
  ElMessage.success(mode === 'dark' ? '已切换为暗黑工作站模式' : '已切换为浅色默认模式')
}

function selectPresetWallpaper(id) {
  updateSystemSettings({ wallpaperId: id })
  ElMessage.success('已应用壁纸')
}

function applyCustomWallpaperUrl() {
  const url = customWpInput.value.trim()
  if (!url) {
    ElMessage.warning('请输入有效的图片 URL')
    return
  }
  updateSystemSettings({ wallpaperId: 'custom', customWallpaperUrl: url })
  ElMessage.success('已应用自定义壁纸')
}

function triggerWallpaperUpload() {
  wpFileInputRef.value?.click()
}

async function handleWallpaperFileChange(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  uploadingWp.value = true
  try {
    const res = await uploadFile(file, { remark: '桌面个性化壁纸' })
    const rawPath = res?.data?.file_path || res?.data?.url || res?.data?.path || ''
    if (!rawPath) {
      ElMessage.error('上传成功但未返回壁纸地址')
      return
    }
    const fullUrl = /^https?:\/\//i.test(rawPath)
      ? rawPath
      : `${apiOrigin}${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`
    customWpInput.value = fullUrl
    await updateSystemSettings({ wallpaperId: 'custom', customWallpaperUrl: fullUrl })
    ElMessage.success('壁纸上传并应用成功')
  } catch (err) {
    ElMessage.error(err?.msg || err?.message || '壁纸上传失败')
  } finally {
    uploadingWp.value = false
  }
}

function addExtGroup(exts) {
  const merged = Array.from(new Set([...(systemSettings.uploadAllowedExts || []), ...exts]))
  updateSystemSettings({ uploadAllowedExts: merged })
  ElMessage.success('已追加格式白名单')
}

function addCustomExt() {
  const clean = newExtInput.value.trim().toLowerCase().replace(/^\./, '')
  if (!clean) return
  if (systemSettings.uploadAllowedExts.includes(clean)) {
    ElMessage.info(`.${clean} 已在白名单中`)
    newExtInput.value = ''
    return
  }
  updateSystemSettings({
    uploadAllowedExts: [...systemSettings.uploadAllowedExts, clean],
  })
  newExtInput.value = ''
}

function removeExt(ext) {
  updateSystemSettings({
    uploadAllowedExts: systemSettings.uploadAllowedExts.filter((e) => e !== ext),
  })
}

async function handleResetAll() {
  try {
    await ElMessageBox.confirm('确定将所有个性化设置与上传限制恢复为默认值吗？', '恢复默认', {
      type: 'warning',
      confirmButtonText: '恢复默认',
      cancelButtonText: '取消',
    })
    await resetSystemSettings()
    customWpInput.value = ''
    ElMessage.success('已恢复默认设置')
  } catch {
    // 取消
  }
}

onMounted(() => {
  initSystemSettings()
})
</script>

<style scoped>
.settings-app {
  display: flex;
  height: 100%;
  background: #f5f6f8;
  color: #111113;
  font-family: var(--mac-font);
}

.settings-sidebar {
  width: 210px;
  flex-shrink: 0;
  background: #ffffff;
  border-right: 1px solid #eceef2;
  padding: 18px 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.settings-brand {
  padding: 0 8px;
}

.settings-title {
  font-size: 15px;
  font-weight: 700;
}

.settings-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: #86868b;
}

.settings-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.settings-nav-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 10px;
  border-radius: 9px;
  font-size: 13.5px;
  font-weight: 500;
  color: #3a3a3c;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.settings-nav-item:hover {
  background: #f3f4f6;
}

.settings-nav-item.active {
  background: #eef0f4;
  color: #111113;
  font-weight: 600;
}

.nav-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
}

.settings-main {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  padding: 22px 26px 32px;
}

.settings-section {
  max-width: 760px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sec-heading {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
}

.sec-desc {
  margin: -6px 0 4px;
  font-size: 12.5px;
  color: #6e6e73;
}

.set-card {
  background: #ffffff;
  border: 1px solid #eceef2;
  border-radius: 14px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.set-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.set-label {
  font-size: 13.5px;
  font-weight: 600;
}

.set-hint {
  margin-top: 2px;
  font-size: 12px;
  color: #86868b;
}

.set-val {
  font-size: 13px;
  color: #6e6e73;
}

.set-code {
  padding: 3px 8px;
  border-radius: 6px;
  background: rgba(0, 122, 255, 0.08);
  color: #0066d6;
  font-size: 12px;
}

.set-divider {
  height: 1px;
  background: #f0f1f4;
}

.set-block-title {
  font-size: 13.5px;
  font-weight: 700;
}

.dock-pos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(108px, 1fr));
  gap: 10px;
}

.dock-pos-card {
  border: 1.5px solid #e5e7eb;
  border-radius: 11px;
  padding: 8px;
  cursor: pointer;
  background: #f8f9fb;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.dock-pos-card.active {
  border-color: #007aff;
  background: #f0f6ff;
}

.dock-pos-preview {
  width: 100%;
  height: 46px;
  border-radius: 7px;
  background: #e5e8ef;
  position: relative;
}

.dock-pos-bar {
  position: absolute;
  border-radius: 99px;
  background: #007aff;
}

.prev-bottom-center .dock-pos-bar {
  bottom: 5px;
  left: 50%;
  transform: translateX(-50%);
  width: 44%;
  height: 6px;
}

.prev-bottom-left .dock-pos-bar {
  bottom: 5px;
  left: 6px;
  width: 44%;
  height: 6px;
}

.prev-bottom-right .dock-pos-bar {
  bottom: 5px;
  right: 6px;
  width: 44%;
  height: 6px;
}

.prev-top-center .dock-pos-bar {
  top: 5px;
  left: 50%;
  transform: translateX(-50%);
  width: 44%;
  height: 6px;
}

.prev-left .dock-pos-bar {
  left: 5px;
  top: 50%;
  transform: translateY(-50%);
  width: 6px;
  height: 58%;
}

.prev-right .dock-pos-bar {
  right: 5px;
  top: 50%;
  transform: translateY(-50%);
  width: 6px;
  height: 58%;
}

.dock-pos-label {
  font-size: 12px;
  font-weight: 600;
  color: #3a3a3c;
}

.wallpaper-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
  gap: 12px;
}

.wp-card {
  border: 2px solid transparent;
  border-radius: 12px;
  padding: 5px;
  cursor: pointer;
  background: #f8f9fb;
  transition: border-color 0.15s ease, transform 0.15s ease;
}

.wp-card:hover {
  transform: translateY(-2px);
}

.wp-card.active {
  border-color: #007aff;
  background: #f0f6ff;
}

.wp-thumb {
  height: 78px;
  border-radius: 8px;
}

.wp-name {
  margin-top: 6px;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  color: #3a3a3c;
}

.custom-wp-bar {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 4px;
}

.ext-preset-groups {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.ext-tags-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  padding: 10px;
  border-radius: 10px;
  background: #f8f9fb;
  min-height: 44px;
}

.ext-add-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.topbar-menu-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.topbar-menu-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.topbar-menu-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.topbar-menu-ops {
  display: flex;
  align-items: center;
  gap: 4px;
}
</style>
