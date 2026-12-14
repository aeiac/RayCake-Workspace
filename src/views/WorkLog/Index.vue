<template>
  <div class="mac-file-frame worklog-frame" @keydown.ctrl.s.prevent="handleSave" @keydown.meta.s.prevent="handleSave">
    <el-container>
      <!-- 左侧文档列表 -->
      <el-aside width="268px" class="tree-aside worklog-aside">
        <div class="aside-top">
          <el-input
            v-model="keyword"
            placeholder="搜索工作日志..."
            clearable
            size="small"
            @input="handleSearchDebounced"
          />

          <div class="aside-filters">
            <el-select
              v-model="filterProjectId"
              placeholder="全部项目"
              clearable
              size="small"
              style="flex: 1"
              @change="fetchList(false)"
            >
              <el-option label="全部项目" value="" />
              <el-option
                v-for="proj in workbenchProjects"
                :key="proj.id"
                :label="proj.name"
                :value="proj.id"
              />
            </el-select>
            <el-select
              v-model="filterCategory"
              placeholder="全部分类"
              clearable
              size="small"
              style="width: 102px"
              @change="fetchList(false)"
            >
              <el-option label="全部分类" value="" />
              <el-option
                v-for="cat in allCategoryOptions"
                :key="cat"
                :label="cat"
                :value="cat"
              />
            </el-select>
          </div>

          <div class="aside-actions-row">
            <el-button type="primary" size="small" style="flex: 1" @click="createNewDraft">
              + 新建文档
            </el-button>
            <el-button size="small" plain @click="openNewProjectDialog">
              + 项目
            </el-button>
          </div>
        </div>

        <div class="doc-list" v-loading="listLoading">
          <div
            v-for="item in docList"
            :key="item.id"
            class="doc-item"
            :class="{ active: currentId === item.id }"
            @click="selectDoc(item.id)"
          >
            <div class="doc-item-title">
              <span v-if="item.is_pinned" class="pin-badge">置顶</span>
              <span class="title-text">{{ item.title || '无标题文档' }}</span>
            </div>
            <div class="doc-item-tags">
              <span v-if="item.project_name" class="doc-proj-badge">{{ item.project_name }}</span>
              <span class="doc-cat-badge">{{ item.category || '通用文档' }}</span>
            </div>
            <div class="doc-item-time">{{ formatTime(item.updated_at || item.created_at) }}</div>
          </div>

          <div v-if="!listLoading && !docList.length" class="doc-empty">
            暂无匹配的 Markdown 文档，点击上方「+ 新建文档」开始记录
          </div>
        </div>
      </el-aside>

      <!-- 右侧 Markdown 编辑与预览区 -->
      <el-main class="worklog-main">
        <div class="md-workspace" v-loading="detailLoading">
          <!-- 顶部文档元信息与操作条 -->
          <div class="md-top-bar">
            <input
              v-model="doc.title"
              type="text"
              class="md-title-input"
              placeholder="输入 Markdown 文档标题..."
              maxlength="200"
              @input="markDirty"
            />
            <div class="md-top-actions">
              <el-tooltip content="置顶文档" placement="bottom">
                <el-button
                  size="small"
                  :type="doc.is_pinned ? 'warning' : 'default'"
                  plain
                  @click="togglePin"
                >
                  {{ doc.is_pinned ? '已置顶' : '置顶' }}
                </el-button>
              </el-tooltip>

              <el-button size="small" plain @click="triggerImport">导入 .md</el-button>
              <input
                ref="fileInputRef"
                type="file"
                accept=".md,.markdown,.txt"
                style="display: none"
                @change="handleImportFile"
              />

              <el-button size="small" plain @click="exportMarkdown">导出 .md</el-button>

              <el-button
                v-if="currentId"
                size="small"
                type="danger"
                plain
                @click="handleDelete"
              >
                删除
              </el-button>

              <el-button
                size="small"
                type="primary"
                :loading="saving"
                @click="handleSave"
              >
                {{ currentId ? '保存' : '创建并保存' }}
              </el-button>
            </div>
          </div>

          <!-- 文档归属栏：关联个人工作台项目 + 文档分类 -->
          <div class="md-meta-bar">
            <div class="meta-field">
              <span class="meta-label">所属项目</span>
              <el-select
                v-model="doc.project_id"
                placeholder="关联个人工作台项目（可选）"
                clearable
                size="small"
                style="width: 210px"
                @change="onDocProjectChange"
              >
                <el-option
                  v-for="proj in workbenchProjects"
                  :key="proj.id"
                  :label="proj.name"
                  :value="proj.id"
                />
              </el-select>
            </div>

            <div class="meta-field">
              <span class="meta-label">文档分类</span>
              <el-select
                v-model="doc.category"
                filterable
                allow-create
                default-first-option
                placeholder="选择或输入分类"
                size="small"
                style="width: 150px"
                @change="markDirty"
              >
                <el-option
                  v-for="cat in allCategoryOptions"
                  :key="cat"
                  :label="cat"
                  :value="cat"
                />
              </el-select>
            </div>

            <el-button link type="primary" size="small" @click="openNewProjectDialog">
              + 同步新建工作台项目
            </el-button>
          </div>

          <!-- Markdown 快捷语法工具栏 + 视图切换 -->
          <div class="md-syntax-bar">
            <div class="syntax-buttons">
              <button
                v-for="tool in syntaxTools"
                :key="tool.label"
                type="button"
                class="syntax-btn"
                :title="tool.title"
                @click="insertSyntax(tool)"
              >
                {{ tool.label }}
              </button>
            </div>

            <el-radio-group v-model="viewMode" size="small">
              <el-radio-button value="edit">编辑</el-radio-button>
              <el-radio-button value="split">分栏</el-radio-button>
              <el-radio-button value="preview">预览</el-radio-button>
            </el-radio-group>
          </div>

          <!-- 编辑 / 分栏 / 预览主体 -->
          <div class="md-body" :class="`mode-${viewMode}`">
            <div v-show="viewMode !== 'preview'" class="md-editor-pane">
              <textarea
                ref="textareaRef"
                v-model="doc.content"
                class="md-textarea"
                placeholder="使用 Markdown 语法开始记录工作日志...&#10;&#10;例如：&#10;# 今日工作记录&#10;- [x] 完成接口联调&#10;- [ ] 整理上线文档"
                @input="markDirty"
                @keydown.tab.prevent="handleTab"
              ></textarea>
            </div>

            <div v-show="viewMode !== 'edit'" class="md-preview-pane selectable">
              <div
                v-if="doc.content && doc.content.trim()"
                class="md-preview-content"
                v-html="renderedHtml"
              ></div>
              <div v-else class="md-preview-empty">实时预览区（在左侧输入 Markdown 内容即可渲染）</div>
            </div>
          </div>

          <!-- 底部状态栏 -->
          <div class="md-status-bar">
            <div class="status-left">
              <span>行数：{{ lineCount }}</span>
              <span class="sep">|</span>
              <span>字数：{{ charCount }}</span>
              <span v-if="dirty" class="dirty-dot">● 未保存（Ctrl + S 保存）</span>
            </div>
            <div class="status-right">
              <span>Markdown</span>
            </div>
          </div>
        </div>
      </el-main>
    </el-container>

    <!-- 快捷新建项目弹窗（直接同步到个人工作台） -->
    <el-dialog
      v-model="newProjectVisible"
      title="新建项目（同步至个人工作台）"
      width="430px"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="82px">
        <el-form-item label="项目名称" required>
          <el-input
            v-model="newProjectForm.name"
            placeholder="例如：个人博客 3.0 升级"
            maxlength="50"
          />
        </el-form-item>
        <el-form-item label="项目说明">
          <el-input
            v-model="newProjectForm.desc"
            type="textarea"
            :rows="2"
            placeholder="简述项目目标，将同步出现在工作台项目工作流与资源库中..."
            maxlength="140"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="newProjectVisible = false">取消</el-button>
        <el-button type="primary" :loading="creatingProject" @click="submitNewProject">
          创建并关联
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { extractPaginateData } from '../../api/article'
import {
  getWorkLogList,
  getWorkLogDetail,
  addWorkLog,
  updateWorkLog,
  deleteWorkLog,
} from '../../api/worklog'
import {
  loadWorkbench,
  saveWorkbenchModule,
  readLocalWorkbench,
  writeLocalWorkbench,
} from '../../api/workbench'
import { renderMarkdown } from '../../utils/markdown'

const DEFAULT_CATEGORIES = ['项目文档', '技术笔记', '架构设计', '问题排查', '会议纪要', '通用文档']

const listLoading = ref(false)
const detailLoading = ref(false)
const saving = ref(false)
const keyword = ref('')
const filterProjectId = ref('')
const filterCategory = ref('')
const docList = ref([])
const currentId = ref(null)
const dirty = ref(false)
const viewMode = ref('split')

const workbenchProjects = ref([])
const newProjectVisible = ref(false)
const creatingProject = ref(false)
const newProjectForm = reactive({ name: '', desc: '' })

const textareaRef = ref(null)
const fileInputRef = ref(null)

const doc = reactive({
  title: '',
  category: '通用文档',
  project_id: '',
  project_name: '',
  content: '',
  is_pinned: 0,
})

const allCategoryOptions = computed(() => {
  const extra = docList.value.map((d) => d.category).filter(Boolean)
  if (doc.category) extra.push(doc.category)
  return Array.from(new Set([...DEFAULT_CATEGORIES, ...extra]))
})

const syntaxTools = [
  { label: 'H1', title: '一级标题', prefix: '# ', suffix: '', placeholder: '一级标题' },
  { label: 'H2', title: '二级标题', prefix: '## ', suffix: '', placeholder: '二级标题' },
  { label: 'H3', title: '三级标题', prefix: '### ', suffix: '', placeholder: '三级标题' },
  { label: 'B', title: '粗体', prefix: '**', suffix: '**', placeholder: '粗体文字' },
  { label: 'I', title: '斜体', prefix: '*', suffix: '*', placeholder: '斜体文字' },
  { label: 'S', title: '删除线', prefix: '~~', suffix: '~~', placeholder: '删除线' },
  { label: '引用', title: '引用块', prefix: '> ', suffix: '', placeholder: '引用内容' },
  { label: '代码', title: '行内代码', prefix: '`', suffix: '`', placeholder: 'code' },
  { label: '代码块', title: '多行代码块', prefix: '```\n', suffix: '\n```', placeholder: '// 在此输入代码' },
  { label: '列表', title: '无序列表', prefix: '- ', suffix: '', placeholder: '列表项' },
  { label: '任务', title: '任务复选框', prefix: '- [ ] ', suffix: '', placeholder: '待办事项' },
  { label: '链接', title: '超链接', prefix: '[', suffix: '](https://)', placeholder: '链接文字' },
  { label: '表格', title: '插入表格', prefix: '| 列1 | 列2 | 列3 |\n| --- | --- | --- |\n| 内容1 | 内容2 | 内容3 |\n', suffix: '', placeholder: '' },
  { label: '分割线', title: '分割线', prefix: '\n---\n', suffix: '', placeholder: '' },
]

const renderedHtml = computed(() => renderMarkdown(doc.content))

const lineCount = computed(() => {
  if (!doc.content) return 0
  return doc.content.split('\n').length
})

const charCount = computed(() => (doc.content || '').replace(/\s+/g, '').length)

let searchTimer = null
function handleSearchDebounced() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    fetchList()
  }, 260)
}

function formatTime(str) {
  if (!str) return ''
  return String(str).slice(0, 16)
}

function markDirty() {
  dirty.value = true
}

async function loadWorkbenchProjects() {
  const local = readLocalWorkbench()
  if (Array.isArray(local.workflows) && local.workflows.length) {
    workbenchProjects.value = local.workflows
  }
  try {
    const res = await loadWorkbench()
    const remoteWorkflows = res?.data?.modules?.workflows
    if (Array.isArray(remoteWorkflows) && remoteWorkflows.length) {
      workbenchProjects.value = remoteWorkflows
    }
  } catch {
    // 保留本地缓存项目列表
  }
}

function onDocProjectChange(projectId) {
  const found = workbenchProjects.value.find((p) => p.id === projectId)
  doc.project_name = found ? found.name : ''
  markDirty()
}

function openNewProjectDialog() {
  newProjectForm.name = ''
  newProjectForm.desc = ''
  newProjectVisible.value = true
}

async function submitNewProject() {
  const name = newProjectForm.name.trim()
  if (!name) {
    ElMessage.warning('请输入项目名称')
    return
  }
  creatingProject.value = true
  try {
    const now = Date.now()
    const newProj = {
      id: `wf_${now}`,
      name,
      desc: newProjectForm.desc.trim() || '由工作日志快捷创建的项目',
      nodes: [
        {
          id: `node_${now}_1`,
          title: '需求梳理与文档编写',
          status: 'in_progress',
          owner: 'Ray',
          dueDate: new Date().toISOString().slice(0, 10),
          dependsOn: [],
          checklist: [{ id: `ck_${now}_1`, text: '完善项目初始文档', done: false }],
          notes: '',
        },
        {
          id: `node_${now}_2`,
          title: '开发实现与验收',
          status: 'upcoming',
          owner: 'Ray',
          dueDate: '',
          dependsOn: [`node_${now}_1`],
          checklist: [{ id: `ck_${now}_2`, text: '完成功能验收', done: false }],
          notes: '',
        },
      ],
    }

    const nextWorkflows = [newProj, ...workbenchProjects.value]
    workbenchProjects.value = nextWorkflows

    // 同步写回个人工作台本地缓存与后端
    const local = readLocalWorkbench()
    writeLocalWorkbench({ ...local, workflows: nextWorkflows })
    try {
      await saveWorkbenchModule('workflows', nextWorkflows)
    } catch {
      // 后端异常时静默保留本地
    }

    doc.project_id = newProj.id
    doc.project_name = newProj.name
    if (!doc.category || doc.category === '通用文档') {
      doc.category = '项目文档'
    }
    markDirty()
    newProjectVisible.value = false
    ElMessage.success(`已创建项目「${name}」并同步到个人工作台`)
  } finally {
    creatingProject.value = false
  }
}

async function fetchList(autoSelectFirst = false) {
  listLoading.value = true
  try {
    const params = { per_page: 50 }
    if (keyword.value.trim()) params.keyword = keyword.value.trim()
    if (filterProjectId.value) params.project_id = filterProjectId.value
    if (filterCategory.value) params.category = filterCategory.value
    const res = await getWorkLogList(params)
    if (res?.code === 200) {
      const pageData = extractPaginateData(res.data)
      docList.value = pageData.data
      if (autoSelectFirst && docList.value.length > 0 && !currentId.value) {
        await selectDoc(docList.value[0].id)
      }
    } else {
      ElMessage.error(res?.msg || '获取工作日志列表失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '获取工作日志列表失败')
  } finally {
    listLoading.value = false
  }
}

async function selectDoc(id) {
  currentId.value = id
  detailLoading.value = true
  try {
    const res = await getWorkLogDetail(id)
    if (res?.code === 200 && res.data?.info) {
      const info = res.data.info
      doc.title = info.title || ''
      doc.category = info.category || '通用文档'
      doc.project_id = info.project_id || ''
      doc.project_name = info.project_name || ''
      doc.content = info.content || ''
      doc.is_pinned = Number(info.is_pinned || 0)
      dirty.value = false
    } else {
      ElMessage.error(res?.msg || '加载文档详情失败')
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '加载文档详情失败')
  } finally {
    detailLoading.value = false
  }
}

function createNewDraft() {
  currentId.value = null
  doc.title = ''
  doc.category = filterCategory.value || (filterProjectId.value ? '项目文档' : '通用文档')
  doc.project_id = filterProjectId.value || ''
  const matchedProj = workbenchProjects.value.find((p) => p.id === doc.project_id)
  doc.project_name = matchedProj ? matchedProj.name : ''
  doc.content = ''
  doc.is_pinned = 0
  dirty.value = false
  nextTick(() => {
    textareaRef.value?.focus()
  })
}

async function handleSave() {
  if (!doc.title.trim()) {
    ElMessage.warning('请先输入文档标题')
    return
  }

  saving.value = true
  try {
    const matchedProj = workbenchProjects.value.find((p) => p.id === doc.project_id)
    const payload = {
      title: doc.title.trim(),
      category: (doc.category || '通用文档').trim(),
      project_id: doc.project_id || '',
      project_name: matchedProj ? matchedProj.name : (doc.project_name || ''),
      content: doc.content,
      is_pinned: doc.is_pinned ? 1 : 0,
    }

    if (currentId.value) {
      const res = await updateWorkLog(currentId.value, payload)
      if (res?.code === 200) {
        dirty.value = false
        ElMessage.success('已保存')
        fetchList(false)
      } else {
        ElMessage.error(res?.msg || '保存失败')
      }
    } else {
      const res = await addWorkLog(payload)
      if (res?.code === 200) {
        dirty.value = false
        const createdId = res.data?.info?.id
        if (createdId) currentId.value = createdId
        ElMessage.success('文档已创建并保存')
        fetchList(false)
      } else {
        ElMessage.error(res?.msg || '创建失败')
      }
    }
  } catch (error) {
    ElMessage.error(error?.msg || error?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function togglePin() {
  doc.is_pinned = doc.is_pinned ? 0 : 1
  if (currentId.value) {
    await handleSave()
  } else {
    dirty.value = true
  }
}

function handleDelete() {
  if (!currentId.value) return
  ElMessageBox.confirm(`确定删除工作日志「${doc.title || '无标题文档'}」吗？`, '删除确认', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        const res = await deleteWorkLog(currentId.value)
        if (res?.code === 200) {
          ElMessage.success('删除成功')
          createNewDraft()
          fetchList(true)
        } else {
          ElMessage.error(res?.msg || '删除失败')
        }
      } catch (error) {
        ElMessage.error(error?.msg || error?.message || '删除失败')
      }
    })
    .catch(() => {})
}

function insertSyntax(tool) {
  if (viewMode.value === 'preview') {
    viewMode.value = 'split'
  }
  const el = textareaRef.value
  if (!el) return

  const start = el.selectionStart
  const end = el.selectionEnd
  const selected = doc.content.slice(start, end)
  const middle = selected || tool.placeholder
  const replacement = `${tool.prefix}${middle}${tool.suffix}`

  doc.content = doc.content.slice(0, start) + replacement + doc.content.slice(end)
  dirty.value = true

  nextTick(() => {
    el.focus()
    const cursorStart = start + tool.prefix.length
    const cursorEnd = cursorStart + middle.length
    el.setSelectionRange(cursorStart, cursorEnd)
  })
}

function handleTab(e) {
  const el = e.target
  const start = el.selectionStart
  const end = el.selectionEnd
  doc.content = doc.content.slice(0, start) + '  ' + doc.content.slice(end)
  dirty.value = true
  nextTick(() => {
    el.setSelectionRange(start + 2, start + 2)
  })
}

function triggerImport() {
  fileInputRef.value?.click()
}

function handleImportFile(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (ev) => {
    const text = String(ev.target?.result || '')
    if (!doc.title.trim()) {
      doc.title = file.name.replace(/\.(md|markdown|txt)$/i, '')
    }
    doc.content = text
    dirty.value = true
    ElMessage.success(`已导入 ${file.name}`)
  }
  reader.readAsText(file, 'utf-8')
  e.target.value = ''
}

function exportMarkdown() {
  const filename = `${(doc.title || 'worklog').trim()}.md`
  const blob = new Blob([doc.content || ''], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

onMounted(() => {
  loadWorkbenchProjects()
  fetchList(true)
})
</script>

<style scoped>
.worklog-frame {
  height: 100%;
}

.worklog-aside {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 12px 10px;
  box-sizing: border-box;
  gap: 10px;
}

.aside-top {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.aside-filters,
.aside-actions-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.doc-item-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 5px;
}

.doc-proj-badge {
  padding: 1px 6px;
  border-radius: 5px;
  background: rgba(0, 122, 255, 0.12);
  color: #0066d6;
  font-size: 10.5px;
  font-weight: 600;
  max-width: 130px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.doc-cat-badge {
  padding: 1px 6px;
  border-radius: 5px;
  background: rgba(0, 0, 0, 0.06);
  color: var(--mac-text-secondary);
  font-size: 10.5px;
  font-weight: 500;
}

.md-meta-bar {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  padding: 8px 16px;
  border-bottom: 1px solid var(--mac-divider);
  background: rgba(248, 248, 250, 0.55);
}

.meta-field {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.meta-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--mac-text-secondary);
  white-space: nowrap;
}

.doc-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.doc-item {
  padding: 10px 12px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.56);
  cursor: pointer;
  transition: background 0.15s ease, box-shadow 0.15s ease;
}

.doc-item:hover {
  background: rgba(255, 255, 255, 0.85);
}

.doc-item.active {
  background: rgba(0, 122, 255, 0.14);
  box-shadow: inset 0 0 0 1px rgba(0, 122, 255, 0.32);
}

.doc-item-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  font-weight: 600;
  color: #1d1d1f;
}

.title-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pin-badge {
  flex-shrink: 0;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(255, 159, 10, 0.18);
  color: #c97300;
  font-size: 11px;
  font-weight: 600;
}

.doc-item-time {
  margin-top: 4px;
  font-size: 11.5px;
  color: #8e8e93;
  font-variant-numeric: tabular-nums;
}

.doc-empty {
  padding: 28px 10px;
  text-align: center;
  font-size: 12.5px;
  color: #8e8e93;
  line-height: 1.6;
}

.worklog-main {
  height: 100%;
  overflow: hidden !important;
  display: flex;
  flex-direction: column;
}

.md-workspace {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.88);
}

.md-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.07);
  background: rgba(248, 248, 250, 0.9);
  flex-wrap: wrap;
}

.md-title-input {
  flex: 1;
  min-width: 180px;
  border: none;
  outline: none;
  background: transparent;
  font-size: 17px;
  font-weight: 600;
  color: #1d1d1f;
  font-family: var(--mac-font);
}

.md-title-input::placeholder {
  color: #b5bac4;
}

.md-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.md-syntax-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 14px;
  background: #f5f6f8;
  border-bottom: 1px solid rgba(0, 0, 0, 0.07);
  flex-wrap: wrap;
}

.syntax-buttons {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.syntax-btn {
  padding: 4px 8px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #3a3a3c;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.syntax-btn:hover {
  background: rgba(0, 122, 255, 0.12);
  color: #007aff;
}

.md-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
}

.md-body.mode-edit,
.md-body.mode-preview {
  grid-template-columns: 1fr;
}

.md-editor-pane {
  height: 100%;
  min-height: 0;
  border-right: 1px solid rgba(0, 0, 0, 0.07);
  background: #fcfcfd;
}

.md-body.mode-edit .md-editor-pane {
  border-right: none;
}

.md-textarea {
  width: 100%;
  height: 100%;
  border: none;
  outline: none;
  resize: none;
  padding: 20px 22px;
  box-sizing: border-box;
  background: transparent;
  color: #1d1d1f;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "PingFang SC", monospace;
  font-size: 14px;
  line-height: 1.75;
}

.md-preview-pane {
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  padding: 20px 26px;
  box-sizing: border-box;
  background: #ffffff;
}

.md-preview-empty {
  color: #b5bac4;
  font-size: 13.5px;
  padding-top: 8px;
}

/* Markdown 渲染排版样式（对齐 GitHub / Typora） */
.md-preview-content {
  color: #1d1d1f;
  font-size: 14.5px;
  line-height: 1.8;
  word-break: break-word;
}

.md-preview-content :deep(.md-h1) {
  font-size: 24px;
  font-weight: 700;
  margin: 0 0 14px;
  padding-bottom: 6px;
  border-bottom: 1px solid #ebeef5;
}

.md-preview-content :deep(.md-h2) {
  font-size: 20px;
  font-weight: 700;
  margin: 18px 0 10px;
  padding-bottom: 4px;
  border-bottom: 1px solid #f2f2f7;
}

.md-preview-content :deep(.md-h3) {
  font-size: 17px;
  font-weight: 600;
  margin: 14px 0 8px;
}

.md-preview-content :deep(.md-p) {
  margin: 0 0 12px;
}

.md-preview-content :deep(.md-quote) {
  margin: 10px 0;
  padding: 8px 14px;
  border-left: 3.5px solid #007aff;
  background: rgba(0, 122, 255, 0.06);
  color: #48484a;
  border-radius: 0 8px 8px 0;
}

.md-preview-content :deep(.md-inline-code) {
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(0, 0, 0, 0.06);
  color: #c7254e;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
}

.md-preview-content :deep(.md-pre) {
  position: relative;
  margin: 12px 0;
  padding: 14px 16px;
  border-radius: 10px;
  background: #1c1c1e;
  color: #f2f2f7;
  overflow-x: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  line-height: 1.6;
}

.md-preview-content :deep(.md-code-lang) {
  position: absolute;
  top: 6px;
  right: 10px;
  font-size: 11px;
  color: #8e8e93;
}

.md-preview-content :deep(.md-ul),
.md-preview-content :deep(.md-ol) {
  margin: 8px 0 12px;
  padding-left: 22px;
}

.md-preview-content :deep(.md-task-item) {
  list-style: none;
  margin-left: -18px;
  display: flex;
  align-items: center;
  gap: 7px;
}

.md-preview-content :deep(.md-table-wrap) {
  overflow-x: auto;
  margin: 12px 0;
}

.md-preview-content :deep(.md-table) {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
}

.md-preview-content :deep(.md-table th),
.md-preview-content :deep(.md-table td) {
  border: 1px solid #e5e7eb;
  padding: 7px 12px;
  text-align: left;
}

.md-preview-content :deep(.md-table th) {
  background: #f5f6f8;
  font-weight: 600;
}

.md-preview-content :deep(.md-link) {
  color: #007aff;
  text-decoration: none;
}

.md-preview-content :deep(.md-link:hover) {
  text-decoration: underline;
}

.md-preview-content :deep(.md-img) {
  max-width: 100%;
  border-radius: 8px;
  margin: 8px 0;
}

.md-preview-content :deep(.md-hr) {
  border: none;
  border-top: 1px solid #e5e7eb;
  margin: 16px 0;
}

.md-status-bar {
  height: 28px;
  padding: 0 16px;
  background: #f3f4f6;
  border-top: 1px solid rgba(0, 0, 0, 0.07);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: #6e6e73;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.status-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sep {
  color: #d1d5db;
}

.dirty-dot {
  color: #ff9f0a;
  font-weight: 500;
}
</style>
