<template>
  <div class="mac-page">
    <!-- 顶部工具栏：搜索 + 视图切换 + 上传 -->
    <div class="mac-toolbar-card">
      <div class="mac-toolbar-group">
        <el-input
          v-model="filters.file_name"
          placeholder="搜索文件名..."
          clearable
          style="width: 200px"
          @keyup.enter="handleSearch"
        />
        <el-select v-model="filters.storage" placeholder="存储方式" clearable style="width: 120px" @change="handleSearch">
          <el-option label="本地 local" value="local" />
          <el-option label="对象存储 oss" value="oss" />
        </el-select>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="resetFilters">重置</el-button>
      </div>

      <div class="mac-toolbar-group">
        <el-radio-group v-model="viewMode" size="small">
          <el-radio-button value="grid">图标视图</el-radio-button>
          <el-radio-button value="list">列表视图</el-radio-button>
        </el-radio-group>

        <el-button type="primary" :loading="uploading" @click="triggerUpload">
          上传文件
        </el-button>
        <input
          ref="fileInputRef"
          type="file"
          style="display: none"
          @change="handleFileChange"
        />
      </div>
    </div>

    <!-- Finder 图标网格视图 -->
    <div v-if="viewMode === 'grid'" v-loading="loading" class="file-grid-wrap">
      <div v-if="fileList.length" class="file-grid">
        <div class="mac-card file-card" v-for="item in fileList" :key="item.id">
          <div class="file-thumb">
            <el-image
              v-if="isImage(item)"
              :src="resolveFileUrl(item.file_path)"
              :preview-src-list="[resolveFileUrl(item.file_path)]"
              preview-teleported
              fit="cover"
              class="thumb-img"
            >
              <template #error>
                <div class="ext-badge">{{ (item.file_extension || 'IMG').toUpperCase() }}</div>
              </template>
            </el-image>
            <div v-else class="ext-badge">{{ (item.file_extension || 'FILE').toUpperCase() }}</div>
          </div>

          <div class="file-name" :title="item.file_name">{{ item.file_name }}</div>
          <div class="file-meta">
            <span>{{ formatSize(item.file_size) }}</span>
            <span>{{ item.storage_type || 'local' }}</span>
          </div>

          <div class="file-actions">
            <el-button type="primary" link size="small" @click="copyUrl(item)">复制链接</el-button>
            <el-button type="danger" link size="small" @click="handleSoftDelete(item)">移入废纸篓</el-button>
          </div>
        </div>
      </div>
      <div v-else class="mac-card empty-box">暂无文件记录，点击右上角「上传文件」添加</div>
    </div>

    <!-- 列表视图 -->
    <el-table
      v-else
      v-loading="loading"
      :data="fileList"
      row-key="id"
      stripe
      border
      style="width: 100%"
    >
      <el-table-column prop="id" label="ID" width="65" align="center" />
      <el-table-column label="预览" width="76" align="center">
        <template #default="{ row }">
          <el-image
            v-if="isImage(row)"
            :src="resolveFileUrl(row.file_path)"
            :preview-src-list="[resolveFileUrl(row.file_path)]"
            preview-teleported
            fit="cover"
            class="table-thumb"
          />
          <el-tag v-else size="small" type="info">{{ (row.file_extension || 'FILE').toUpperCase() }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="file_name" label="文件名" min-width="180" show-overflow-tooltip />
      <el-table-column label="大小" width="95" align="center">
        <template #default="{ row }">{{ formatSize(row.file_size) }}</template>
      </el-table-column>
      <el-table-column prop="storage_type" label="存储" width="85" align="center" />
      <el-table-column prop="created_at" label="上传时间" width="160" />
      <el-table-column label="操作" width="170" align="center">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="copyUrl(row)">复制链接</el-button>
          <el-button type="danger" link size="small" @click="handleSoftDelete(row)">移入废纸篓</el-button>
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
        @current-change="fetchFiles"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { extractPaginateData } from '../../api/article'
import { getFileList, uploadFile, operateFile } from '../../api/file'

const loading = ref(false)
const uploading = ref(false)
const viewMode = ref('grid')
const fileList = ref([])
const fileInputRef = ref(null)

const filters = reactive({
  file_name: '',
  storage: '',
})

const pagination = reactive({
  page: 1,
  per_page: 12,
  total: 0,
})

const apiOrigin = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/admin\/?$/i, '')

function resolveFileUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${apiOrigin}${normalized}`
}

function isImage(item) {
  const ext = String(item.file_extension || '').toLowerCase()
  const mime = String(item.file_type || '').toLowerCase()
  return ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'].includes(ext) || mime.startsWith('image/')
}

function formatSize(bytes) {
  const n = Number(bytes || 0)
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

async function fetchFiles() {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      per_page: pagination.per_page,
      is_deleted: 0,
    }
    if (filters.file_name) params.file_name = filters.file_name
    if (filters.storage) params.storage = filters.storage

    const res = await getFileList(params)
    if (res?.code === 200) {
      const pageData = extractPaginateData(res.data)
      fileList.value = pageData.data
      pagination.total = pageData.total
    } else {
      ElMessage.error(res?.msg || '获取文件列表失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取文件列表失败')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.page = 1
  fetchFiles()
}

function resetFilters() {
  filters.file_name = ''
  filters.storage = ''
  pagination.page = 1
  fetchFiles()
}

function triggerUpload() {
  fileInputRef.value?.click()
}

async function handleFileChange(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return

  uploading.value = true
  try {
    const res = await uploadFile(file)
    if (res?.code === 200) {
      ElMessage.success('文件上传成功')
      fetchFiles()
    } else {
      ElMessage.error(res?.msg || '上传失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '上传失败')
  } finally {
    uploading.value = false
  }
}

async function copyUrl(item) {
  const url = resolveFileUrl(item.file_path)
  if (!url) {
    ElMessage.warning('该文件没有可用路径')
    return
  }
  try {
    await navigator.clipboard.writeText(url)
    ElMessage.success('文件链接已复制')
  } catch {
    ElMessage.info(url)
  }
}

function handleSoftDelete(item) {
  ElMessageBox.confirm(`确定将文件「${item.file_name}」移入垃圾桶吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        const res = await operateFile(item.id, { is_deleted: 1 })
        if (res?.code === 200) {
          ElMessage.success('已移入垃圾桶')
          fetchFiles()
        } else {
          ElMessage.error(res?.msg || '操作失败')
        }
      } catch (error) {
        ElMessage.error(error?.msg || error?.message || '操作失败')
      }
    })
    .catch(() => {})
}

onMounted(() => {
  fetchFiles()
})
</script>

<style scoped>
.file-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  gap: 14px;
}

.file-card {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.file-thumb {
  height: 112px;
  border-radius: 10px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.04);
  display: flex;
  align-items: center;
  justify-content: center;
}

.thumb-img {
  width: 100%;
  height: 100%;
}

.ext-badge {
  padding: 6px 12px;
  border-radius: 8px;
  background: rgba(0, 122, 255, 0.12);
  color: #007aff;
  font-size: 13px;
  font-weight: 700;
}

.file-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--mac-text-primary, #1d1d1f);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-meta {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--mac-text-secondary, #6e6e73);
}

.file-actions {
  display: flex;
  justify-content: space-between;
  border-top: 1px solid rgba(0, 0, 0, 0.05);
  padding-top: 6px;
}

.table-thumb {
  width: 38px;
  height: 38px;
  border-radius: 6px;
}

.empty-box {
  text-align: center;
  padding: 46px 0;
  color: #8e8e93;
  font-size: 13.5px;
}
</style>
