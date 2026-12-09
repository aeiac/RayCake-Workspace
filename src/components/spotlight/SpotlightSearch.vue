<template>
  <teleport to="body">
    <div v-if="visible" class="spotlight-mask" @mousedown.self="close">
      <div class="spotlight-box">
        <div class="spotlight-input-row">
          <svg class="search-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            class="spotlight-input"
            placeholder="Spotlight 搜索：应用、文章、Markdown 工作日志..."
            @input="onQueryChange"
            @keydown.down.prevent="moveActive(1)"
            @keydown.up.prevent="moveActive(-1)"
            @keydown.enter.prevent="confirmActive"
            @keydown.esc.prevent="close"
          />
          <kbd class="kbd-hint">ESC</kbd>
        </div>

        <div class="spotlight-results" v-if="flatResults.length || searching">
          <div v-if="searching" class="spotlight-loading">正在检索数据...</div>

          <div
            v-for="(item, idx) in flatResults"
            :key="item.key"
            class="result-item"
            :class="{ active: activeIdx === idx }"
            @mouseenter="activeIdx = idx"
            @click="selectItem(item)"
          >
            <span class="result-badge" :class="`badge-${item.group}`">{{ item.groupLabel }}</span>
            <span class="result-title">{{ item.title }}</span>
            <span class="result-sub">{{ item.sub }}</span>
          </div>
        </div>

        <div v-else-if="query.trim()" class="spotlight-empty">
          未找到与「{{ query }}」匹配的应用或文档
        </div>
      </div>
    </div>
  </teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { getArticleList, extractPaginateData } from '../../api/article'
import { getWorkLogList } from '../../api/worklog'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:visible', 'open-module'])

const inputRef = ref(null)
const query = ref('')
const activeIdx = ref(0)
const searching = ref(false)

const articleHits = ref([])
const worklogHits = ref([])

const builtInApps = [
  { key: 'app-workbench', group: 'app', groupLabel: '应用', title: '工作台', sub: '个人成长、待办、日历、目标、健康与复盘', moduleKey: 'workbench' },
  { key: 'app-article', group: 'app', groupLabel: '应用', title: '文章管理', sub: '文章列表 / 创作 / 分类 / 标签', moduleKey: 'article' },
  { key: 'app-worklog', group: 'app', groupLabel: '应用', title: '工作日志', sub: 'Markdown 分栏文档工作台', moduleKey: 'worklog' },
  { key: 'app-guestbook', group: 'app', groupLabel: '应用', title: '留言板', sub: '访客留言审核与回复', moduleKey: 'guestbook' },
  { key: 'app-log', group: 'app', groupLabel: '应用', title: '日志', sub: '文章/系统数据可视化与操作日志', moduleKey: 'log' },
  { key: 'app-system', group: 'app', groupLabel: '应用', title: '系统管理', sub: '黑名单 / 游客 / 菜单管理', moduleKey: 'system' },
  { key: 'app-files', group: 'app', groupLabel: '应用', title: '文件夹（文件中心）', sub: '文件上传、图片预览与外链管理', moduleKey: 'files' },
  { key: 'app-trash', group: 'app', groupLabel: '应用', title: '垃圾桶（回收站）', sub: '统一还原或彻底清理已删除数据', moduleKey: 'trash' },
  { key: 'app-home', group: 'app', groupLabel: '应用', title: '设置', sub: '个人资料与账户信息', moduleKey: 'home' },
]

const flatResults = computed(() => {
  const q = query.value.trim().toLowerCase()
  const apps = q
    ? builtInApps.filter(a => a.title.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q))
    : builtInApps

  return [...apps, ...articleHits.value, ...worklogHits.value]
})

let searchTimer = null
function onQueryChange() {
  activeIdx.value = 0
  clearTimeout(searchTimer)
  const q = query.value.trim()
  if (!q) {
    articleHits.value = []
    worklogHits.value = []
    searching.value = false
    return
  }

  searching.value = true
  searchTimer = setTimeout(async () => {
    try {
      const [artRes, wlRes] = await Promise.allSettled([
        getArticleList({ title: q, per_page: 5 }),
        getWorkLogList({ keyword: q, per_page: 5 }),
      ])

      if (artRes.status === 'fulfilled' && artRes.value?.code === 200) {
        const list = extractPaginateData(artRes.value.data).data
        articleHits.value = list.map(a => ({
          key: `art-${a.id}`,
          group: 'article',
          groupLabel: '文章',
          title: a.title || '无标题文章',
          sub: a.slug || '',
          moduleKey: 'article',
          moduleTitle: '文章管理',
        }))
      } else {
        articleHits.value = []
      }

      if (wlRes.status === 'fulfilled' && wlRes.value?.code === 200) {
        const list = extractPaginateData(wlRes.value.data).data
        worklogHits.value = list.map(w => ({
          key: `wl-${w.id}`,
          group: 'worklog',
          groupLabel: '工作日志',
          title: w.title || '无标题文档',
          sub: 'Markdown 文档',
          moduleKey: 'worklog',
          moduleTitle: '工作日志',
        }))
      } else {
        worklogHits.value = []
      }
    } finally {
      searching.value = false
    }
  }, 240)
}

function moveActive(step) {
  const len = flatResults.value.length
  if (!len) return
  activeIdx.value = (activeIdx.value + step + len) % len
}

function confirmActive() {
  const item = flatResults.value[activeIdx.value]
  if (item) selectItem(item)
}

function selectItem(item) {
  emit('open-module', {
    moduleKey: item.moduleKey,
    title: item.moduleTitle || item.title,
  })
  close()
}

function close() {
  emit('update:visible', false)
}

watch(
  () => props.visible,
  (val) => {
    if (val) {
      query.value = ''
      articleHits.value = []
      worklogHits.value = []
      activeIdx.value = 0
      nextTick(() => {
        inputRef.value?.focus()
      })
    }
  }
)
</script>

<style scoped>
.spotlight-mask {
  position: fixed;
  inset: 0;
  z-index: 4500;
  background: rgba(0, 0, 0, 0.22);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 15vh;
}

.spotlight-box {
  width: min(620px, 90vw);
  border-radius: 16px;
  background: rgba(250, 250, 252, 0.9);
  backdrop-filter: blur(28px) saturate(180%);
  box-shadow:
    0 24px 64px rgba(0, 0, 0, 0.32),
    0 0 0 0.5px rgba(255, 255, 255, 0.7) inset,
    0 0 0 1px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  font-family: var(--mac-font);
}

.spotlight-input-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
}

.search-icon {
  color: #6e6e73;
  flex-shrink: 0;
}

.spotlight-input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  font-size: 17px;
  color: #1d1d1f;
  font-family: var(--mac-font);
}

.spotlight-input::placeholder {
  color: #8e8e93;
}

.kbd-hint {
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(0, 0, 0, 0.07);
  color: #6e6e73;
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.spotlight-results {
  max-height: 360px;
  overflow-y: auto;
  padding: 8px;
}

.spotlight-loading,
.spotlight-empty {
  padding: 18px;
  text-align: center;
  font-size: 13px;
  color: #8e8e93;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 9px;
  cursor: pointer;
  transition: background 0.12s ease;
}

.result-item.active {
  background: #007aff;
  color: #ffffff;
}

.result-badge {
  padding: 2px 7px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
}

.badge-app {
  background: rgba(0, 122, 255, 0.14);
  color: #007aff;
}

.badge-article {
  background: rgba(88, 86, 214, 0.14);
  color: #5856d6;
}

.badge-worklog {
  background: rgba(52, 199, 89, 0.14);
  color: #248a3d;
}

.result-item.active .result-badge {
  background: rgba(255, 255, 255, 0.24);
  color: #ffffff;
}

.result-title {
  font-size: 14px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.result-sub {
  margin-left: auto;
  font-size: 12px;
  color: #8e8e93;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 220px;
}

.result-item.active .result-sub {
  color: rgba(255, 255, 255, 0.82);
}
</style>
