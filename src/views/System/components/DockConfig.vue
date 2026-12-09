<template>
  <div class="mac-page">
    <!-- 顶部搜索与新增 -->
    <div class="mac-toolbar-card">
      <el-form :inline="true" :model="filters" @submit.prevent>
        <el-form-item label="菜单名称">
          <el-input v-model="filters.name" placeholder="输入菜单名称" clearable style="width: 180px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable style="width: 120px">
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>

      <div class="mac-toolbar-group">
        <el-button type="primary" @click="openAddDialog">新增菜单</el-button>
      </div>
    </div>

    <!-- Dock 配置表格 -->
    <el-table
      v-loading="loading"
      :data="dockList"
      row-key="id"
      stripe
      border
      style="width: 100%"
    >
      <el-table-column prop="id" label="ID" width="70" align="center" />
      <el-table-column label="图标预览" width="96" align="center">
        <template #default="{ row }">
          <el-image
            :src="row.icon_url"
            :preview-src-list="row.icon_url ? [row.icon_url] : []"
            preview-teleported
            fit="contain"
            class="dock-table-icon"
          >
            <template #error>
              <div class="icon-fallback">无图</div>
            </template>
          </el-image>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="菜单名称" min-width="120" />
      <el-table-column label="绑定模块 / 路径" min-width="150" show-overflow-tooltip>
        <template #default="{ row }">
          <el-tag size="small" type="primary" effect="plain">
            {{ getDockModuleLabel(row.path_url) }}
          </el-tag>
          <span v-if="row.path_url && row.path_url.startsWith('http')" class="sub-path">
            {{ row.path_url }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="Number(row.status) === 1 ? 'success' : 'info'" size="small">
            {{ Number(row.status) === 1 ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="remarks" label="备注" min-width="130" show-overflow-tooltip>
        <template #default="{ row }">
          {{ row.remarks || '-' }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="180" align="center">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="openEditDialog(row)">
            编辑
          </el-button>
          <el-button type="warning" link size="small" @click="toggleStatus(row)">
            {{ Number(row.status) === 1 ? '禁用' : '启用' }}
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

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑菜单' : '新增菜单'"
      width="560px"
      append-to-body
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="95px">
        <el-form-item label="实时预览">
          <div class="icon-preview-box">
            <el-image
              :src="form.icon_url"
              fit="contain"
              class="dock-preview-img"
            >
              <template #error>
                <div class="icon-fallback large">暂无图标</div>
              </template>
            </el-image>
            <div class="preview-meta">
              <div class="preview-name">{{ form.name || '未命名应用' }}</div>
              <div class="preview-tip">底部 Dock 悬浮气泡与图标展示效果</div>
            </div>
          </div>
        </el-form-item>

        <el-form-item label="预设图标">
          <div class="preset-icons">
            <div
              v-for="preset in PRESET_DOCK_ICONS"
              :key="preset.name"
              class="preset-item"
              :class="{ active: form.icon_url === preset.url }"
              :title="preset.name"
              @click="form.icon_url = preset.url"
            >
              <img :src="preset.url" :alt="preset.name" />
            </div>
          </div>
        </el-form-item>

        <el-form-item label="菜单名称" prop="name">
          <el-input v-model="form.name" placeholder="例如：文章管理" maxlength="100" />
        </el-form-item>

        <el-form-item label="图标链接" prop="icon_url">
          <el-input
            v-model="form.icon_url"
            placeholder="输入图片 URL 或点击上方预设图标"
            maxlength="255"
            clearable
          />
        </el-form-item>

        <el-form-item label="绑定模块" prop="module_type">
          <el-select v-model="form.module_type" style="width: 100%">
            <el-option
              v-for="opt in DOCK_MODULE_OPTIONS"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item
          v-if="form.module_type === 'external'"
          label="跳转链接"
          prop="external_url"
        >
          <el-input
            v-model="form.external_url"
            placeholder="https://example.com"
            maxlength="255"
            clearable
          />
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">启用（显示在 Dock）</el-radio>
            <el-radio :value="2">禁用（隐藏）</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="备注">
          <el-input
            v-model="form.remarks"
            type="textarea"
            :rows="2"
            placeholder="可选备注说明"
            maxlength="300"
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
import { extractPaginateData } from '../../../api/article'
import {
  DOCK_UPDATED_EVENT,
  DOCK_MODULE_OPTIONS,
  PRESET_DOCK_ICONS,
  getDockModuleLabel,
  getDockList,
  addDockItem,
  updateDockItem,
  deleteDockItem,
} from '../../../api/system'

const loading = ref(false)
const submitting = ref(false)
const dockList = ref([])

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
  icon_url: PRESET_DOCK_ICONS[0].url,
  module_type: 'article',
  external_url: '',
  status: 1,
  remarks: '',
})

const rules = {
  name: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
  icon_url: [{ required: true, message: '请输入图标地址或选择预设图标', trigger: 'blur' }],
}

function notifyDockUpdated() {
  window.dispatchEvent(new CustomEvent(DOCK_UPDATED_EVENT))
}

async function fetchList() {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      per_page: pagination.per_page,
    }
    if (filters.name) params.name = filters.name
    if (filters.status !== '' && filters.status !== null) params.status = filters.status

    const res = await getDockList(params)
    if (res?.code === 200) {
      const pageData = extractPaginateData(res.data)
      dockList.value = pageData.data
      pagination.total = pageData.total
    } else {
      ElMessage.error(res?.msg || '获取 Dock 配置失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取 Dock 配置失败')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.page = 1
  fetchList()
}

function resetFilters() {
  filters.name = ''
  filters.status = ''
  pagination.page = 1
  fetchList()
}

function openAddDialog() {
  editingId.value = null
  Object.assign(form, {
    name: '',
    icon_url: PRESET_DOCK_ICONS[0].url,
    module_type: 'article',
    external_url: '',
    status: 1,
    remarks: '',
  })
  dialogVisible.value = true
}

function openEditDialog(row) {
  editingId.value = row.id
  const isExternal = Boolean(row.path_url && /^https?:\/\//i.test(row.path_url))
  Object.assign(form, {
    name: row.name || '',
    icon_url: row.icon_url || '',
    module_type: isExternal ? 'external' : (row.path_url || 'article'),
    external_url: isExternal ? row.path_url : '',
    status: Number(row.status ?? 1),
    remarks: row.remarks || '',
  })
  dialogVisible.value = true
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  if (form.module_type === 'external' && !form.external_url.trim()) {
    ElMessage.warning('请输入外部跳转链接')
    return
  }

  submitting.value = true
  try {
    const pathUrl = form.module_type === 'external'
      ? form.external_url.trim()
      : form.module_type

    const payload = {
      name: form.name.trim(),
      icon_url: form.icon_url.trim(),
      path_url: pathUrl,
      status: Number(form.status),
      remarks: form.remarks || null,
    }

    const res = editingId.value
      ? await updateDockItem(editingId.value, payload)
      : await addDockItem(payload)

    if (res?.code === 200) {
      ElMessage.success(editingId.value ? '菜单更新成功' : '菜单新增成功')
      dialogVisible.value = false
      await fetchList()
      notifyDockUpdated()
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
  const nextStatus = Number(row.status) === 1 ? 2 : 1
  try {
    const res = await updateDockItem(row.id, { status: nextStatus })
    if (res?.code === 200) {
      ElMessage.success(nextStatus === 1 ? '已启用该菜单' : '已隐藏该菜单')
      await fetchList()
      notifyDockUpdated()
    } else {
      ElMessage.error(res?.msg || '状态更新失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '状态更新失败')
  }
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定删除菜单「${row.name}」吗？`, '删除确认', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        const res = await deleteDockItem(row.id)
        if (res?.code === 200) {
          ElMessage.success('删除成功')
          await fetchList()
          notifyDockUpdated()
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
  fetchList()
})
</script>

<style scoped>
.dock-table-icon {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
  background: rgba(255, 255, 255, 0.7);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.icon-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #909399;
  background: #f2f2f7;
  border-radius: 10px;
}

.icon-fallback.large {
  font-size: 12px;
}

.sub-path {
  margin-left: 8px;
  font-size: 12px;
  color: var(--mac-text-secondary, #6e6e73);
}

.icon-preview-box {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 14px;
  width: 100%;
  border-radius: 12px;
  background: rgba(242, 242, 247, 0.75);
  border: 1px solid rgba(0, 0, 0, 0.06);
}

.dock-preview-img {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
  background: #fff;
}

.preview-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.preview-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--mac-text-primary, #1d1d1f);
}

.preview-tip {
  font-size: 12px;
  color: var(--mac-text-secondary, #6e6e73);
}

.preset-icons {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.preset-item {
  width: 44px;
  height: 44px;
  padding: 3px;
  border-radius: 11px;
  border: 2px solid transparent;
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease;
  box-sizing: border-box;
}

.preset-item:hover {
  transform: scale(1.08);
}

.preset-item.active {
  border-color: var(--mac-blue, #007aff);
  box-shadow: 0 0 0 2px rgba(0, 122, 255, 0.2);
}

.preset-item img {
  width: 100%;
  height: 100%;
  border-radius: 8px;
  display: block;
}
</style>
