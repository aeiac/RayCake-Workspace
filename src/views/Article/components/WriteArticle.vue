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

    <div class="editor-container">
      <div class="editor-wrapper">
        <Toolbar :editor="editorRef" />
        <Editor
          v-model="article.content"
          :default-config="editorConfig"
          @onCreated="handleCreated"
          class="custom-editor"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, shallowRef, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import '@wangeditor/editor/dist/css/style.css'
import {
  ARTICLE_STATUS,
  ARTICLE_STATUS_OPTIONS,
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
let editorWheelDom = null
let editorWheelHandler = null

const editorConfig = {
  placeholder: '请输入文章内容...',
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
  const editorDom = editor.getEditableContainer()
  if (editorDom) {
    editorWheelDom = editorDom
    editorWheelHandler = (e) => {
      const atTop = editorDom.scrollTop === 0
      const atBottom =
        editorDom.scrollHeight - editorDom.scrollTop <= editorDom.clientHeight + 1
      if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) {
        e.preventDefault()
        e.stopPropagation()
        editorDom.scrollTop += e.deltaY
      }
    }
    editorDom.addEventListener('wheel', editorWheelHandler, { passive: false })
  }
}

onBeforeUnmount(() => {
  if (editorWheelDom && editorWheelHandler) {
    editorWheelDom.removeEventListener('wheel', editorWheelHandler)
    editorWheelDom = null
    editorWheelHandler = null
  }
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

.editor-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05), 0 0 0 0.5px rgba(0, 0, 0, 0.07);
  overflow: hidden;
  min-height: 440px;
}

.editor-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.custom-editor {
  flex: 1;
  min-height: 380px;
  overflow-y: auto;
  background: #fff;
}

.date-picker {
  width: 100%;
}
</style>
