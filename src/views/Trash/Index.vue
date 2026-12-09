<template>
  <div class="mac-page">
    <!-- 顶部筛选与清空回收站 -->
    <div class="mac-toolbar-card">
      <div class="mac-toolbar-group">
        <el-radio-group v-model="filters.type" @change="fetchList">
          <el-radio-button value="">全部 ({{ counts.all }})</el-radio-button>
          <el-radio-button value="article">文章 ({{ counts.article }})</el-radio-button>
          <el-radio-button value="worklog">工作日志 ({{ counts.worklog }})</el-radio-button>
          <el-radio-button value="guestbook">留言板 ({{ counts.guestbook }})</el-radio-button>
          <el-radio-button value="file">文件 ({{ counts.file }})</el-radio-button>
        </el-radio-group>

        <el-input
          v-model="filters.keyword"
          placeholder="搜索已删除内容..."
          clearable
          style="width: 190px"
          @keyup.enter="fetchList"
        />
        <el-button type="primary" @click="fetchList">搜索</el-button>
      </div>

      <div class="mac-toolbar-group">
        <el-button
          type="danger"
          plain
          :disabled="counts.all === 0"
          :loading="clearing"
          @click="handleClearAll"
        >
          {{ filters.type ? '清空当前分类' : '清空废纸篓' }}
        </el-button>
      </div>
    </div>

    <!-- 回收站列表 -->
    <el-table
      v-loading="loading"
      :data="trashList"
      row-key="uid"
      stripe
      border
      style="width: 100%"
    >
      <el-table-column label="模块" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="typeTagMap[row.type] || 'info'" size="small">
            {{ row.type_label }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="title" label="名称 / 标题" min-width="190" show-overflow-tooltip />
      <el-table-column prop="summary" label="摘要" min-width="180" show-overflow-tooltip />
      <el-table-column prop="deleted_at" label="删除时间" width="165" />
      <el-table-column label="操作" width="160" align="center">
        <template #default="{ row }">
          <el-button type="success" link size="small" @click="handleRestore(row)">
            一键还原
          </el-button>
          <el-button type="danger" link size="small" @click="handleDestroy(row)">
            彻底删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getTrashList,
  restoreTrashItem,
  destroyTrashItem,
  clearTrash,
} from '../../api/trash'

const loading = ref(false)
const clearing = ref(false)
const trashList = ref([])

const counts = reactive({
  all: 0,
  article: 0,
  worklog: 0,
  guestbook: 0,
  file: 0,
})

const filters = reactive({
  type: '',
  keyword: '',
})

const typeTagMap = {
  article: 'primary',
  worklog: 'success',
  guestbook: 'warning',
  file: 'info',
}

async function fetchList() {
  loading.value = true
  try {
    const params = {}
    if (filters.type) params.type = filters.type
    if (filters.keyword) params.keyword = filters.keyword

    const res = await getTrashList(params)
    if (res?.code === 200 && res.data) {
      trashList.value = res.data.list || []
      Object.assign(counts, res.data.counts || {})
    } else {
      ElMessage.error(res?.msg || '获取回收站列表失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取回收站列表失败')
  } finally {
    loading.value = false
  }
}

async function handleRestore(row) {
  try {
    const res = await restoreTrashItem(row.type, row.id)
    if (res?.code === 200) {
      ElMessage.success(`已还原「${row.title}」`)
      fetchList()
    } else {
      ElMessage.error(res?.msg || '还原失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '还原失败')
  }
}

function handleDestroy(row) {
  ElMessageBox.confirm(`彻底删除后将无法恢复，确定删除「${row.title}」吗？`, '彻底删除', {
    confirmButtonText: '彻底删除',
    cancelButtonText: '取消',
    type: 'error',
  })
    .then(async () => {
      try {
        const res = await destroyTrashItem(row.type, row.id)
        if (res?.code === 200) {
          ElMessage.success('已彻底删除')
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

function handleClearAll() {
  const tip = filters.type
    ? '确定彻底清空当前分类的回收站数据吗？此操作不可恢复。'
    : '确定彻底清空废纸篓中的所有数据吗？此操作不可恢复。'

  ElMessageBox.confirm(tip, '清空废纸篓', {
    confirmButtonText: '确定清空',
    cancelButtonText: '取消',
    type: 'error',
  })
    .then(async () => {
      clearing.value = true
      try {
        const res = await clearTrash(filters.type)
        if (res?.code === 200) {
          ElMessage.success('已清空')
          fetchList()
        } else {
          ElMessage.error(res?.msg || '清空失败')
        }
      } catch (error) {
        ElMessage.error(error?.msg || error?.message || '清空失败')
      } finally {
        clearing.value = false
      }
    })
    .catch(() => {})
}

onMounted(() => {
  fetchList()
})
</script>
