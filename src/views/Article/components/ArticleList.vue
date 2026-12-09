<template>
  <div class="mac-page">
    <!-- 近一年文章更新记录热力图 -->
    <ArticleHeatmap ref="heatmapRef" />

    <!-- 搜索表单 -->
    <div class="mac-toolbar-card">
      <el-form :inline="true" :model="filters" @submit.prevent>
        <el-form-item label="标题">
          <el-input v-model="filters.title" placeholder="文章标题" clearable style="width: 170px" />
        </el-form-item>
        <el-form-item label="分类">
          <el-cascader
            v-model="filters.type_id"
            :options="categoryTree"
            :props="cascaderProps"
            placeholder="选择一级/二级分类"
            clearable
            style="width: 180px"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable style="width: 130px">
            <el-option
              v-for="item in ARTICLE_STATUS_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 批量操作按钮 -->
    <div class="mac-action-bar">
      <el-button
        type="success"
        :disabled="!selectedArticles.length"
        :loading="batchLoading"
        @click="batchChangeStatus(ARTICLE_STATUS.PUBLISHED, '批量发布')"
      >
        批量发布
      </el-button>
      <el-button
        type="warning"
        :disabled="!selectedArticles.length"
        :loading="batchLoading"
        @click="batchChangeStatus(ARTICLE_STATUS.OFFLINE, '批量下线')"
      >
        批量下线
      </el-button>
      <el-button
        type="danger"
        :disabled="!selectedArticles.length"
        :loading="batchLoading"
        @click="batchDelete"
      >
        批量删除
      </el-button>
      <span class="selected-tip">已选择 {{ selectedArticles.length }} 条</span>
    </div>

    <!-- 文章表格 -->
    <el-table
      v-loading="loading"
      :data="articles"
      stripe
      border
      style="width: 100%"
      row-key="id"
      @selection-change="handleSelectionChange"
    >
      <el-table-column type="selection" width="48" />
      <el-table-column prop="id" label="ID" width="70" align="center" />
      <el-table-column prop="title" label="标题" min-width="170" show-overflow-tooltip>
        <template #default="{ row }">
          <span>{{ row.title }}</span>
          <el-tag v-if="row.is_secret" type="warning" size="small" style="margin-left: 6px">
            加密
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="slug" label="Slug" min-width="130" show-overflow-tooltip />
      <el-table-column label="所属分类" width="160" show-overflow-tooltip>
        <template #default="{ row }">
          {{ getCategoryLabel(row.type_id) }}
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="getArticleStatusMeta(row.status).tagType" size="small">
            {{ getArticleStatusMeta(row.status).label }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="sort" label="排序" width="65" align="center" />
      <el-table-column label="点赞" width="90" align="center">
        <template #default="{ row }">
          <button
            type="button"
            class="like-btn"
            :class="{ liked: row._liked }"
            title="点击点赞 / 取消点赞"
            @click="handleToggleLike(row)"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" class="heart-icon">
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              />
            </svg>
            <span>{{ row.likes_count ?? 0 }}</span>
          </button>
        </template>
      </el-table-column>
      <el-table-column label="阅读" width="75" align="center">
        <template #default="{ row }">
          <span class="views-num">{{ row.views_count ?? 0 }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="published_at" label="发布时间" width="155">
        <template #default="{ row }">
          {{ row.published_at || '-' }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="220">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="openEditDialog(row)">
            编辑
          </el-button>
          <el-button type="primary" link size="small" @click="openTagsDialog(row)">
            标签
          </el-button>
          <el-button
            v-if="Number(row.status) !== ARTICLE_STATUS.PUBLISHED"
            type="success"
            link
            size="small"
            @click="changeStatus(row, ARTICLE_STATUS.PUBLISHED)"
          >
            发布
          </el-button>
          <el-button
            v-if="Number(row.status) !== ARTICLE_STATUS.OFFLINE"
            type="warning"
            link
            size="small"
            @click="changeStatus(row, ARTICLE_STATUS.OFFLINE)"
          >
            下线
          </el-button>
          <el-button type="danger" link size="small" @click="onDelete(row)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="mac-pagination">
      <el-pagination
        background
        layout="total, prev, pager, next"
        v-model:current-page="pagination.page"
        :page-size="pagination.per_page"
        :total="pagination.total"
        @current-change="fetchArticles"
      />
    </div>

    <!-- 编辑文章弹窗 -->
    <el-dialog
      v-model="showDialog"
      title="编辑文章"
      width="680px"
      append-to-body
      destroy-on-close
    >
      <el-form
        v-loading="detailLoading"
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="90px"
      >
        <el-form-item label="文章标题" prop="title">
          <el-input v-model="form.title" maxlength="200" />
        </el-form-item>

        <el-form-item label="文章 Slug" prop="slug">
          <el-input v-model="form.slug" maxlength="255" placeholder="URL 唯一标识" />
        </el-form-item>

        <el-form-item label="文章分类" prop="type_id">
          <el-cascader
            v-model="form.type_id"
            :options="categoryTree"
            :props="cascaderProps"
            placeholder="请选择一级或二级分类"
            clearable
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="文章标签">
          <el-select
            v-model="form.tag_ids"
            multiple
            filterable
            collapse-tags
            collapse-tags-tooltip
            placeholder="请选择标签"
            style="width: 100%"
          >
            <el-option
              v-for="tag in activeTags"
              :key="tag.id"
              :label="tag.name"
              :value="tag.id"
            />
          </el-select>
        </el-form-item>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="状态" prop="status">
              <el-select v-model="form.status" style="width: 100%">
                <el-option
                  v-for="item in ARTICLE_STATUS_OPTIONS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序值" prop="sort">
              <el-input-number v-model="form.sort" :min="0" :max="99999" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="发布时间">
              <el-date-picker
                v-model="form.published_at"
                type="datetime"
                placeholder="选择发布时间"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="访问密码">
              <el-input
                v-model="form.secret"
                placeholder="留空表示不加密"
                maxlength="16"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="正文内容" prop="content">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="8"
            placeholder="请输入文章内容（支持 HTML / Markdown）"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showDialog = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSave">保存修改</el-button>
      </template>
    </el-dialog>

    <!-- 快捷绑定标签弹窗 -->
    <el-dialog
      v-model="tagsDialogVisible"
      :title="`设置标签 - ${tagsTargetTitle}`"
      width="460px"
      append-to-body
      destroy-on-close
    >
      <div v-loading="tagsDialogLoading">
        <el-select
          v-model="selectedTagIds"
          multiple
          filterable
          placeholder="请选择要绑定的标签"
          style="width: 100%"
        >
          <el-option
            v-for="tag in activeTags"
            :key="tag.id"
            :label="tag.name"
            :value="tag.id"
          />
        </el-select>
      </div>
      <template #footer>
        <el-button @click="tagsDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingTags" @click="onSaveTags">确认同步</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ArticleHeatmap from './ArticleHeatmap.vue'
import {
  ARTICLE_STATUS,
  ARTICLE_STATUS_OPTIONS,
  getArticleStatusMeta,
  extractPaginateData,
  getArticleList,
  getArticleDetail,
  updateArticle,
  syncArticleTags,
  toggleArticleLike,
  getArticleTypeTree,
  getAllActiveTags,
} from '../../../api/article'

const heatmapRef = ref(null)
const loading = ref(false)
const batchLoading = ref(false)
const articles = ref([])
const selectedArticles = ref([])

const categoryTree = ref([])
const categoryNameMap = ref({})
const activeTags = ref([])

const cascaderProps = {
  value: 'id',
  label: 'type_name',
  children: 'children',
  checkStrictly: true,
  emitPath: false,
}

const filters = reactive({
  title: '',
  type_id: null,
  status: '',
})

const pagination = reactive({
  page: 1,
  per_page: 10,
  total: 0,
})

// 编辑弹窗状态
const showDialog = ref(false)
const detailLoading = ref(false)
const saving = ref(false)
const formRef = ref(null)
const editingId = ref(null)
const form = reactive({
  title: '',
  slug: '',
  type_id: null,
  tag_ids: [],
  status: ARTICLE_STATUS.DRAFT,
  sort: 0,
  published_at: null,
  secret: '',
  content: '',
})

const rules = {
  title: [{ required: true, message: '请输入文章标题', trigger: 'blur' }],
  slug: [{ required: true, message: '请输入文章 Slug', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
}

// 快捷标签弹窗状态
const tagsDialogVisible = ref(false)
const tagsDialogLoading = ref(false)
const savingTags = ref(false)
const tagsTargetId = ref(null)
const tagsTargetTitle = ref('')
const selectedTagIds = ref([])

function buildCategoryMap(tree) {
  const map = {}
  for (const parent of tree || []) {
    map[parent.id] = parent.type_name
    for (const child of parent.children || []) {
      map[child.id] = `${parent.type_name} / ${child.type_name}`
    }
  }
  categoryNameMap.value = map
}

function getCategoryLabel(typeId) {
  if (!typeId) return '-'
  return categoryNameMap.value[typeId] || `分类#${typeId}`
}

async function loadMetaData() {
  try {
    const [treeRes, tagsRes] = await Promise.all([
      getArticleTypeTree(),
      getAllActiveTags(),
    ])
    if (treeRes?.code === 200) {
      categoryTree.value = treeRes.data?.tree || []
      buildCategoryMap(categoryTree.value)
    }
    if (tagsRes?.code === 200) {
      activeTags.value = tagsRes.data?.list || []
    }
  } catch (error) {
    console.error('加载分类/标签数据失败:', error)
  }
}

async function fetchArticles() {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      per_page: pagination.per_page,
    }
    if (filters.title) params.title = filters.title
    if (filters.type_id) params.type_id = filters.type_id
    if (filters.status !== '' && filters.status !== null && filters.status !== undefined) {
      params.status = filters.status
    }

    const res = await getArticleList(params)
    if (res?.code === 200) {
      const pageData = extractPaginateData(res.data)
      articles.value = pageData.data
      pagination.total = pageData.total
    } else {
      ElMessage.error(res?.msg || '获取文章列表失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取文章列表失败')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.page = 1
  fetchArticles()
}

function resetFilters() {
  filters.title = ''
  filters.type_id = null
  filters.status = ''
  pagination.page = 1
  fetchArticles()
}

function handleSelectionChange(selection) {
  selectedArticles.value = selection
}

async function openEditDialog(row) {
  editingId.value = row.id
  showDialog.value = true
  detailLoading.value = true
  try {
    await loadMetaData()
    const res = await getArticleDetail(row.id)
    if (res?.code === 200 && res.data?.info) {
      const info = res.data.info
      Object.assign(form, {
        title: info.title || '',
        slug: info.slug || '',
        type_id: info.type_id ? Number(info.type_id) : null,
        tag_ids: Array.isArray(info.tags) ? info.tags.map(t => Number(t.id)) : [],
        status: Number(info.status ?? ARTICLE_STATUS.DRAFT),
        sort: Number(info.sort ?? 0),
        published_at: info.published_at || null,
        secret: info.secret || '',
        content: info.content || '',
      })
    } else {
      ElMessage.error(res?.msg || '获取文章详情失败')
      showDialog.value = false
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取文章详情失败')
    showDialog.value = false
  } finally {
    detailLoading.value = false
  }
}

async function onSave() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      content: form.content,
      type_id: form.type_id || null,
      status: Number(form.status),
      sort: Number(form.sort || 0),
      published_at: form.published_at || null,
      secret: form.secret || '',
      tag_ids: form.tag_ids,
    }
    const res = await updateArticle(editingId.value, payload)
    if (res?.code === 200) {
      ElMessage.success('文章更新成功')
      showDialog.value = false
      fetchArticles()
      heatmapRef.value?.refresh()
    } else {
      ElMessage.error(res?.msg || '更新失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '更新失败')
  } finally {
    saving.value = false
  }
}

async function openTagsDialog(row) {
  tagsTargetId.value = row.id
  tagsTargetTitle.value = row.title
  tagsDialogVisible.value = true
  tagsDialogLoading.value = true
  try {
    const [detailRes, tagsRes] = await Promise.all([
      getArticleDetail(row.id),
      getAllActiveTags(),
    ])
    if (tagsRes?.code === 200) {
      activeTags.value = tagsRes.data?.list || []
    }
    if (detailRes?.code === 200 && detailRes.data?.info) {
      const tags = detailRes.data.info.tags || []
      selectedTagIds.value = tags.map(t => Number(t.id))
    } else {
      selectedTagIds.value = []
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '加载标签失败')
  } finally {
    tagsDialogLoading.value = false
  }
}

async function onSaveTags() {
  savingTags.value = true
  try {
    const res = await syncArticleTags(tagsTargetId.value, selectedTagIds.value)
    if (res?.code === 200) {
      ElMessage.success('标签同步成功')
      tagsDialogVisible.value = false
      fetchArticles()
    } else {
      ElMessage.error(res?.msg || '标签同步失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '标签同步失败')
  } finally {
    savingTags.value = false
  }
}

async function handleToggleLike(row) {
  try {
    const res = await toggleArticleLike(row.id)
    if (res?.code === 200 && res.data) {
      row.likes_count = Number(res.data.likes_count ?? row.likes_count ?? 0)
      row._liked = Boolean(res.data.liked)
      ElMessage.success(res.msg || (row._liked ? '点赞成功' : '已取消点赞'))
    } else {
      ElMessage.error(res?.msg || '点赞操作失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '点赞操作失败')
  }
}

async function changeStatus(row, targetStatus) {
  try {
    const res = await updateArticle(row.id, { status: targetStatus })
    if (res?.code === 200) {
      ElMessage.success(`状态已更新为「${getArticleStatusMeta(targetStatus).label}」`)
      fetchArticles()
    } else {
      ElMessage.error(res?.msg || '状态更新失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '状态更新失败')
  }
}

function onDelete(row) {
  ElMessageBox.confirm(`确定删除文章「${row.title}」吗？`, '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        const res = await updateArticle(row.id, {
          is_deleted: 1,
          status: ARTICLE_STATUS.TRASH,
        })
        if (res?.code === 200) {
          ElMessage.success('删除成功')
          fetchArticles()
          heatmapRef.value?.refresh()
        } else {
          ElMessage.error(res?.msg || '删除失败')
        }
      } catch (error) {
        ElMessage.error(error?.msg || error?.message || '删除失败')
      }
    })
    .catch(() => {})
}

async function batchChangeStatus(targetStatus, actionName) {
  batchLoading.value = true
  try {
    const results = await Promise.all(
      selectedArticles.value.map(item => updateArticle(item.id, { status: targetStatus }))
    )
    const failed = results.filter(r => r?.code !== 200).length
    if (failed === 0) {
      ElMessage.success(`${actionName}成功`)
    } else {
      ElMessage.warning(`${actionName}完成，其中 ${failed} 条失败`)
    }
    selectedArticles.value = []
    fetchArticles()
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || `${actionName}失败`)
  } finally {
    batchLoading.value = false
  }
}

function batchDelete() {
  ElMessageBox.confirm(
    `确定删除选中的 ${selectedArticles.value.length} 篇文章吗？`,
    '批量删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  )
    .then(async () => {
      batchLoading.value = true
      try {
        const results = await Promise.all(
          selectedArticles.value.map(item =>
            updateArticle(item.id, { is_deleted: 1, status: ARTICLE_STATUS.TRASH })
          )
        )
        const failed = results.filter(r => r?.code !== 200).length
        if (failed === 0) {
          ElMessage.success('批量删除成功')
        } else {
          ElMessage.warning(`批量删除完成，其中 ${failed} 条失败`)
        }
        selectedArticles.value = []
        fetchArticles()
      } catch (error) {
        ElMessage.error(error?.msg || error?.message || '批量删除失败')
      } finally {
        batchLoading.value = false
      }
    })
    .catch(() => {})
}

onMounted(async () => {
  await loadMetaData()
  fetchArticles()
})
</script>

<style scoped>
.selected-tip {
  font-size: 13px;
  color: var(--mac-text-secondary, #6e6e73);
  margin-left: 4px;
}

.like-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 99px;
  border: 1px solid rgba(255, 59, 48, 0.22);
  background: rgba(255, 59, 48, 0.06);
  color: #ff3b30;
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: all 0.16s ease;
}

.like-btn:hover {
  background: rgba(255, 59, 48, 0.14);
  transform: scale(1.04);
}

.like-btn.liked {
  background: #ff3b30;
  border-color: #ff3b30;
  color: #ffffff;
}

.heart-icon {
  fill: currentColor;
}

.views-num {
  font-size: 13px;
  color: var(--mac-text-secondary, #6e6e73);
  font-variant-numeric: tabular-nums;
}
</style>
