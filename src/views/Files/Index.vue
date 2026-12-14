<template>
  <div class="mac-page files-page">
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

        <el-button size="small" plain @click="showDetails = !showDetails">
          {{ showDetails ? '隐藏详情栏' : '显示详情栏' }}
        </el-button>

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

    <!-- 主内容区：左侧文件视图 + 右侧 File details 详情侧栏 -->
    <div class="files-split">
      <div class="files-main">
        <!-- Finder 图标网格视图 -->
        <div v-if="viewMode === 'grid'" v-loading="loading" class="file-grid-wrap">
          <div v-if="fileList.length" class="file-grid">
            <div
              class="mac-card file-card"
              :class="{ selected: selectedFile?.id === item.id }"
              v-for="item in fileList"
              :key="item.id"
              @click="selectFile(item)"
            >
              <div class="file-thumb">
                <el-image
                  v-if="isImage(item)"
                  :src="resolveFileUrl(item.file_path)"
                  :preview-src-list="[resolveFileUrl(item.file_path)]"
                  preview-teleported
                  fit="cover"
                  class="thumb-img"
                  @click.stop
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
                <el-button type="primary" link size="small" @click.stop="copyUrl(item)">复制链接</el-button>
                <el-button type="danger" link size="small" @click.stop="handleSoftDelete(item)">移入废纸篓</el-button>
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
          highlight-current-row
          style="width: 100%"
          @row-click="selectFile"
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
                @click.stop
              />
              <el-tag v-else size="small" type="info">{{ (row.file_extension || 'FILE').toUpperCase() }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="file_name" label="文件名" min-width="160" show-overflow-tooltip />
          <el-table-column label="大小" width="90" align="center">
            <template #default="{ row }">{{ formatSize(row.file_size) }}</template>
          </el-table-column>
          <el-table-column prop="storage_type" label="存储" width="80" align="center" />
          <el-table-column prop="created_at" label="上传时间" width="155" />
          <el-table-column label="操作" width="165" align="center">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click.stop="copyUrl(row)">复制链接</el-button>
              <el-button type="danger" link size="small" @click.stop="handleSoftDelete(row)">移入废纸篓</el-button>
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

      <!-- 右侧 File details 详情侧栏 -->
      <aside v-if="showDetails" class="mac-card file-detail-panel">
        <div class="detail-header">
          <span>文件详情</span>
          <el-tag v-if="selectedFile" size="small" type="info">
            #{{ selectedFile.id }}
          </el-tag>
        </div>

        <template v-if="selectedFile">
          <div class="detail-preview">
            <el-image
              v-if="isImage(selectedFile)"
              :src="resolveFileUrl(selectedFile.file_path)"
              :preview-src-list="[resolveFileUrl(selectedFile.file_path)]"
              preview-teleported
              fit="contain"
              class="detail-preview-img"
            />
            <div v-else class="ext-badge large">
              {{ (selectedFile.file_extension || 'FILE').toUpperCase() }}
            </div>
          </div>

          <div class="detail-filename" :title="selectedFile.file_name">
            {{ selectedFile.file_name }}
          </div>

          <!-- 元数据列表 -->
          <div class="meta-list">
            <div class="meta-row">
              <span class="meta-k">文件格式</span>
              <span class="meta-v">{{ (selectedFile.file_extension || '-').toUpperCase() }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-k">文件大小</span>
              <span class="meta-v">{{ formatSize(selectedFile.file_size) }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-k">存储方式</span>
              <span class="meta-v">{{ selectedFile.storage_type || 'local' }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-k">上传时间</span>
              <span class="meta-v">{{ selectedFile.upload_time || selectedFile.created_at || '-' }}</span>
            </div>
            <div class="meta-row" v-if="selectedFile.md5_hash">
              <span class="meta-k">MD5</span>
              <span class="meta-v mono" :title="selectedFile.md5_hash">
                {{ String(selectedFile.md5_hash).slice(0, 14) }}...
              </span>
            </div>
          </div>

          <!-- 可编辑标签与备注 -->
          <div class="detail-edit-box">
            <div class="edit-label">业务标签</div>
            <el-input
              v-model="detailEdit.business_tag"
              size="small"
              placeholder="如：封面、文章插图、图标"
              maxlength="100"
            />

            <div class="edit-label" style="margin-top: 8px">备注说明</div>
            <el-input
              v-model="detailEdit.remark"
              type="textarea"
              :rows="2"
              size="small"
              placeholder="可选备注信息"
              maxlength="200"
            />

            <el-button
              type="primary"
              size="small"
              plain
              :loading="savingDetail"
              style="margin-top: 8px; width: 100%"
              @click="saveFileDetail"
            >
              保存标签与备注
            </el-button>
          </div>

          <!-- 外链展示与快捷操作 -->
          <div class="detail-url-box">
            <div class="edit-label">访问外链</div>
            <div class="url-text mono selectable">{{ resolveFileUrl(selectedFile.file_path) || '-' }}</div>
          </div>

          <div class="detail-actions">
            <el-button type="primary" size="small" @click="copyUrl(selectedFile)">复制外链</el-button>
            <el-button size="small" plain @click="downloadFile(selectedFile)">下载原文件</el-button>
          </div>
        </template>

        <div v-else class="detail-empty">
          点击左侧任意文件或图片，在此查看完整元数据、标签与外链。
        </div>
      </aside>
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
const savingDetail = ref(false)
const viewMode = ref('grid')
const showDetails = ref(true)
const fileList = ref([])
const selectedFile = ref(null)
const fileInputRef = ref(null)

const detailEdit = reactive({
  business_tag: '',
  remark: '',
})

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

function selectFile(item) {
  selectedFile.value = item
  detailEdit.business_tag = item?.business_tag || ''
  detailEdit.remark = item?.remark || ''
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
      if (selectedFile.value) {
        const refreshed = fileList.value.find(f => f.id === selectedFile.value.id)
        if (refreshed) {
          selectFile(refreshed)
        } else {
          selectedFile.value = fileList.value[0] || null
          if (selectedFile.value) selectFile(selectedFile.value)
        }
      } else if (fileList.value.length > 0) {
        selectFile(fileList.value[0])
      }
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

async function saveFileDetail() {
  if (!selectedFile.value) return
  savingDetail.value = true
  try {
    const res = await operateFile(selectedFile.value.id, {
      business_tag: detailEdit.business_tag.trim(),
      remark: detailEdit.remark.trim(),
    })
    if (res?.code === 200) {
      selectedFile.value.business_tag = detailEdit.business_tag.trim()
      selectedFile.value.remark = detailEdit.remark.trim()
      ElMessage.success('文件标签与备注已保存')
    } else {
      ElMessage.error(res?.msg || '保存失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '保存失败')
  } finally {
    savingDetail.value = false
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

function downloadFile(item) {
  const url = resolveFileUrl(item.file_path)
  if (!url) {
    ElMessage.warning('该文件没有可下载链接')
    return
  }
  const a = document.createElement('a')
  a.href = url
  a.download = item.file_name || 'download'
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.click()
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
          if (selectedFile.value?.id === item.id) {
            selectedFile.value = null
          }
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
.files-split {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.files-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.file-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 14px;
}

.file-card {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
  border: 1.5px solid transparent;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.file-card.selected {
  border-color: var(--mac-blue, #007aff);
  box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.14);
}

.file-thumb {
  height: 108px;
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

.ext-badge.large {
  padding: 12px 20px;
  font-size: 16px;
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

/* 右侧 File details 详情侧栏 */
.file-detail-panel {
  width: 290px;
  flex-shrink: 0;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: sticky;
  top: 0;
}

.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 700;
  color: var(--mac-text-primary, #1d1d1f);
}

.detail-preview {
  height: 148px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.04);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-preview-img {
  width: 100%;
  height: 100%;
}

.detail-filename {
  font-size: 14px;
  font-weight: 600;
  color: var(--mac-text-primary, #1d1d1f);
  word-break: break-all;
}

.meta-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 0;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.meta-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
}

.meta-k {
  color: var(--mac-text-secondary, #6e6e73);
  flex-shrink: 0;
}

.meta-v {
  color: var(--mac-text-primary, #1d1d1f);
  font-weight: 500;
  text-align: right;
  word-break: break-all;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.edit-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--mac-text-secondary, #6e6e73);
  margin-bottom: 4px;
}

.detail-url-box {
  display: flex;
  flex-direction: column;
}

.url-text {
  padding: 6px 8px;
  border-radius: 7px;
  background: rgba(0, 0, 0, 0.04);
  font-size: 11.5px;
  color: var(--mac-text-secondary, #6e6e73);
  word-break: break-all;
  line-height: 1.4;
}

.detail-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.detail-empty {
  padding: 36px 8px;
  text-align: center;
  font-size: 12.5px;
  color: #8e8e93;
  line-height: 1.6;
}

@media (max-width: 900px) {
  .files-split {
    flex-direction: column;
  }
  .file-detail-panel {
    width: 100%;
    position: static;
  }
}
</style>
