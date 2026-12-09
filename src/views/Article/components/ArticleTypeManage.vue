<template>
  <div class="mac-page">
    <!-- 顶部切换与操作栏 -->
    <div class="mac-toolbar-card">
      <div class="mac-toolbar-group">
        <el-radio-group v-model="viewMode" @change="handleViewModeChange">
          <el-radio-button value="tree">层级树视图</el-radio-button>
          <el-radio-button value="list">分页列表视图</el-radio-button>
        </el-radio-group>

        <template v-if="viewMode === 'tree'">
          <el-select
            v-model="treeStatusFilter"
            placeholder="全部状态"
            clearable
            style="width: 130px"
            @change="fetchTree"
          >
            <el-option label="启用" value="active" />
            <el-option label="禁用" value="inactive" />
          </el-select>
          <el-button @click="fetchTree">刷新</el-button>
        </template>
      </div>

      <div class="mac-toolbar-group">
        <el-button type="primary" @click="openAddDialog(0)">新增一级分类</el-button>
      </div>
    </div>

    <!-- 分页列表筛选条件 -->
    <div v-if="viewMode === 'list'" class="mac-toolbar-card">
      <el-form :inline="true" :model="listFilters" @submit.prevent>
        <el-form-item label="分类名称">
          <el-input v-model="listFilters.type_name" placeholder="输入名称" clearable style="width: 160px" />
        </el-form-item>
        <el-form-item label="层级">
          <el-select v-model="listFilters.level" placeholder="全部层级" clearable style="width: 120px">
            <el-option label="一级分类" :value="1" />
            <el-option label="二级分类" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="listFilters.status" placeholder="全部状态" clearable style="width: 120px">
            <el-option label="启用" value="active" />
            <el-option label="禁用" value="inactive" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearchList">搜索</el-button>
          <el-button @click="resetListFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 树形表格（一级 -> 二级） -->
    <el-table
      v-if="viewMode === 'tree'"
      v-loading="loading"
      :data="treeData"
      row-key="id"
      border
      default-expand-all
      :tree-props="{ children: 'children' }"
      class="data-table"
    >
      <el-table-column prop="type_name" label="分类名称" min-width="180" />
      <el-table-column label="层级" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.f_id === 0 ? 'primary' : 'success'" size="small">
            {{ row.f_id === 0 ? '一级分类' : '二级分类' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
            {{ row.status === 'active' ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="sort_order" label="排序" width="80" align="center" />
      <el-table-column label="文章数" width="130" align="center">
        <template #default="{ row }">
          <span v-if="row.f_id === 0">
            {{ row.articles_count ?? 0 }}（含子级 {{ row.total_articles_count ?? row.articles_count ?? 0 }}）
          </span>
          <span v-else>{{ row.articles_count ?? 0 }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="description" label="描述" min-width="120" show-overflow-tooltip />
      <el-table-column label="操作" width="210">
        <template #default="{ row }">
          <el-button
            v-if="row.f_id === 0"
            type="success"
            link
            size="small"
            @click="openAddDialog(row.id)"
          >
            新增二级
          </el-button>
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

    <!-- 分页列表视图 -->
    <template v-else>
      <el-table
        v-loading="loading"
        :data="listData"
        row-key="id"
        stripe
        border
        class="data-table"
      >
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column prop="type_name" label="分类名称" min-width="150" />
        <el-table-column label="层级" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.level === 1 ? 'primary' : 'success'" size="small">
              {{ row.level === 1 ? '一级分类' : '二级分类' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="所属一级分类" width="140">
          <template #default="{ row }">
            {{ row.parent?.type_name || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sort_order" label="排序" width="80" align="center" />
        <el-table-column prop="articles_count" label="文章数" width="85" align="center" />
        <el-table-column prop="description" label="描述" min-width="120" show-overflow-tooltip />
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button
              v-if="row.f_id === 0"
              type="success"
              link
              size="small"
              @click="openAddDialog(row.id)"
            >
              新增二级
            </el-button>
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
          @current-change="fetchList"
        />
      </div>
    </template>

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑分类' : (form.f_id > 0 ? '新增二级分类' : '新增一级分类')"
      width="540px"
      append-to-body
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="95px">
        <el-form-item label="父级分类" prop="f_id">
          <el-select
            v-model="form.f_id"
            placeholder="请选择父级分类"
            style="width: 100%"
            :disabled="editingHasChildren"
          >
            <el-option label="无（作为一级分类）" :value="0" />
            <el-option
              v-for="item in parentOptions"
              :key="item.id"
              :label="item.type_name"
              :value="item.id"
            />
          </el-select>
          <div v-if="editingHasChildren" class="form-tip">
            该一级分类下已有二级子分类，无法修改父级
          </div>
        </el-form-item>

        <el-form-item label="分类名称" prop="type_name">
          <el-input v-model="form.type_name" placeholder="请输入分类名称" maxlength="100" />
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

        <el-form-item label="分类图片" prop="image">
          <el-input v-model="form.image" placeholder="可选：图片URL" maxlength="255" clearable />
        </el-form-item>

        <el-form-item label="分类描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="2"
            placeholder="可选：分类简介"
            maxlength="500"
          />
        </el-form-item>

        <el-form-item label="SEO 标题" prop="meta_title">
          <el-input v-model="form.meta_title" placeholder="可选：SEO Meta Title" maxlength="255" />
        </el-form-item>

        <el-form-item label="SEO 描述" prop="meta_description">
          <el-input
            v-model="form.meta_description"
            type="textarea"
            :rows="2"
            placeholder="可选：SEO Meta Description"
            maxlength="500"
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
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getArticleTypeTree,
  getArticleTypeList,
  addArticleType,
  updateArticleType,
  deleteArticleType,
  extractPaginateData,
} from '../../../api/article'

const viewMode = ref('tree')
const loading = ref(false)
const submitting = ref(false)

const treeStatusFilter = ref('')
const treeData = ref([])
const allTopLevelCategories = ref([])

const listData = ref([])
const listFilters = reactive({
  type_name: '',
  level: '',
  status: '',
})
const pagination = reactive({
  page: 1,
  per_page: 10,
  total: 0,
})

const dialogVisible = ref(false)
const editingId = ref(null)
const editingHasChildren = ref(false)
const formRef = ref(null)
const form = reactive({
  f_id: 0,
  type_name: '',
  description: '',
  status: 'active',
  sort_order: 0,
  image: '',
  meta_title: '',
  meta_description: '',
})

const rules = {
  type_name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
}

const parentOptions = computed(() =>
  allTopLevelCategories.value.filter(item => item.id !== editingId.value)
)

async function fetchTopLevelCategories() {
  try {
    const res = await getArticleTypeTree()
    if (res?.code === 200) {
      allTopLevelCategories.value = res.data?.tree || []
    }
  } catch (e) {
    console.error('加载一级分类失败:', e)
  }
}

async function fetchTree() {
  loading.value = true
  try {
    const params = {}
    if (treeStatusFilter.value) {
      params.status = treeStatusFilter.value
    }
    const res = await getArticleTypeTree(params)
    if (res?.code === 200) {
      treeData.value = res.data?.tree || []
      if (!treeStatusFilter.value) {
        allTopLevelCategories.value = treeData.value
      }
    } else {
      ElMessage.error(res?.msg || '获取分类树失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取分类树失败')
  } finally {
    loading.value = false
  }
}

async function fetchList() {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      per_page: pagination.per_page,
    }
    if (listFilters.type_name) params.type_name = listFilters.type_name
    if (listFilters.level !== '' && listFilters.level !== null) params.level = listFilters.level
    if (listFilters.status) params.status = listFilters.status

    const res = await getArticleTypeList(params)
    if (res?.code === 200) {
      const pageData = extractPaginateData(res.data)
      listData.value = pageData.data
      pagination.total = pageData.total
    } else {
      ElMessage.error(res?.msg || '获取分类列表失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取分类列表失败')
  } finally {
    loading.value = false
  }
}

function handleViewModeChange(mode) {
  if (mode === 'tree') {
    fetchTree()
  } else {
    pagination.page = 1
    fetchList()
  }
}

function handleSearchList() {
  pagination.page = 1
  fetchList()
}

function resetListFilters() {
  listFilters.type_name = ''
  listFilters.level = ''
  listFilters.status = ''
  pagination.page = 1
  fetchList()
}

function refreshCurrentView() {
  if (viewMode.value === 'tree') {
    fetchTree()
    if (treeStatusFilter.value) {
      fetchTopLevelCategories()
    }
  } else {
    fetchTopLevelCategories()
    fetchList()
  }
}

function resetForm(parentId = 0) {
  editingId.value = null
  editingHasChildren.value = false
  Object.assign(form, {
    f_id: parentId,
    type_name: '',
    description: '',
    status: 'active',
    sort_order: 0,
    image: '',
    meta_title: '',
    meta_description: '',
  })
}

async function openAddDialog(parentId = 0) {
  await fetchTopLevelCategories()
  resetForm(parentId)
  dialogVisible.value = true
}

async function openEditDialog(row) {
  await fetchTopLevelCategories()
  editingId.value = row.id
  editingHasChildren.value =
    (Array.isArray(row.children) && row.children.length > 0) ||
    Number(row.children_count || 0) > 0

  Object.assign(form, {
    f_id: Number(row.f_id || 0),
    type_name: row.type_name || '',
    description: row.description || '',
    status: row.status || 'active',
    sort_order: Number(row.sort_order || 0),
    image: row.image || '',
    meta_title: row.meta_title || '',
    meta_description: row.meta_description || '',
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
      f_id: Number(form.f_id || 0),
      type_name: form.type_name.trim(),
      description: form.description || null,
      status: form.status,
      sort_order: Number(form.sort_order || 0),
      image: form.image || null,
      meta_title: form.meta_title || null,
      meta_description: form.meta_description || null,
    }

    const res = editingId.value
      ? await updateArticleType(editingId.value, payload)
      : await addArticleType(payload)

    if (res?.code === 200) {
      ElMessage.success(editingId.value ? '分类更新成功' : '分类创建成功')
      dialogVisible.value = false
      refreshCurrentView()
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
    const res = await updateArticleType(row.id, { status: nextStatus })
    if (res?.code === 200) {
      ElMessage.success(`已${nextStatus === 'active' ? '启用' : '禁用'}该分类`)
      refreshCurrentView()
    } else {
      ElMessage.error(res?.msg || '状态更新失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '状态更新失败')
  }
}

function handleDelete(row) {
  ElMessageBox.confirm(
    `确定删除分类「${row.type_name}」吗？`,
    '删除确认',
    {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning',
    }
  )
    .then(async () => {
      try {
        const res = await deleteArticleType(row.id)
        if (res?.code === 200) {
          ElMessage.success('删除成功')
          refreshCurrentView()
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
  fetchTree()
})
</script>

<style scoped>
.data-table {
  width: 100%;
}

.form-tip {
  font-size: 12px;
  color: var(--mac-text-secondary, #6e6e73);
  line-height: 1.4;
  margin-top: 4px;
}
</style>
