<template>
  <div class="mac-page">
    <!-- 搜索与操作栏 -->
    <div class="mac-toolbar-card">
      <el-form :inline="true" :model="filters" @submit.prevent>
        <el-form-item label="标签名称">
          <el-input v-model="filters.name" placeholder="输入标签名" clearable style="width: 180px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable style="width: 120px">
            <el-option label="启用" value="active" />
            <el-option label="禁用" value="inactive" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>

      <el-button type="primary" @click="openAddDialog">新增标签</el-button>
    </div>

    <!-- 标签表格 -->
    <el-table
      v-loading="loading"
      :data="tagList"
      row-key="id"
      stripe
      border
      class="data-table"
    >
      <el-table-column prop="id" label="ID" width="70" align="center" />
      <el-table-column label="标签预览" width="150">
        <template #default="{ row }">
          <el-tag
            :color="row.color || ''"
            :style="row.color ? { color: '#fff', borderColor: row.color } : {}"
          >
            {{ row.name }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="slug" label="Slug" min-width="130" />
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
            {{ row.status === 'active' ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="sort_order" label="排序" width="80" align="center" />
      <el-table-column prop="articles_count" label="关联文章数" width="105" align="center" />
      <el-table-column prop="description" label="描述" min-width="120" show-overflow-tooltip />
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="openEditDialog(row)">
            编辑
          </el-button>
          <el-button type="warning" link size="small" @click="toggleStatus(row)">
            {{ row.status === 'active' ? '禁用' : '启用' }}
          </el-button>
          <el-button type="danger" link size="small" @click="handleDelete(row)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="mac-pagination">
      <el-pagination
        background
        layout="total, prev, pager, next"
        v-model:current-page="pagination.page"
        :page-size="pagination.per_page"
        :total="pagination.total"
        @current-change="fetchTags"
      />
    </div>

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑标签' : '新增标签'"
      width="480px"
      append-to-body
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="85px">
        <el-form-item label="标签名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入标签名称，如 Laravel" maxlength="50" />
        </el-form-item>

        <el-form-item label="Slug" prop="slug">
          <el-input
            v-model="form.slug"
            placeholder="可选，留空由后端自动生成"
            maxlength="80"
            clearable
          />
        </el-form-item>

        <el-form-item label="标签颜色" prop="color">
          <div class="color-picker-row">
            <el-color-picker v-model="form.color" />
            <el-input
              v-model="form.color"
              placeholder="如 #409EFF（可留空）"
              maxlength="20"
              clearable
              style="width: 200px"
            />
          </div>
        </el-form-item>

        <el-form-item label="排序值" prop="sort_order">
          <el-input-number v-model="form.sort_order" :min="0" :max="9999" />
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="2"
            placeholder="可选：标签描述"
            maxlength="255"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getArticleTagList,
  addArticleTag,
  updateArticleTag,
  deleteArticleTag,
  extractPaginateData,
} from '../../../api/article'

const loading = ref(false)
const submitting = ref(false)
const tagList = ref([])

const filters = reactive({
  name: '',
  status: '',
})

const pagination = reactive({
  page: 1,
  per_page: 10,
  total: 0,
})

const dialogVisible = ref(false)
const editingId = ref(null)
const formRef = ref(null)
const form = reactive({
  name: '',
  slug: '',
  color: '#409EFF',
  description: '',
  status: 'active',
  sort_order: 0,
})

const rules = {
  name: [{ required: true, message: '请输入标签名称', trigger: 'blur' }],
}

async function fetchTags() {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      per_page: pagination.per_page,
    }
    if (filters.name) params.name = filters.name
    if (filters.status) params.status = filters.status

    const res = await getArticleTagList(params)
    if (res?.code === 200) {
      const pageData = extractPaginateData(res.data)
      tagList.value = pageData.data
      pagination.total = pageData.total
    } else {
      ElMessage.error(res?.msg || '获取标签列表失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取标签列表失败')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.page = 1
  fetchTags()
}

function resetFilters() {
  filters.name = ''
  filters.status = ''
  pagination.page = 1
  fetchTags()
}

function openAddDialog() {
  editingId.value = null
  Object.assign(form, {
    name: '',
    slug: '',
    color: '#409EFF',
    description: '',
    status: 'active',
    sort_order: 0,
  })
  dialogVisible.value = true
}

function openEditDialog(row) {
  editingId.value = row.id
  Object.assign(form, {
    name: row.name || '',
    slug: row.slug || '',
    color: row.color || '',
    description: row.description || '',
    status: row.status || 'active',
    sort_order: Number(row.sort_order || 0),
  })
  dialogVisible.value = true
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const payload = {
      name: form.name.trim(),
      slug: form.slug ? form.slug.trim() : null,
      color: form.color || null,
      description: form.description || null,
      status: form.status,
      sort_order: Number(form.sort_order || 0),
    }

    const res = editingId.value
      ? await updateArticleTag(editingId.value, payload)
      : await addArticleTag(payload)

    if (res?.code === 200) {
      ElMessage.success(editingId.value ? '标签更新成功' : '标签创建成功')
      dialogVisible.value = false
      fetchTags()
    } else {
      ElMessage.error(res?.msg || '保存失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

async function toggleStatus(row) {
  const nextStatus = row.status === 'active' ? 'inactive' : 'active'
  try {
    const res = await updateArticleTag(row.id, { status: nextStatus })
    if (res?.code === 200) {
      ElMessage.success(`已${nextStatus === 'active' ? '启用' : '禁用'}该标签`)
      fetchTags()
    } else {
      ElMessage.error(res?.msg || '状态更新失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '状态更新失败')
  }
}

function handleDelete(row) {
  ElMessageBox.confirm(
    `确定删除标签「${row.name}」吗？删除后将自动解除与文章的关联。`,
    '删除确认',
    {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning',
    }
  )
    .then(async () => {
      try {
        const res = await deleteArticleTag(row.id)
        if (res?.code === 200) {
          ElMessage.success('删除成功')
          fetchTags()
        } else {
          ElMessage.error(res?.msg || '删除失败')
        }
      } catch (error) {
        ElMessage.error(error?.msg || error?.message || '删除失败')
      }
    })
    .catch(() => {})
}

onMounted(() => {
  fetchTags()
})
</script>

<style scoped>
.data-table {
  width: 100%;
}

.color-picker-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
