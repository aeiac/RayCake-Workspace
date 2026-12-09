<template>
  <div class="mac-page">
    <!-- 搜索过滤栏 -->
    <div class="mac-toolbar-card">
      <el-form :inline="true" :model="filters" @submit.prevent>
        <el-form-item label="接口路径">
          <el-input v-model="filters.path" placeholder="如 admin/article" clearable style="width: 180px" />
        </el-form-item>
        <el-form-item label="IP 地址">
          <el-input v-model="filters.ip" placeholder="输入 IP" clearable style="width: 140px" />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="filters.timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 330px"
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 日志表格 -->
    <el-table
      v-loading="loading"
      :data="logList"
      row-key="id"
      stripe
      border
      style="width: 100%"
    >
      <el-table-column prop="id" label="ID" width="70" align="center" />
      <el-table-column prop="admin_users_id" label="操作人ID" width="90" align="center" />
      <el-table-column prop="path" label="接口路径" min-width="190" show-overflow-tooltip>
        <template #default="{ row }">
          <span class="mono-text">{{ row.path }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="ip" label="IP 地址" width="135" />
      <el-table-column prop="ua" label="客户端 UA" min-width="160" show-overflow-tooltip />
      <el-table-column prop="created_at" label="请求时间" width="165" />
      <el-table-column label="操作" width="95" align="center">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="openDetail(row)">
            请求参数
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
        @current-change="fetchLogs"
      />
    </div>

    <!-- 请求参数详情弹窗 -->
    <el-dialog
      v-model="detailVisible"
      :title="`请求参数详情 - #${detailRow?.id || ''}`"
      width="560px"
      append-to-body
      destroy-on-close
    >
      <div class="detail-meta">
        <div><strong>接口路径：</strong><span class="mono-text">{{ detailRow?.path }}</span></div>
        <div><strong>IP 地址：</strong>{{ detailRow?.ip }}</div>
        <div><strong>时间：</strong>{{ detailRow?.created_at }}</div>
      </div>
      <pre class="json-pre">{{ formattedRequest }}</pre>
      <template #footer>
        <el-button type="primary" @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { extractPaginateData } from '../../../api/article'
import { getLogList } from '../../../api/log'

const loading = ref(false)
const logList = ref([])

const filters = reactive({
  path: '',
  ip: '',
  timeRange: [],
})

const pagination = reactive({
  page: 1,
  per_page: 15,
  total: 0,
})

const detailVisible = ref(false)
const detailRow = ref(null)

const formattedRequest = computed(() => {
  const raw = detailRow.value?.request
  if (!raw) return '{}'
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    return JSON.stringify(parsed, null, 2)
  } catch {
    return String(raw)
  }
})

async function fetchLogs() {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      per_page: pagination.per_page,
    }
    if (filters.path) params.path = filters.path
    if (filters.ip) params.ip = filters.ip
    if (Array.isArray(filters.timeRange) && filters.timeRange.length === 2) {
      params.start_time = filters.timeRange[0]
      params.end_time = filters.timeRange[1]
    }

    const res = await getLogList(params)
    if (res?.code === 200) {
      const pageData = extractPaginateData(res.data)
      logList.value = pageData.data
      pagination.total = pageData.total
    } else {
      ElMessage.error(res?.msg || '获取操作日志失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取操作日志失败')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.page = 1
  fetchLogs()
}

function resetFilters() {
  filters.path = ''
  filters.ip = ''
  filters.timeRange = []
  pagination.page = 1
  fetchLogs()
}

function openDetail(row) {
  detailRow.value = row
  detailVisible.value = true
}

onMounted(() => {
  fetchLogs()
})
</script>

<style scoped>
.mono-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
}

.detail-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: var(--mac-text-secondary, #6e6e73);
  margin-bottom: 12px;
}

.json-pre {
  margin: 0;
  padding: 12px 14px;
  border-radius: 10px;
  background: #1c1c1e;
  color: #e5e5ea;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.5;
  max-height: 320px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
