<template>
  <div class="wb-stack">
    <div class="wb-card">
      <div class="panel-head">
        <div>
          <div class="kicker">收藏 · 摘录 · 书签</div>
          <h2 class="panel-title">统一资料库</h2>
        </div>
        <button type="button" class="dark-btn" @click="showAdd = true">+ 新增资料</button>
      </div>

      <div class="filter-row">
        <el-radio-group v-model="typeFilter" size="small">
          <el-radio-button value="">全部</el-radio-button>
          <el-radio-button value="收藏">收藏</el-radio-button>
          <el-radio-button value="摘录">摘录</el-radio-button>
          <el-radio-button value="书签">书签</el-radio-button>
        </el-radio-group>
        <el-input
          v-model="keyword"
          placeholder="搜索标题、来源或备注..."
          clearable
          size="small"
          style="width: 240px"
        />
      </div>
    </div>

    <div class="res-grid" v-if="filteredResources.length">
      <div class="wb-card res-card" v-for="item in filteredResources" :key="item.id">
        <div class="res-top">
          <div class="res-head-left">
            <div class="site-icon-box">
              <img
                v-if="getFaviconUrl(item)"
                :src="getFaviconUrl(item)"
                :alt="item.title"
                class="site-favicon"
                @error="handleIconError(item)"
              />
              <span v-else class="site-fallback">{{ getFallbackChar(item) }}</span>
            </div>
            <span class="res-badge">{{ item.type || '收藏' }}</span>
          </div>
          <button type="button" class="del-btn" @click="$emit('delete-resource', item.id)">删除</button>
        </div>
        <div class="res-title">{{ item.title }}</div>
        <div v-if="item.note" class="res-note">{{ item.note }}</div>
        <div class="res-foot">
          <a
            v-if="item.url"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            class="res-link"
          >
            {{ getDomain(item.url) || '打开链接' }} ↗
          </a>
          <span v-else class="res-date">{{ item.createdAt }}</span>
        </div>
      </div>
    </div>
    <div v-else class="wb-card empty-tip">资料库还是空的，点击右上角「+ 新增资料」收藏常用文档与链接</div>

    <el-dialog v-model="showAdd" title="新增资料" width="460px" append-to-body destroy-on-close>
      <el-form label-width="80px">
        <el-form-item label="资料标题">
          <el-input v-model="form.title" placeholder="例如：Laravel 13 官方文档" maxlength="100" />
        </el-form-item>
        <el-form-item label="分类">
          <el-radio-group v-model="form.type">
            <el-radio value="收藏">收藏</el-radio>
            <el-radio value="摘录">摘录</el-radio>
            <el-radio value="书签">书签</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="链接 URL">
          <div class="url-preview-row">
            <div class="site-icon-box">
              <img
                v-if="previewFavicon"
                :src="previewFavicon"
                alt="站点图标"
                class="site-favicon"
                @error="previewIconError = true"
              />
              <span v-else class="site-fallback">{{ form.title ? form.title[0] : '🔗' }}</span>
            </div>
            <el-input
              v-model="form.url"
              placeholder="输入 https://... 自动获取站点图标"
              maxlength="255"
              @input="previewIconError = false"
            />
          </div>
        </el-form-item>
        <el-form-item label="摘录/备注">
          <el-input v-model="form.note" type="textarea" :rows="3" placeholder="可选备注说明" maxlength="500" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAdd = false">取消</el-button>
        <el-button type="primary" @click="submitAdd">保存资料</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  resources: { type: Array, default: () => [] },
})

const emit = defineEmits(['add-resource', 'delete-resource'])

const typeFilter = ref('')
const keyword = ref('')
const showAdd = ref(false)
const previewIconError = ref(false)
const iconStageMap = reactive({})
const form = reactive({
  title: '',
  type: '书签',
  url: '',
  note: '',
})

function parseUrlInfo(rawUrl) {
  if (!rawUrl || !String(rawUrl).trim()) return null
  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`
    const parsed = new URL(normalized)
    return { origin: parsed.origin, hostname: parsed.hostname, href: parsed.href }
  } catch {
    return null
  }
}

function getDomain(rawUrl) {
  return parseUrlInfo(rawUrl)?.hostname || ''
}

function getFaviconUrl(item) {
  const info = parseUrlInfo(item.url)
  if (!info) return ''
  const stage = iconStageMap[item.id] || 0
  if (stage === 0) return `${info.origin}/favicon.ico`
  if (stage === 1) return `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(info.hostname)}`
  return ''
}

function handleIconError(item) {
  const current = iconStageMap[item.id] || 0
  iconStageMap[item.id] = current + 1
}

function getFallbackChar(item) {
  const domain = getDomain(item.url)
  if (domain) return domain[0].toUpperCase()
  return (item.title || '资')[0].toUpperCase()
}

const previewFavicon = computed(() => {
  if (previewIconError.value) return ''
  const info = parseUrlInfo(form.url)
  return info ? `${info.origin}/favicon.ico` : ''
})

const filteredResources = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return props.resources.filter(item => {
    const matchType = !typeFilter.value || item.type === typeFilter.value
    const matchKw =
      !kw ||
      String(item.title || '').toLowerCase().includes(kw) ||
      String(item.note || '').toLowerCase().includes(kw)
    return matchType && matchKw
  })
})

function submitAdd() {
  if (!form.title.trim()) {
    ElMessage.warning('请输入资料标题')
    return
  }
  const info = parseUrlInfo(form.url)
  emit('add-resource', {
    id: Date.now(),
    title: form.title.trim(),
    type: form.type,
    url: info ? info.href : form.url.trim(),
    note: form.note.trim(),
    createdAt: new Date().toISOString().slice(0, 10),
  })
  form.title = ''
  form.url = ''
  form.note = ''
  previewIconError.value = false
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

.filter-row {
  margin-top: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.res-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 14px;
}

.res-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.res-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.res-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.site-icon-box {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: #f2f3f5;
  border: 1px solid #e5e7eb;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.site-favicon {
  width: 20px;
  height: 20px;
  object-fit: contain;
  display: block;
}

.site-fallback {
  font-size: 12px;
  font-weight: 700;
  color: #6e6e73;
}

.url-preview-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.res-badge {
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

.res-title {
  font-size: 14.5px;
  font-weight: 600;
  color: #111113;
}

.res-note {
  font-size: 12.5px;
  color: #6e6e73;
  line-height: 1.5;
}

.res-foot {
  margin-top: auto;
  padding-top: 6px;
  font-size: 12px;
}

.res-link {
  color: #007aff;
  text-decoration: none;
  font-weight: 500;
}

.res-link:hover {
  text-decoration: underline;
}

.res-date {
  color: #8e8e93;
}

.empty-tip {
  padding: 36px 0;
  text-align: center;
  font-size: 13px;
  color: #8e8e93;
}
</style>
