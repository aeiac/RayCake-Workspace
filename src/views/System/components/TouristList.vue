<template>
  <div class="mac-page">
    <!-- 顶部汇总 KPI -->
    <div class="summary-grid">
      <div class="mac-card summary-card">
        <div class="sum-label">累计游客数</div>
        <div class="sum-val">{{ summary.total_visitors }}</div>
      </div>
      <div class="mac-card summary-card">
        <div class="sum-label">今日活跃游客</div>
        <div class="sum-val blue">{{ summary.today_visitors }}</div>
      </div>
      <div class="mac-card summary-card">
        <div class="sum-label">累计访问 PV</div>
        <div class="sum-val green">{{ summary.total_pv }}</div>
      </div>
      <div class="mac-card summary-card">
        <div class="sum-label">已拉黑游客</div>
        <div class="sum-val red">{{ summary.blocked_count }}</div>
      </div>
    </div>

    <!-- 搜索筛选栏 -->
    <div class="mac-toolbar-card">
      <el-form :inline="true" :model="filters" @submit.prevent>
        <el-form-item label="访客">
          <el-input v-model="filters.name" placeholder="昵称 / UID / 备注" clearable style="width: 150px" />
        </el-form-item>
        <el-form-item label="IP">
          <el-input v-model="filters.ip" placeholder="IP 地址" clearable style="width: 130px" />
        </el-form-item>
        <el-form-item label="页面">
          <el-input v-model="filters.page_path" placeholder="访问路径" clearable style="width: 130px" />
        </el-form-item>
        <el-form-item label="设备">
          <el-select v-model="filters.device_type" placeholder="全部设备" clearable style="width: 115px">
            <el-option label="桌面端" value="Desktop" />
            <el-option label="移动端" value="Mobile" />
            <el-option label="平板" value="Tablet" />
            <el-option label="爬虫/脚本" value="Bot" />
          </el-select>
        </el-form-item>
        <el-form-item label="访问时间">
          <el-date-picker
            v-model="filters.visitRange"
            type="daterange"
            start-placeholder="开始"
            end-placeholder="结束"
            value-format="YYYY-MM-DD"
            style="width: 220px"
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 批量操作栏 -->
    <div class="mac-action-bar">
      <el-button
        type="warning"
        :disabled="!multipleSelection.length"
        @click="openBatchRemarkDialog"
      >
        批量备注 ({{ multipleSelection.length }})
      </el-button>
      <el-button
        type="danger"
        :disabled="!multipleSelection.length"
        @click="batchDelete"
      >
        批量删除
      </el-button>
      <el-button type="primary" plain :loading="simulating" @click="handleSimulateVisit">
        采集当前访客（测试）
      </el-button>
    </div>

    <!-- 访客列表表格 -->
    <el-table
      v-loading="loading"
      :data="visitors"
      stripe
      border
      style="width: 100%"
      row-key="id"
      @selection-change="handleSelectionChange"
    >
      <el-table-column type="selection" width="46" />
      <el-table-column prop="id" label="ID" width="60" align="center" />

      <el-table-column label="访客身份" min-width="150">
        <template #default="{ row }">
          <div class="cell-stack">
            <span class="cell-main">{{ row.nickname || '匿名访客' }}</span>
            <span class="cell-sub mono">{{ row.visitor_uid }}</span>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="IP / 归属地" min-width="155">
        <template #default="{ row }">
          <div class="cell-stack">
            <span class="cell-main mono">{{ row.ip || '-' }}</span>
            <span class="cell-sub">{{ row.location || '未知' }}</span>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="设备与系统环境" min-width="170">
        <template #default="{ row }">
          <div class="env-tags">
            <el-tag size="small" :type="deviceTagType(row.device_type)" effect="plain">
              {{ deviceLabel(row.device_type) }}
            </el-tag>
            <el-tag size="small" type="info" effect="plain">{{ row.os || '未知系统' }}</el-tag>
            <el-tag size="small" type="primary" effect="plain">{{ row.browser || '未知浏览器' }}</el-tag>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="最近访问页 / 来源" min-width="165" show-overflow-tooltip>
        <template #default="{ row }">
          <div class="cell-stack">
            <span class="cell-main mono">{{ row.last_page || '/' }}</span>
            <span class="cell-sub">来源：{{ row.referer || '直接访问' }}</span>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="访问/停留" width="105" align="center">
        <template #default="{ row }">
          <div class="cell-stack center">
            <span class="cell-main">{{ row.visit_count || 1 }} 次</span>
            <span class="cell-sub">{{ formatStay(row.stay_seconds) }}</span>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="状态" width="80" align="center">
        <template #default="{ row }">
          <el-tag :type="row.is_blocked ? 'danger' : 'success'" size="small">
            {{ row.is_blocked ? '已拉黑' : '正常' }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column prop="last_visit_at" label="最近访问" width="155" />

      <el-table-column label="操作" width="195" align="center">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="openDetailDrawer(row.id)">
            详情
          </el-button>
          <el-button type="primary" link size="small" @click="openRemarkDialog(row)">
            备注
          </el-button>
          <el-button
            :type="row.is_blocked ? 'success' : 'warning'"
            link
            size="small"
            @click="handleToggleBlock(row)"
          >
            {{ row.is_blocked ? '解封' : '拉黑' }}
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
        @current-change="fetchVisitors"
      />
    </div>

    <!-- 游客完整详情抽屉 -->
    <el-drawer
      v-model="detailVisible"
      :title="`游客档案详情 - ${detailData?.nickname || ''}`"
      size="540px"
      append-to-body
      destroy-on-close
    >
      <div v-loading="detailLoading" class="drawer-body" v-if="detailData">
        <!-- 1. 身份与备注 -->
        <div class="detail-section">
          <div class="section-head">
            <span>身份与状态</span>
            <el-tag :type="detailData.is_blocked ? 'danger' : 'success'" size="small">
              {{ detailData.is_blocked ? '已拉黑' : '正常访客' }}
            </el-tag>
          </div>
          <div class="kv-grid">
            <div class="kv-item">
              <span class="k">访客昵称</span>
              <span class="v">{{ detailData.nickname || '匿名访客' }}</span>
            </div>
            <div class="kv-item">
              <span class="k">访客 UID</span>
              <span class="v mono">{{ detailData.visitor_uid }}</span>
            </div>
            <div class="kv-item">
              <span class="k">首次访问</span>
              <span class="v">{{ detailData.first_visit_at || '-' }}</span>
            </div>
            <div class="kv-item">
              <span class="k">最近访问</span>
              <span class="v">{{ detailData.last_visit_at || '-' }}</span>
            </div>
            <div class="kv-item">
              <span class="k">累计访问次数</span>
              <span class="v">{{ detailData.visit_count }} 次</span>
            </div>
            <div class="kv-item">
              <span class="k">累计停留时长</span>
              <span class="v">{{ formatStay(detailData.stay_seconds) }}</span>
            </div>
          </div>
          <div class="remark-bar">
            <span class="k">管理员备注：</span>
            <span>{{ detailData.remark || '暂无备注' }}</span>
          </div>
        </div>

        <!-- 2. 网络与来源 -->
        <div class="detail-section">
          <div class="section-head"><span>网络与访问来源</span></div>
          <div class="kv-grid">
            <div class="kv-item">
              <span class="k">IP 地址</span>
              <span class="v mono">
                {{ detailData.ip || '-' }}
                <el-button type="primary" link size="small" @click="copyText(detailData.ip)">复制</el-button>
              </span>
            </div>
            <div class="kv-item">
              <span class="k">归属地 / 运营商</span>
              <span class="v">{{ detailData.location || '未知' }} · {{ detailData.isp || '未知' }}</span>
            </div>
            <div class="kv-item full">
              <span class="k">首次着陆页</span>
              <span class="v mono">{{ detailData.first_page || '/' }}</span>
            </div>
            <div class="kv-item full">
              <span class="k">最近访问页</span>
              <span class="v mono">{{ detailData.last_page || '/' }}</span>
            </div>
            <div class="kv-item full">
              <span class="k">来源渠道 (Referer)</span>
              <span class="v">{{ detailData.referer || '直接访问' }}</span>
            </div>
          </div>
        </div>

        <!-- 3. 设备与系统指纹 -->
        <div class="detail-section">
          <div class="section-head"><span>设备与系统环境</span></div>
          <div class="kv-grid">
            <div class="kv-item">
              <span class="k">设备类型</span>
              <span class="v">{{ deviceLabel(detailData.device_type) }}</span>
            </div>
            <div class="kv-item">
              <span class="k">操作系统</span>
              <span class="v">{{ detailData.os || '未知' }}</span>
            </div>
            <div class="kv-item">
              <span class="k">浏览器</span>
              <span class="v">{{ detailData.browser || '未知' }}</span>
            </div>
            <div class="kv-item">
              <span class="k">屏幕分辨率</span>
              <span class="v mono">{{ detailData.screen_resolution || '未上报' }}</span>
            </div>
            <div class="kv-item">
              <span class="k">系统语言</span>
              <span class="v">{{ detailData.language || '未上报' }}</span>
            </div>
            <div class="kv-item">
              <span class="k">时区</span>
              <span class="v">{{ detailData.timezone || '未上报' }}</span>
            </div>
          </div>
          <div class="ua-box">
            <div class="k" style="margin-bottom: 4px">原始 User-Agent</div>
            <pre class="ua-pre">{{ detailData.user_agent || '无记录' }}</pre>
          </div>
        </div>

        <!-- 4. 最近访问轨迹时间线 -->
        <div class="detail-section">
          <div class="section-head">
            <span>最近访问轨迹</span>
            <span class="k">最多保留 20 条</span>
          </div>
          <div v-if="detailData.visit_history?.length" class="history-list">
            <div class="history-item" v-for="(h, i) in detailData.visit_history" :key="i">
              <span class="h-dot"></span>
              <div class="h-body">
                <div class="h-page mono">{{ h.page }}</div>
                <div class="h-meta">{{ h.visited_at }} · 来源：{{ h.referer || '直接访问' }}</div>
              </div>
            </div>
          </div>
          <div v-else class="empty-history">暂无轨迹记录</div>
        </div>

        <!-- 底部快捷操作 -->
        <div class="drawer-actions">
          <el-button type="primary" @click="openRemarkDialog(detailData)">编辑昵称/备注</el-button>
          <el-button
            :type="detailData.is_blocked ? 'success' : 'warning'"
            @click="handleToggleBlock(detailData, true)"
          >
            {{ detailData.is_blocked ? '解除拉黑' : '一键拉黑 IP' }}
          </el-button>
        </div>
      </div>
    </el-drawer>

    <!-- 单个编辑昵称/备注弹窗 -->
    <el-dialog
      title="编辑访客备注"
      v-model="remarkDialogVisible"
      width="440px"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="80px">
        <el-form-item label="访客昵称">
          <el-input v-model="remarkForm.nickname" maxlength="60" placeholder="可为该访客起一个备注名" />
        </el-form-item>
        <el-form-item label="备注内容">
          <el-input v-model="remarkForm.remark" type="textarea" :rows="4" maxlength="500" placeholder="请输入备注..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="remarkDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveRemark">保存</el-button>
      </template>
    </el-dialog>

    <!-- 批量备注弹窗 -->
    <el-dialog
      title="批量添加备注"
      v-model="batchRemarkDialogVisible"
      width="420px"
      append-to-body
      destroy-on-close
    >
      <el-input
        type="textarea"
        v-model="batchRemarkText"
        placeholder="请输入批量备注内容"
        :rows="4"
        maxlength="500"
      />
      <template #footer>
        <el-button @click="batchRemarkDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveBatchRemark">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { extractPaginateData } from '../../../api/article'
import {
  getVisitorList,
  getVisitorDetail,
  updateVisitorRemark,
  batchVisitorRemark,
  toggleVisitorBlock,
  deleteVisitor,
  simulateVisitor,
} from '../../../api/visitor'

const loading = ref(false)
const saving = ref(false)
const simulating = ref(false)
const visitors = ref([])
const multipleSelection = ref([])

const summary = reactive({
  total_visitors: 0,
  today_visitors: 0,
  total_pv: 0,
  blocked_count: 0,
})

const filters = reactive({
  name: '',
  ip: '',
  page_path: '',
  device_type: '',
  visitRange: [],
})

const pagination = reactive({
  page: 1,
  per_page: 10,
  total: 0,
})

// 详情抽屉
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref(null)

// 备注弹窗
const remarkDialogVisible = ref(false)
const remarkTargetId = ref(null)
const remarkForm = reactive({
  nickname: '',
  remark: '',
})

// 批量备注弹窗
const batchRemarkDialogVisible = ref(false)
const batchRemarkText = ref('')

function deviceLabel(type) {
  const map = { Desktop: '桌面端', Mobile: '移动端', Tablet: '平板', Bot: '爬虫/脚本' }
  return map[type] || type || '未知'
}

function deviceTagType(type) {
  if (type === 'Mobile') return 'success'
  if (type === 'Tablet') return 'warning'
  if (type === 'Bot') return 'danger'
  return 'primary'
}

function formatStay(seconds) {
  const s = Number(seconds || 0)
  if (s < 60) return `${s} 秒`
  const m = Math.floor(s / 60)
  const r = s % 60
  return r > 0 ? `${m}分${r}秒` : `${m} 分钟`
}

async function fetchVisitors() {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      per_page: pagination.per_page,
    }
    if (filters.name) params.name = filters.name
    if (filters.ip) params.ip = filters.ip
    if (filters.page_path) params.page_path = filters.page_path
    if (filters.device_type) params.device_type = filters.device_type
    if (Array.isArray(filters.visitRange) && filters.visitRange.length === 2) {
      params.start_time = `${filters.visitRange[0]} 00:00:00`
      params.end_time = `${filters.visitRange[1]} 23:59:59`
    }

    const res = await getVisitorList(params)
    if (res?.code === 200) {
      const pageData = extractPaginateData(res.data)
      visitors.value = pageData.data
      pagination.total = pageData.total
      if (res.data?.summary) {
        Object.assign(summary, res.data.summary)
      }
    } else {
      ElMessage.error(res?.msg || '获取游客列表失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取游客列表失败')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.page = 1
  fetchVisitors()
}

function resetFilters() {
  filters.name = ''
  filters.ip = ''
  filters.page_path = ''
  filters.device_type = ''
  filters.visitRange = []
  pagination.page = 1
  fetchVisitors()
}

function handleSelectionChange(val) {
  multipleSelection.value = val
}

async function openDetailDrawer(visitorId) {
  detailVisible.value = true
  detailLoading.value = true
  try {
    const res = await getVisitorDetail(visitorId)
    if (res?.code === 200 && res.data?.info) {
      detailData.value = res.data.info
    } else {
      ElMessage.error(res?.msg || '获取游客详情失败')
      detailVisible.value = false
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取游客详情失败')
    detailVisible.value = false
  } finally {
    detailLoading.value = false
  }
}

function openRemarkDialog(row) {
  remarkTargetId.value = row.id
  remarkForm.nickname = row.nickname || ''
  remarkForm.remark = row.remark || ''
  remarkDialogVisible.value = true
}

async function saveRemark() {
  saving.value = true
  try {
    const res = await updateVisitorRemark(remarkTargetId.value, {
      nickname: remarkForm.nickname.trim(),
      remark: remarkForm.remark.trim(),
    })
    if (res?.code === 200) {
      ElMessage.success('备注已更新')
      remarkDialogVisible.value = false
      fetchVisitors()
      if (detailVisible.value && detailData.value?.id === remarkTargetId.value) {
        openDetailDrawer(remarkTargetId.value)
      }
    } else {
      ElMessage.error(res?.msg || '更新失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '更新失败')
  } finally {
    saving.value = false
  }
}

function openBatchRemarkDialog() {
  batchRemarkText.value = ''
  batchRemarkDialogVisible.value = true
}

async function saveBatchRemark() {
  if (!batchRemarkText.value.trim()) {
    ElMessage.warning('请输入备注内容')
    return
  }
  saving.value = true
  try {
    const ids = multipleSelection.value.map(v => v.id)
    const res = await batchVisitorRemark(ids, batchRemarkText.value.trim())
    if (res?.code === 200) {
      ElMessage.success('批量备注成功')
      batchRemarkDialogVisible.value = false
      multipleSelection.value = []
      fetchVisitors()
    } else {
      ElMessage.error(res?.msg || '批量备注失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '批量备注失败')
  } finally {
    saving.value = false
  }
}

async function handleToggleBlock(row, refreshDrawer = false) {
  const action = row.is_blocked ? '解除拉黑' : '拉黑并同步加入IP黑名单'
  ElMessageBox.confirm(`确定对访客「${row.nickname || row.ip}」执行${action}吗？`, '确认操作', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        const res = await toggleVisitorBlock(row.id)
        if (res?.code === 200) {
          ElMessage.success('操作成功')
          fetchVisitors()
          if (refreshDrawer && detailVisible.value) {
            openDetailDrawer(row.id)
          }
        } else {
          ElMessage.error(res?.msg || '操作失败')
        }
      } catch (error) {
        ElMessage.error(error?.msg || error?.message || '操作失败')
      }
    })
    .catch(() => {})
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定删除访客「${row.nickname || row.ip}」记录吗？`, '删除确认', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        const res = await deleteVisitor(row.id)
        if (res?.code === 200) {
          ElMessage.success('删除成功')
          fetchVisitors()
        } else {
          ElMessage.error(res?.msg || '删除失败')
        }
      } catch (error) {
        ElMessage.error(error?.msg || error?.message || '删除失败')
      }
    })
    .catch(() => {})
}

function batchDelete() {
  ElMessageBox.confirm(`确定删除选中的 ${multipleSelection.value.length} 条访客记录吗？`, '批量删除', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      const results = await Promise.all(
        multipleSelection.value.map(v => deleteVisitor(v.id))
      )
      const failed = results.filter(r => r?.code !== 200).length
      ElMessage.success(failed ? `删除完成，${failed} 条失败` : '批量删除成功')
      multipleSelection.value = []
      fetchVisitors()
    })
    .catch(() => {})
}

async function handleSimulateVisit() {
  simulating.value = true
  try {
    const res = await simulateVisitor({
      page: window.location.pathname || '/index',
      referer: document.referrer || '直接访问',
      screen_resolution: `${window.screen.width}x${window.screen.height}`,
      language: navigator.language || 'zh-CN',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Shanghai',
      stay_seconds: Math.floor(Math.random() * 120) + 15,
    })
    if (res?.code === 200) {
      ElMessage.success('已采集当前访客信息，点击「详情」可查看完整档案')
      fetchVisitors()
    } else {
      ElMessage.error(res?.msg || '采集失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '采集失败')
  } finally {
    simulating.value = false
  }
}

async function copyText(text) {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('已复制到剪贴板')
  } catch {
    ElMessage.info(text)
  }
}

onMounted(() => {
  fetchVisitors()
})
</script>

<style scoped>
.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(155px, 1fr));
  gap: 12px;
}

.summary-card {
  padding: 14px 16px;
}

.sum-label {
  font-size: 12px;
  color: var(--mac-text-secondary, #6e6e73);
}

.sum-val {
  margin-top: 4px;
  font-size: 24px;
  font-weight: 700;
  color: #1d1d1f;
  font-variant-numeric: tabular-nums;
}

.sum-val.blue { color: #007aff; }
.sum-val.green { color: #28cd41; }
.sum-val.red { color: #ff3b30; }

.cell-stack {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cell-stack.center {
  align-items: center;
}

.cell-main {
  font-size: 13px;
  font-weight: 600;
  color: #1d1d1f;
}

.cell-sub {
  font-size: 11.5px;
  color: #86868b;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.env-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.drawer-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 0 4px 16px;
}

.detail-section {
  padding: 14px 16px;
  border-radius: 12px;
  background: #f8f9fb;
  border: 1px solid #eceef2;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 700;
  color: #111113;
  margin-bottom: 12px;
}

.kv-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
}

.kv-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.kv-item.full {
  grid-column: span 2;
}

.k {
  font-size: 11.5px;
  color: #86868b;
}

.v {
  font-size: 13px;
  color: #1d1d1f;
  word-break: break-all;
}

.remark-bar {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed #e5e7eb;
  font-size: 13px;
  color: #1d1d1f;
}

.ua-box {
  margin-top: 10px;
}

.ua-pre {
  margin: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: #1c1c1e;
  color: #e5e5ea;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 240px;
  overflow-y: auto;
}

.history-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.h-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #007aff;
  margin-top: 5px;
  flex-shrink: 0;
}

.h-page {
  font-size: 13px;
  font-weight: 600;
  color: #1d1d1f;
  word-break: break-all;
}

.h-meta {
  font-size: 11.5px;
  color: #86868b;
  margin-top: 2px;
}

.empty-history {
  font-size: 12.5px;
  color: #8e8e93;
  text-align: center;
  padding: 14px 0;
}

.drawer-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
</style>
