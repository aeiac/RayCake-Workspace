<template>
  <div class="mac-page cb-log-page">
    <!-- 顶部汇总条 -->
    <div class="cb-summary-row">
      <div class="mac-card cb-stat-card">
        <div class="cb-stat-label">回调总数</div>
        <div class="cb-stat-val">{{ summary.total }}</div>
      </div>
      <div class="mac-card cb-stat-card">
        <div class="cb-stat-label">处理成功</div>
        <div class="cb-stat-val success">{{ summary.success }}</div>
      </div>
      <div class="mac-card cb-stat-card">
        <div class="cb-stat-label">处理失败</div>
        <div class="cb-stat-val danger">{{ summary.fail }}</div>
      </div>
    </div>

    <!-- 筛选工具栏 -->
    <div class="mac-toolbar-card cb-filter-bar">
      <el-input
        v-model="filters.keyword"
        placeholder="搜索名称 / 编码 / URL / 来源IP / 错误信息"
        clearable
        style="width: 260px"
        @keyup.enter="fetchList(1)"
      />
      <el-input
        v-model="filters.third_party"
        placeholder="第三方平台 (wechat/alipay...)"
        clearable
        style="width: 190px"
        @keyup.enter="fetchList(1)"
      />
      <el-select v-model="filters.env" placeholder="全部环境" clearable style="width: 120px">
        <el-option label="dev" value="dev" />
        <el-option label="test" value="test" />
        <el-option label="prod" value="prod" />
      </el-select>
      <el-select v-model="filters.is_success" placeholder="全部结果" clearable style="width: 120px">
        <el-option label="成功" :value="1" />
        <el-option label="失败" :value="0" />
      </el-select>
      <el-button type="primary" @click="fetchList(1)">查询</el-button>
      <el-button @click="resetFilters">重置</el-button>
    </div>

    <!-- 回调日志表格 -->
    <el-table :data="list" v-loading="loading" style="width: 100%">
      <el-table-column prop="id" label="ID" width="66" />
      <el-table-column label="名称 / 编码" min-width="160">
        <template #default="{ row }">
          <div class="cb-name-cell">
            <span class="cb-name">{{ row.name || '-' }}</span>
            <span v-if="row.code" class="cb-code">{{ row.code }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="third_party" label="第三方平台" width="115">
        <template #default="{ row }">
          <el-tag size="small" effect="plain">{{ row.third_party || '-' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="env" label="环境" width="80">
        <template #default="{ row }">
          <el-tag
            size="small"
            :type="row.env === 'prod' ? 'danger' : row.env === 'test' ? 'warning' : 'info'"
          >
            {{ row.env || '-' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="请求方法 & URL" min-width="220">
        <template #default="{ row }">
          <div class="cb-url-cell" :title="row.request_url">
            <span class="cb-method">{{ row.request_method || 'POST' }}</span>
            <span class="cb-url">{{ row.request_url || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="http_status" label="HTTP" width="76">
        <template #default="{ row }">{{ row.http_status ?? '-' }}</template>
      </el-table-column>
      <el-table-column label="结果" width="84">
        <template #default="{ row }">
          <el-tag size="small" :type="Number(row.is_success) === 1 ? 'success' : 'danger'">
            {{ Number(row.is_success) === 1 ? '成功' : '失败' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="retry_count" label="重试" width="66" />
      <el-table-column prop="source_ip" label="来源 IP" width="126">
        <template #default="{ row }">{{ row.source_ip || '-' }}</template>
      </el-table-column>
      <el-table-column prop="created_at" label="回调时间" width="166" />
      <el-table-column label="操作" width="130" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="openDetail(row)">详情</el-button>
          <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="mac-pagination">
      <el-pagination
        background
        layout="total, prev, pager, next"
        :total="pagination.total"
        :page-size="pagination.per_page"
        :current-page="pagination.page"
        @current-change="(p) => fetchList(p)"
      />
    </div>

    <!-- 回调报文详情抽屉 -->
    <el-drawer
      v-model="detailVisible"
      :title="`回调日志详情 #${activeLog?.id || ''}`"
      size="540px"
      append-to-body
      destroy-on-close
    >
      <div v-if="activeLog" class="cb-detail-wrap">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="业务名称">{{ activeLog.name || '-' }}</el-descriptions-item>
          <el-descriptions-item label="唯一编码">{{ activeLog.code || '-' }}</el-descriptions-item>
          <el-descriptions-item label="第三方平台">{{ activeLog.third_party || '-' }}</el-descriptions-item>
          <el-descriptions-item label="运行环境">{{ activeLog.env || '-' }}</el-descriptions-item>
          <el-descriptions-item label="请求方法">{{ activeLog.request_method || '-' }}</el-descriptions-item>
          <el-descriptions-item label="HTTP 状态码">{{ activeLog.http_status ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="业务状态码">{{ activeLog.res_status ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="重试次数">{{ activeLog.retry_count ?? 0 }}</el-descriptions-item>
          <el-descriptions-item label="来源 IP">{{ activeLog.source_ip || '-' }}</el-descriptions-item>
          <el-descriptions-item label="回调时间">{{ activeLog.created_at || '-' }}</el-descriptions-item>
          <el-descriptions-item label="回调 URL" :span="2">
            <span class="selectable">{{ activeLog.request_url || '-' }}</span>
          </el-descriptions-item>
          <el-descriptions-item v-if="activeLog.error_message" label="错误信息" :span="2">
            <span class="cb-err-text selectable">{{ activeLog.error_message }}</span>
          </el-descriptions-item>
        </el-descriptions>

        <div class="cb-json-block">
          <div class="cb-json-head">
            <span>请求报文 (request_payload)</span>
            <el-button link type="primary" size="small" @click="copyJson(activeLog.request_payload)">
              复制 JSON
            </el-button>
          </div>
          <pre class="cb-json-pre selectable">{{ formatJson(activeLog.request_payload) }}</pre>
        </div>

        <div class="cb-json-block">
          <div class="cb-json-head">
            <span>响应数据 (res_data)</span>
            <el-button link type="primary" size="small" @click="copyJson(activeLog.res_data)">
              复制 JSON
            </el-button>
          </div>
          <pre class="cb-json-pre selectable">{{ formatJson(activeLog.res_data) }}</pre>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCallbackLogList, deleteCallbackLog } from '../../../api/log'

const loading = ref(false)
const list = ref([])
const summary = reactive({ total: 0, success: 0, fail: 0 })
const filters = reactive({
  keyword: '',
  third_party: '',
  env: '',
  is_success: '',
})
const pagination = reactive({ page: 1, per_page: 15, total: 0 })

const detailVisible = ref(false)
const activeLog = ref(null)

async function fetchList(page = pagination.page) {
  loading.value = true
  pagination.page = page
  try {
    const params = { page, per_page: pagination.per_page }
    if (filters.keyword) params.keyword = filters.keyword
    if (filters.third_party) params.third_party = filters.third_party
    if (filters.env) params.env = filters.env
    if (filters.is_success !== '' && filters.is_success !== null && filters.is_success !== undefined) {
      params.is_success = filters.is_success
    }
    const res = await getCallbackLogList(params)
    if (res?.code === 200) {
      const s = res.data?.summary || {}
      summary.total = s.total || 0
      summary.success = s.success || 0
      summary.fail = s.fail || 0

      const info = res.data?.info || {}
      list.value = info.data || []
      pagination.total = info.total || 0
    } else {
      ElMessage.error(res?.msg || '获取回调日志失败')
    }
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '获取回调日志失败')
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.keyword = ''
  filters.third_party = ''
  filters.env = ''
  filters.is_success = ''
  fetchList(1)
}

function openDetail(row) {
  activeLog.value = row
  detailVisible.value = true
}

function formatJson(val) {
  if (val === null || val === undefined || val === '') return '无数据'
  if (typeof val === 'string') {
    try {
      return JSON.stringify(JSON.parse(val), null, 2)
    } catch {
      return val
    }
  }
  try {
    return JSON.stringify(val, null, 2)
  } catch {
    return String(val)
  }
}

async function copyJson(val) {
  const text = formatJson(val)
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('已复制报文')
  } catch {
    ElMessage.info('复制失败，请手动选中复制')
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除回调日志 #${row.id}（${row.name || ''}）吗？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    const res = await deleteCallbackLog(row.id)
    if (res?.code === 200) {
      ElMessage.success('已删除')
      fetchList()
    } else {
      ElMessage.error(res?.msg || '删除失败')
    }
  } catch {
    // 取消
  }
}

onMounted(() => {
  fetchList(1)
})
</script>

<style scoped>
.cb-log-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cb-summary-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(140px, 1fr));
  gap: 12px;
}

.cb-stat-card {
  padding: 14px 18px;
}

.cb-stat-label {
  font-size: 12px;
  color: var(--mac-text-secondary);
}

.cb-stat-val {
  margin-top: 6px;
  font-size: 24px;
  font-weight: 700;
  color: var(--mac-text-primary);
  font-variant-numeric: tabular-nums;
}

.cb-stat-val.success {
  color: #28cd41;
}

.cb-stat-val.danger {
  color: #ff3b30;
}

.cb-filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.cb-name-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cb-name {
  font-weight: 600;
}

.cb-code {
  font-size: 11.5px;
  color: var(--mac-text-secondary);
}

.cb-url-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.cb-method {
  padding: 1px 6px;
  border-radius: 5px;
  background: rgba(0, 122, 255, 0.12);
  color: #0066d6;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}

.cb-url {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12.5px;
}

.cb-detail-wrap {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.cb-err-text {
  color: #ff3b30;
  word-break: break-all;
}

.cb-json-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cb-json-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 600;
  color: var(--mac-text-primary);
}

.cb-json-pre {
  margin: 0;
  padding: 12px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.04);
  border: 1px solid var(--mac-divider);
  font-size: 12px;
  line-height: 1.55;
  max-height: 260px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
