<template>
  <div class="mac-page">
    <!-- 顶部状态切换 + 搜索 + 测试录入 -->
    <div class="mac-toolbar-card">
      <div class="mac-toolbar-group">
        <el-radio-group v-model="filters.status" @change="handleSearch">
          <el-radio-button value="">全部 ({{ counts.all }})</el-radio-button>
          <el-radio-button :value="0">待审核 ({{ counts.pending }})</el-radio-button>
          <el-radio-button :value="1">已通过 ({{ counts.approved }})</el-radio-button>
          <el-radio-button :value="2">已驳回 ({{ counts.rejected }})</el-radio-button>
        </el-radio-group>

        <el-input
          v-model="filters.keyword"
          placeholder="搜索姓名、邮箱、IP、内容"
          clearable
          style="width: 220px"
          @keyup.enter="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="resetFilters">重置</el-button>
      </div>

      <div class="mac-toolbar-group">
        <el-button type="primary" plain @click="openTestDialog">模拟留言</el-button>
      </div>
    </div>

    <!-- 留言列表表格 -->
    <el-table
      v-loading="loading"
      :data="messageList"
      row-key="id"
      stripe
      border
      style="width: 100%"
    >
      <el-table-column prop="id" label="ID" width="65" align="center" />

      <el-table-column label="访客信息" min-width="170">
        <template #default="{ row }">
          <div class="visitor-cell">
            <div class="visitor-name">{{ row.name || '未填姓名' }}</div>
            <div class="visitor-email">{{ row.email || '未填邮箱' }}</div>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="留言与回复" min-width="230">
        <template #default="{ row }">
          <div class="content-cell">
            <div class="msg-text">{{ row.content }}</div>
            <div v-if="row.reply_content" class="reply-box">
              <span class="reply-label">博主回复：</span>{{ row.reply_content }}
            </div>
            <div v-if="row.status === 2 && row.reject_reason" class="reject-box">
              驳回原因：{{ row.reject_reason }}
            </div>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="系统环境 / IP" min-width="175">
        <template #default="{ row }">
          <div class="env-cell">
            <el-tooltip :content="row.user_agent || '无原始 UA'" placement="top" :show-after="200">
              <div class="env-tags">
                <el-tag size="small" type="info" effect="plain">{{ row.os || '未知系统' }}</el-tag>
                <el-tag size="small" type="primary" effect="plain">{{ row.browser || '未知浏览器' }}</el-tag>
              </div>
            </el-tooltip>
            <div class="env-ip">IP：{{ row.ip || '-' }}</div>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="审核状态" width="95" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.status === 0" type="warning" size="small">待审核</el-tag>
          <el-tag v-else-if="row.status === 1" type="success" size="small">已通过</el-tag>
          <el-tag v-else type="danger" size="small">已驳回</el-tag>
        </template>
      </el-table-column>

      <el-table-column prop="created_at" label="提交时间" width="155" />

      <el-table-column label="操作" width="215" align="center">
        <template #default="{ row }">
          <el-button
            v-if="row.status !== 1"
            type="success"
            link
            size="small"
            @click="handleApprove(row)"
          >
            通过
          </el-button>
          <el-button
            v-if="row.status !== 2"
            type="warning"
            link
            size="small"
            @click="openRejectDialog(row)"
          >
            驳回
          </el-button>
          <el-button type="primary" link size="small" @click="openReplyDialog(row)">
            回复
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

    <!-- 驳回弹窗 -->
    <el-dialog
      v-model="rejectDialogVisible"
      title="驳回留言"
      width="440px"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="80px">
        <el-form-item label="驳回原因">
          <el-input
            v-model="rejectReason"
            type="textarea"
            :rows="3"
            placeholder="可选：填写驳回原因"
            maxlength="255"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rejectDialogVisible = false">取消</el-button>
        <el-button type="warning" :loading="submitting" @click="confirmReject">确认驳回</el-button>
      </template>
    </el-dialog>

    <!-- 博主回复弹窗 -->
    <el-dialog
      v-model="replyDialogVisible"
      :title="`回复 ${replyTarget?.name || ''}`"
      width="480px"
      append-to-body
      destroy-on-close
    >
      <div class="reply-preview">{{ replyTarget?.content }}</div>
      <el-input
        v-model="replyContent"
        type="textarea"
        :rows="4"
        placeholder="请输入博主回复内容..."
        maxlength="2000"
      />
      <template #footer>
        <el-button @click="replyDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmReply">发送回复</el-button>
      </template>
    </el-dialog>

    <!-- 模拟访客留言弹窗（便于测试审核与环境记录） -->
    <el-dialog
      v-model="testDialogVisible"
      title="模拟访客提交留言"
      width="480px"
      append-to-body
      destroy-on-close
    >
      <el-form ref="testFormRef" :model="testForm" :rules="testRules" label-width="80px">
        <el-form-item label="访客姓名" prop="name">
          <el-input v-model="testForm.name" placeholder="必填，审核通过条件之一" maxlength="60" />
        </el-form-item>
        <el-form-item label="访客邮箱" prop="email">
          <el-input v-model="testForm.email" placeholder="必填，需有效邮箱格式" maxlength="120" />
        </el-form-item>
        <el-form-item label="留言内容" prop="content">
          <el-input
            v-model="testForm.content"
            type="textarea"
            :rows="4"
            placeholder="请输入测试留言内容（提交后自动记录当前 IP 与系统环境）"
            maxlength="2000"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="testDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmTestSubmit">提交待审核</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { extractPaginateData } from '../../../api/article'
import {
  GUESTBOOK_STATUS,
  getGuestbookList,
  auditGuestbook,
  replyGuestbook,
  deleteGuestbook,
  submitGuestbookTest,
} from '../../../api/guestbook'

const loading = ref(false)
const submitting = ref(false)
const messageList = ref([])

const counts = reactive({
  all: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
})

const filters = reactive({
  status: '',
  keyword: '',
})

const pagination = reactive({
  page: 1,
  per_page: 10,
  total: 0,
})

// 驳回弹窗
const rejectDialogVisible = ref(false)
const rejectTargetId = ref(null)
const rejectReason = ref('')

// 回复弹窗
const replyDialogVisible = ref(false)
const replyTarget = ref(null)
const replyContent = ref('')

// 模拟留言弹窗
const testDialogVisible = ref(false)
const testFormRef = ref(null)
const testForm = reactive({
  name: '',
  email: '',
  content: '',
})
const testRules = {
  name: [{ required: true, message: '请填写访客姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请填写访客邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' },
  ],
  content: [{ required: true, message: '请输入留言内容', trigger: 'blur' }],
}

async function fetchList() {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      per_page: pagination.per_page,
    }
    if (filters.status !== '' && filters.status !== null) params.status = filters.status
    if (filters.keyword) params.keyword = filters.keyword

    const res = await getGuestbookList(params)
    if (res?.code === 200) {
      const pageData = extractPaginateData(res.data)
      messageList.value = pageData.data
      pagination.total = pageData.total
      if (res.data?.counts) {
        Object.assign(counts, res.data.counts)
      }
    } else {
      ElMessage.error(res?.msg || '获取留言列表失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取留言列表失败')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.page = 1
  fetchList()
}

function resetFilters() {
  filters.status = ''
  filters.keyword = ''
  pagination.page = 1
  fetchList()
}

async function handleApprove(row) {
  // 前端前置校验：必须留下有效姓名和邮箱才能通过
  const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!row.name?.trim() || !emailReg.test(row.email || '')) {
    ElMessage.warning('该留言未提供有效姓名或邮箱，不允许审核通过')
    return
  }

  try {
    const res = await auditGuestbook(row.id, { status: GUESTBOOK_STATUS.APPROVED })
    if (res?.code === 200) {
      ElMessage.success('已审核通过')
      fetchList()
    } else {
      ElMessage.error(res?.msg || '审核失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '审核失败')
  }
}

function openRejectDialog(row) {
  rejectTargetId.value = row.id
  rejectReason.value = row.reject_reason || ''
  rejectDialogVisible.value = true
}

async function confirmReject() {
  submitting.value = true
  try {
    const res = await auditGuestbook(rejectTargetId.value, {
      status: GUESTBOOK_STATUS.REJECTED,
      reject_reason: rejectReason.value.trim() || null,
    })
    if (res?.code === 200) {
      ElMessage.success('已驳回该留言')
      rejectDialogVisible.value = false
      fetchList()
    } else {
      ElMessage.error(res?.msg || '操作失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

function openReplyDialog(row) {
  replyTarget.value = row
  replyContent.value = row.reply_content || ''
  replyDialogVisible.value = true
}

async function confirmReply() {
  if (!replyContent.value.trim()) {
    ElMessage.warning('请输入回复内容')
    return
  }
  submitting.value = true
  try {
    const res = await replyGuestbook(replyTarget.value.id, replyContent.value.trim())
    if (res?.code === 200) {
      ElMessage.success('回复已保存')
      replyDialogVisible.value = false
      fetchList()
    } else {
      ElMessage.error(res?.msg || '回复失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '回复失败')
  } finally {
    submitting.value = false
  }
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定删除「${row.name}」的这条留言吗？`, '删除确认', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        const res = await deleteGuestbook(row.id)
        if (res?.code === 200) {
          ElMessage.success('删除成功')
          fetchList()
        } else {
          ElMessage.error(res?.msg || '删除失败')
        }
      } catch (error) {
        ElMessage.error(error?.msg || error?.message || '删除失败')
      }
    })
    .catch(() => {})
}

function openTestDialog() {
  Object.assign(testForm, { name: '', email: '', content: '' })
  testDialogVisible.value = true
}

async function confirmTestSubmit() {
  if (!testFormRef.value) return
  const valid = await testFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const res = await submitGuestbookTest({
      name: testForm.name.trim(),
      email: testForm.email.trim(),
      content: testForm.content.trim(),
    })
    if (res?.code === 200) {
      ElMessage.success('测试留言已提交，当前为待审核状态')
      testDialogVisible.value = false
      fetchList()
    } else {
      ElMessage.error(res?.msg || '提交失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  fetchList()
})
</script>

<style scoped>
.visitor-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.visitor-name {
  font-weight: 600;
  color: var(--mac-text-primary, #1d1d1f);
}

.visitor-email {
  font-size: 12px;
  color: var(--mac-text-secondary, #6e6e73);
  word-break: break-all;
}

.content-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.msg-text {
  line-height: 1.5;
  color: var(--mac-text-primary, #1d1d1f);
  word-break: break-word;
}

.reply-box {
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(0, 122, 255, 0.08);
  font-size: 12.5px;
  color: #1d1d1f;
}

.reply-label {
  font-weight: 600;
  color: #007aff;
}

.reject-box {
  font-size: 12px;
  color: #ff3b30;
}

.env-cell {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.env-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  cursor: help;
}

.env-ip {
  font-size: 12px;
  color: var(--mac-text-secondary, #6e6e73);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.reply-preview {
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.04);
  font-size: 13px;
  color: var(--mac-text-secondary, #6e6e73);
  margin-bottom: 12px;
  line-height: 1.5;
}
</style>
