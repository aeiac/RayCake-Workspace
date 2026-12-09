<template>
  <div class="mac-page">
    <!-- 搜索区域 -->
    <div class="mac-toolbar-card">
      <el-form :inline="true" @submit.prevent>
        <el-form-item label="姓名">
          <el-input v-model="searchForm.name" placeholder="请输入姓名" clearable style="width: 140px" />
        </el-form-item>

        <el-form-item label="IP地址">
          <el-input v-model="searchForm.ip" placeholder="请输入IP" clearable style="width: 140px" />
        </el-form-item>

        <el-form-item label="访问页面">
          <el-input v-model="searchForm.page" placeholder="请输入访问页面" clearable style="width: 150px" />
        </el-form-item>

        <el-form-item label="访问时间">
          <el-date-picker
            v-model="searchForm.visitRange"
            type="daterange"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            unlink-panels
            style="width: 240px"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 批量操作按钮 -->
    <div class="mac-action-bar">
      <el-button
        type="danger"
        :disabled="!multipleSelection.length"
        @click="batchDelete"
      >批量删除</el-button>

      <el-button
        type="warning"
        :disabled="!multipleSelection.length"
        @click="openBatchRemarkDialog"
      >批量添加备注</el-button>
    </div>

    <!-- 访客列表表格 -->
    <el-table
      :data="pagedVisitors"
      stripe
      border
      style="width: 100%"
      @selection-change="handleSelectionChange"
      :row-key="row => row.id"
    >
      <el-table-column type="selection" width="48" />
      <el-table-column prop="id" label="ID" width="70" align="center" />
      <el-table-column prop="name" label="姓名/昵称" width="120" />
      <el-table-column prop="lastVisit" label="访问时间" width="165" />
      <el-table-column prop="ip" label="IP地址" width="135" />
      <el-table-column prop="page" label="访问页面" min-width="120" show-overflow-tooltip />
      <el-table-column prop="device" label="设备/浏览器" min-width="150" show-overflow-tooltip />
      <el-table-column label="备注" width="150" show-overflow-tooltip>
        <template #default="{ row }">
          <el-tooltip effect="dark" content="点击编辑备注" placement="top">
            <span @click="openRemarkDialog(row)" class="remark-link">
              {{ row.remark || '无备注' }}
            </span>
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="90" align="center">
        <template #default="{ row }">
          <el-button size="small" type="danger" link @click="deleteVisitor(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="mac-pagination">
      <el-pagination
        background
        @current-change="pageChange"
        :current-page="currentPage"
        :page-size="pageSize"
        layout="total, prev, pager, next"
        :total="filteredVisitors.length"
      />
    </div>

    <!-- 编辑备注弹窗 -->
    <el-dialog
      title="编辑备注"
      v-model="remarkDialogVisible"
      width="420px"
      append-to-body
      destroy-on-close
    >
      <el-input
        type="textarea"
        v-model="currentRemark"
        placeholder="请输入备注"
        rows="4"
      />
      <template #footer>
        <el-button @click="remarkDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveRemark">保存</el-button>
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
        v-model="batchRemark"
        placeholder="请输入备注"
        rows="4"
      />
      <template #footer>
        <el-button @click="batchRemarkDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveBatchRemark">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

// 模拟数据
const visitors = ref([
  { id: 1, name: '访客A', lastVisit: '2025-06-19 09:20:15', ip: '192.168.1.100', page: '/home', device: 'Chrome on Windows 10', remark: '' },
  { id: 2, name: '匿名用户', lastVisit: '2025-06-19 10:05:30', ip: '192.168.1.101', page: '/product/123', device: 'Firefox on MacOS', remark: '可能是客户' },
  { id: 3, name: '访客C', lastVisit: '2025-06-18 22:15:45', ip: '10.10.10.10', page: '/contact', device: 'Safari on iPhone', remark: '' },
  // 假设更多数据...
])

// 搜索条件表单
const searchForm = reactive({
  name: '',
  ip: '',
  page: '',
  visitRange: []
})

// 当前页码及分页大小
const currentPage = ref(1)
const pageSize = 5

// 选中的多行
const multipleSelection = ref([])

// 备注编辑弹窗相关
const remarkDialogVisible = ref(false)
const currentRemark = ref('')
const currentVisitorId = ref(null)

// 批量备注弹窗相关
const batchRemarkDialogVisible = ref(false)
const batchRemark = ref('')

// 过滤函数
function filterBySearch(visitor) {
  const nameMatch = !searchForm.name || visitor.name.toLowerCase().includes(searchForm.name.toLowerCase())
  const ipMatch = !searchForm.ip || visitor.ip.toLowerCase().includes(searchForm.ip.toLowerCase())
  const pageMatch = !searchForm.page || visitor.page.toLowerCase().includes(searchForm.page.toLowerCase())
  
  let dateMatch = true
  if (searchForm.visitRange.length === 2) {
    const visitTime = new Date(visitor.lastVisit)
    const start = new Date(searchForm.visitRange[0] + ' 00:00:00')
    const end = new Date(searchForm.visitRange[1] + ' 23:59:59')
    dateMatch = visitTime >= start && visitTime <= end
  }

  return nameMatch && ipMatch && pageMatch && dateMatch
}

const filteredVisitors = computed(() => visitors.value.filter(filterBySearch))

const pagedVisitors = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredVisitors.value.slice(start, start + pageSize)
})

// 搜索按钮点击
function handleSearch() {
  currentPage.value = 1
}

// 重置搜索
function resetSearch() {
  searchForm.name = ''
  searchForm.ip = ''
  searchForm.page = ''
  searchForm.visitRange = []
  currentPage.value = 1
}

// 处理多选框
function handleSelectionChange(val) {
  multipleSelection.value = val
}

// 删除单条访客
function deleteVisitor(id) {
  ElMessageBox.confirm('确认删除该访客？', '删除提示', {
    type: 'warning',
  }).then(() => {
    visitors.value = visitors.value.filter(v => v.id !== id)
    ElMessage.success('删除成功')
    // 取消选择中该项
    multipleSelection.value = multipleSelection.value.filter(v => v.id !== id)
  }).catch(() => {})
}

// 批量删除
function batchDelete() {
  ElMessageBox.confirm(`确认删除选中的${multipleSelection.value.length}个访客？`, '批量删除', {
    type: 'warning',
  }).then(() => {
    const ids = multipleSelection.value.map(v => v.id)
    visitors.value = visitors.value.filter(v => !ids.includes(v.id))
    ElMessage.success('批量删除成功')
    multipleSelection.value = []
  }).catch(() => {})
}

// 打开编辑备注弹窗
function openRemarkDialog(visitor) {
  currentVisitorId.value = visitor.id
  currentRemark.value = visitor.remark || ''
  remarkDialogVisible.value = true
}

// 保存备注
function saveRemark() {
  const idx = visitors.value.findIndex(v => v.id === currentVisitorId.value)
  if (idx !== -1) {
    visitors.value[idx].remark = currentRemark.value.trim()
    ElMessage.success('备注已保存')
  }
  remarkDialogVisible.value = false
}

// 打开批量备注弹窗
function openBatchRemarkDialog() {
  batchRemark.value = ''
  batchRemarkDialogVisible.value = true
}

// 保存批量备注
function saveBatchRemark() {
  const remarkText = batchRemark.value.trim()
  if (!remarkText) {
    ElMessage.error('备注内容不能为空')
    return
  }
  multipleSelection.value.forEach(visitor => {
    const idx = visitors.value.findIndex(v => v.id === visitor.id)
    if (idx !== -1) {
      visitors.value[idx].remark = remarkText
    }
  })
  ElMessage.success('批量备注添加成功')
  batchRemarkDialogVisible.value = false
  multipleSelection.value = []
}

// 分页切换
function pageChange(page) {
  currentPage.value = page
}
</script>

<style scoped>
.remark-link {
  cursor: pointer;
  color: var(--mac-blue, #007aff);
}
</style>
