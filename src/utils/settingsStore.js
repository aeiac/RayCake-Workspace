import { reactive } from 'vue'
import { loadWorkbench, saveWorkbenchModule } from '../api/workbench'

const STORAGE_KEY = 'raycake_system_settings_v1'

export const BUILTIN_WALLPAPERS = [
  {
    id: 'default',
    name: '默认经典壁纸',
    type: 'default',
    value: '',
    preview: '/login-back.jpg',
  },
  {
    id: 'sonoma-blue',
    name: 'Sonoma 晨蓝',
    type: 'gradient',
    value: 'linear-gradient(135deg, #0f2027 0%, #203a43 45%, #2c5364 100%)',
  },
  {
    id: 'ventura-sunset',
    name: 'Ventura 晚霞',
    type: 'gradient',
    value: 'linear-gradient(135deg, #1d2671 0%, #c33764 55%, #f79d65 100%)',
  },
  {
    id: 'sequoia-forest',
    name: 'Sequoia 森绿',
    type: 'gradient',
    value: 'linear-gradient(135deg, #0b241d 0%, #164e3f 50%, #2d7a64 100%)',
  },
  {
    id: 'midnight-violet',
    name: '暗夜紫灰',
    type: 'gradient',
    value: 'linear-gradient(135deg, #12121a 0%, #231f38 52%, #3a2d5c 100%)',
  },
  {
    id: 'mist-silver',
    name: '极简雾银',
    type: 'gradient',
    value: 'linear-gradient(135deg, #cfd9df 0%, #e2ebf0 55%, #b8c6db 100%)',
  },
]

export const DEFAULT_SETTINGS = {
  // 外观与壁纸
  wallpaperId: 'default',
  customWallpaperUrl: '',
  wallpaperBlur: 0, // 0 ~ 16 px
  wallpaperDim: 0, // 0 ~ 60 %
  dockPosition: 'bottom-center', // bottom-center | bottom-left | bottom-right | top-center | left | right

  // 顶部任务栏个性化
  showTopBar: true,
  topBarShowSearch: true,
  topBarShowThemeToggle: true,
  topBarShowStatusIcons: true,
  topBarShowClock: true,
  topBarMenuItems: [
    { id: 'tb_1', label: '设置', target: 'settings' },
    { id: 'tb_2', label: '日志', target: 'log' },
    { id: 'tb_3', label: '工作台', target: 'workbench' },
    { id: 'tb_4', label: '博客应用', target: 'article' },
    { id: 'tb_5', label: '系统', target: 'system' },
  ],

  // 桌面与小组件
  widgetsEnabled: true,
  showClockWidget: true,
  showNoteWidget: true,

  // 上传与存储限制
  uploadMaxSizeMB: 20,
  uploadAllowedExts: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'mp4', 'mov', 'webm', 'pdf', 'md', 'txt', 'doc', 'docx', 'zip'],
  defaultStorageType: 'local',
}

function readLocalSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw)
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      uploadAllowedExts: Array.isArray(parsed?.uploadAllowedExts)
        ? parsed.uploadAllowedExts
        : [...DEFAULT_SETTINGS.uploadAllowedExts],
      topBarMenuItems: Array.isArray(parsed?.topBarMenuItems)
        ? parsed.topBarMenuItems
        : DEFAULT_SETTINGS.topBarMenuItems.map((m) => ({ ...m })),
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export const systemSettings = reactive(readLocalSettings())

function writeLocalSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...systemSettings }))
  } catch {
    // 忽略存储异常
  }
}

let syncedFromRemote = false

export async function initSystemSettings() {
  if (syncedFromRemote) return
  syncedFromRemote = true
  try {
    const res = await loadWorkbench()
    const remote = res?.data?.modules?.settings
    if (remote && typeof remote === 'object') {
      Object.assign(systemSettings, DEFAULT_SETTINGS, remote)
      if (!Array.isArray(systemSettings.uploadAllowedExts)) {
        systemSettings.uploadAllowedExts = [...DEFAULT_SETTINGS.uploadAllowedExts]
      }
      if (!Array.isArray(systemSettings.topBarMenuItems)) {
        systemSettings.topBarMenuItems = DEFAULT_SETTINGS.topBarMenuItems.map((m) => ({ ...m }))
      }
      writeLocalSettings()
    }
  } catch {
    // 后端未就绪时保留本地配置
  }
}

export async function updateSystemSettings(patch = {}) {
  Object.assign(systemSettings, patch)
  writeLocalSettings()
  try {
    await saveWorkbenchModule('settings', { ...systemSettings })
  } catch {
    // 静默容错，本地已生效
  }
}

export async function resetSystemSettings() {
  Object.assign(systemSettings, {
    ...DEFAULT_SETTINGS,
    uploadAllowedExts: [...DEFAULT_SETTINGS.uploadAllowedExts],
    topBarMenuItems: DEFAULT_SETTINGS.topBarMenuItems.map((m) => ({ ...m })),
  })
  writeLocalSettings()
  try {
    await saveWorkbenchModule('settings', { ...systemSettings })
  } catch {
    // 忽略
  }
}

/** 获取当前生效的桌面壁纸样式 */
export function resolveWallpaperStyle() {
  if (systemSettings.wallpaperId === 'custom' && systemSettings.customWallpaperUrl) {
    return {
      backgroundImage: `url("${systemSettings.customWallpaperUrl}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    }
  }
  const preset = BUILTIN_WALLPAPERS.find((w) => w.id === systemSettings.wallpaperId)
  if (!preset || preset.type === 'default') {
    return null
  }
  return {
    background: preset.value,
  }
}
