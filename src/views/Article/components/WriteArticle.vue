<template>
  <div class="mac-page write-page">
    <div class="mac-toolbar-card editor-header">
      <el-input
        v-model="article.title"
        placeholder="文章标题（必填）"
        class="input-title"
        clearable
        maxlength="200"
      />

      <el-input
        v-model="article.slug"
        placeholder="文章 Slug（必填，URL标识）"
        class="input-slug"
        clearable
        maxlength="255"
      >
        <template #append>
          <el-button @click="generateSlug" title="根据标题或时间戳生成 Slug">生成</el-button>
        </template>
      </el-input>

      <el-cascader
        v-model="article.type_id"
        :options="categoryTree"
        :props="cascaderProps"
        placeholder="选择一级/二级分类"
        clearable
        class="select-category"
      />

      <el-select
        v-model="article.tag_ids"
        multiple
        filterable
        collapse-tags
        collapse-tags-tooltip
        placeholder="选择标签（可多选）"
        class="select-tags"
      >
        <el-option
          v-for="tag in activeTags"
          :key="tag.id"
          :label="tag.name"
          :value="tag.id"
        />
      </el-select>

      <el-select v-model="article.status" placeholder="发布状态" class="select-status">
        <el-option
          v-for="item in ARTICLE_STATUS_OPTIONS"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>

      <el-input
        v-model="article.secret"
        placeholder="访问密码（可选）"
        class="input-secret"
        maxlength="16"
        clearable
      />

      <div class="action-buttons">
        <el-button type="info" :loading="submitting" @click="submitWithStatus(ARTICLE_STATUS.DRAFT)">
          存为草稿
        </el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          按所选状态提交
        </el-button>
        <el-button type="success" :loading="submitting" @click="submitWithStatus(ARTICLE_STATUS.PUBLISHED)">
          立即发布
        </el-button>
        <el-button type="warning" @click="dialogVisible = true">定时发布</el-button>
        <el-button type="danger" @click="confirmReset">重置</el-button>
      </div>
    </div>

    <!-- 定时发布弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      title="定时发布"
      width="400px"
      append-to-body
      @close="resetSchedule"
    >
      <el-date-picker
        v-model="scheduleTime"
        type="datetime"
        placeholder="选择定时发布时间"
        value-format="YYYY-MM-DD HH:mm:ss"
        class="date-picker"
        :disabled-date="disabledDate"
      />
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmSchedule">
          确认定时发布
        </el-button>
      </template>
    </el-dialog>

    <div class="word-shell">
      <!-- Word 顶部 Ribbon 工具栏 -->
      <div class="word-toolbar-bar">
        <Toolbar :editor="editorRef" class="word-toolbar" />
      </div>

      <!-- Word 灰色画布 + 居中 A4 白色纸张 -->
      <div class="word-canvas">
        <div class="word-paper">
          <input
            v-model="article.title"
            type="text"
            class="word-doc-title"
            placeholder="请输入文章标题..."
            maxlength="200"
          />
          <div class="word-doc-divider"></div>
          <Editor
            v-model="article.content"
            :default-config="editorConfig"
            @onCreated="handleCreated"
            class="word-editor"
          />
        </div>
      </div>

      <!-- Word 底部状态栏 -->
      <div class="word-statusbar">
        <div class="status-left">
          <span>字数：{{ wordCount }}</span>
          <span class="status-sep">|</span>
          <span>状态：{{ currentStatusLabel }}</span>
        </div>
        <div class="status-right">
          <span>页面视图</span>
          <span class="status-sep">|</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import '@wangeditor/editor/dist/css/style.css'
import {
  ARTICLE_STATUS,
  ARTICLE_STATUS_OPTIONS,
  getArticleStatusMeta,
  addArticle,
  getArticleTypeTree,
  getAllActiveTags,
} from '../../../api/article'

const article = ref({
  title: '',
  slug: '',
  type_id: null,
  tag_ids: [],
  status: ARTICLE_STATUS.PUBLISHED,
  secret: '',
  published_at: null,
  content: '',
})

const categoryTree = ref([])
const activeTags = ref([])
const submitting = ref(false)

const cascaderProps = {
  value: 'id',
  label: 'type_name',
  children: 'children',
  checkStrictly: true,
  emitPath: false,
}

const editorRef = shallowRef(null)
const dialogVisible = ref(false)
const scheduleTime = ref(null)

const wordCount = computed(() => {
  const plain = (article.value.content || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, '')
  return plain.length
})

const currentStatusLabel = computed(() =>
  getArticleStatusMeta(article.value.status).label
)

const editorConfig = {
  placeholder: '在此处开始撰写正文内容...',
}

async function loadMetaOptions() {
  try {
    const [treeRes, tagsRes] = await Promise.all([
      getArticleTypeTree({ status: 'active' }),
      getAllActiveTags(),
    ])
    if (treeRes?.code === 200) {
      categoryTree.value = treeRes.data?.tree || []
    }
    if (tagsRes?.code === 200) {
      activeTags.value = tagsRes.data?.list || []
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '加载分类或标签失败')
  }
}

function handleCreated(editor) {
  editorRef.value = editor
}

onBeforeUnmount(() => {
  if (editorRef.value) {
    editorRef.value.destroy()
    editorRef.value = null
  }
})

function generateSlug() {
  const raw = (article.value.title || '').trim().toLowerCase()
  const ascii = raw
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  const suffix = Date.now().toString(36).slice(-5)
  article.value.slug = ascii ? `${ascii}-${suffix}` : `post-${suffix}`
}

function validateBeforeSubmit() {
  if (!article.value.title.trim()) {
    ElMessage.warning('请输入文章标题')
    return false
  }
  if (!article.value.slug.trim()) {
    ElMessage.warning('请输入文章 Slug（或点击右侧“生成”按钮）')
    return false
  }
  if (!article.value.content || article.value.content === '<p><br></p>') {
    ElMessage.warning('请输入文章内容')
    return false
  }
  return true
}

async function doSubmit(overrideStatus = null, publishedAt = null) {
  if (!validateBeforeSubmit()) return

  submitting.value = true
  try {
    const statusToUse = overrideStatus !== null ? overrideStatus : Number(article.value.status)
    const payload = {
      title: article.value.title.trim(),
      slug: article.value.slug.trim(),
      content: article.value.content,
      status: statusToUse,
      tag_ids: article.value.tag_ids,
    }
    if (article.value.type_id) {
      payload.type_id = Number(article.value.type_id)
    }
    if (article.value.secret && article.value.secret.trim()) {
      payload.secret = article.value.secret.trim()
    }
    if (publishedAt) {
      payload.published_at = publishedAt
    }

    const res = await addArticle(payload)
    if (res?.code === 200) {
      ElMessage.success('文章保存成功')
      dialogVisible.value = false
      resetArticle(false)
    } else {
      ElMessage.error(res?.msg || '文章保存失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '文章保存失败')
  } finally {
    submitting.value = false
  }
}

function handleSubmit() {
  doSubmit()
}

function submitWithStatus(status) {
  article.value.status = status
  doSubmit(status)
}

function confirmSchedule() {
  if (!scheduleTime.value) {
    ElMessage.warning('请选择定时发布时间')
    return
  }
  doSubmit(ARTICLE_STATUS.SCHEDULED, scheduleTime.value)
}

function resetSchedule() {
  scheduleTime.value = null
}

function disabledDate(time) {
  return time.getTime() < Date.now() - 86400000
}

function confirmReset() {
  ElMessageBox.confirm('确定要清空所有已填写内容并重置表单吗？', '确认重置', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      resetArticle(true)
    })
    .catch(() => {})
}

function resetArticle(showTip = false) {
  article.value = {
    title: '',
    slug: '',
    type_id: null,
    tag_ids: [],
    status: ARTICLE_STATUS.PUBLISHED,
    secret: '',
    published_at: null,
    content: '',
  }
  if (showTip) {
    ElMessage.success('表单已重置')
  }
}

onMounted(() => {
  loadMetaOptions()
})
</script>

<style scoped>
.write-page {
  height: 100%;
  color: var(--mac-text-primary, #1d1d1f);
}

.editor-header {
  justify-content: flex-start;
}

.input-title {
  width: 220px;
}

.input-slug {
  width: 250px;
}

.select-category {
  width: 200px;
}

.select-tags {
  width: 220px;
}

.select-status {
  width: 130px;
}

.input-secret {
  width: 150px;
}

.action-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.word-shell {
  flex: 1;
  min-height: 500px;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  background: #e9ecf0;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06), 0 0 0 0.5px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.word-toolbar-bar {
  background: #f7f8fa;
  border-bottom: 1px solid #dcdfe6;
  padding: 2px 12px;
  flex-shrink: 0;
}

.word-toolbar :deep(.w-e-bar) {
  background: transparent;
  justify-content: center;
}

.word-canvas {
  flex: 1;
  overflow-y: auto;
  padding: 26px 24px 36px;
  background: #e9ecf0;
}

.word-paper {
  max-width: 820px;
  min-height: 620px;
  margin: 0 auto;
  padding: 44px 56px 56px;
  background: #ffffff;
  border-radius: 4px;
  box-shadow:
    0 2px 14px rgba(0, 0, 0, 0.08),
    0 0 0 1px rgba(0, 0, 0, 0.04);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.word-doc-title {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.35;
  color: #1d1d1f;
  padding: 0 0 14px;
  font-family: var(--mac-font);
}

.word-doc-title::placeholder {
  color: #c0c4cc;
  font-weight: 600;
}

.word-doc-divider {
  height: 1px;
  background: #ebeef5;
  margin-bottom: 18px;
}

.word-editor {
  flex: 1;
  min-height: 460px;
}

.word-editor :deep(.w-e-text-container) {
  background: transparent !important;
  min-height: 460px;
}

.word-editor :deep(.w-e-text-placeholder) {
  top: 6px;
  left: 0;
  font-style: normal;
  color: #b5bac4;
}

.word-editor :deep([data-slate-editor]) {
  padding: 0 !important;
  font-size: 15.5px;
  line-height: 1.85;
  color: #2c2c2e;
}

.word-statusbar {
  height: 28px;
  padding: 0 16px;
  background: #f3f4f6;
  border-top: 1px solid #dcdfe6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: #6e6e73;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.status-left,
.status-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-sep {
  color: #d1d5db;
}

.date-picker {
  width: 100%;
}
</style>
