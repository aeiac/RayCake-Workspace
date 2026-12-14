<template>
  <div class="wf-panel">
    <!-- 顶部栏 -->
    <div class="wf-header">
      <div class="wf-header-left">
        <div class="wf-title-row">
          <h2 class="wf-title">项目工作流</h2>
          <el-select
            v-if="workflows.length"
            v-model="activeProjectId"
            size="default"
            class="wf-project-select"
            placeholder="选择项目流水线"
          >
            <el-option
              v-for="proj in workflows"
              :key="proj.id"
              :label="proj.name"
              :value="proj.id"
            />
          </el-select>
          <span v-if="activeProject" class="wf-progress-pill">
            进度 {{ completionStats.done }}/{{ completionStats.total }} ({{ completionStats.percent }}%)
          </span>
        </div>
        <p class="wf-sub">
          {{ activeProject?.desc || '把复杂任务拆成可连线的阶段节点，清晰掌控上下游依赖与检查清单。' }}
        </p>
      </div>

      <div class="wf-header-actions">
        <el-button @click="openNewProjectDialog">+ 新建项目</el-button>
        <el-button v-if="activeProject" @click="runFlowCheck">流程校验</el-button>
        <button
          v-if="activeProject"
          type="button"
          class="wf-primary-btn"
          @click="addNode"
        >
          + 添加节点
        </button>
      </div>
    </div>

    <!-- 主工作区：左画布 + 右侧节点详情 -->
    <div v-if="activeProject" class="wf-workspace">
      <!-- 节点连线画布 -->
      <div class="wf-canvas-card">
        <div class="wf-canvas-toolbar">
          <div class="wf-legend">
            <span class="legend-item"><i class="dot done"></i>已完成</span>
            <span class="legend-item"><i class="dot in_progress"></i>进行中</span>
            <span class="legend-item"><i class="dot upcoming"></i>待开始</span>
            <span class="wf-shortcut-hint">快捷键：Insert 新增节点 · Delete 删除节点</span>
          </div>
          <div class="wf-zoom-controls">
            <button type="button" class="zoom-btn" @click="adjustZoom(-0.1)">−</button>
            <span class="zoom-label">{{ Math.round(zoom * 100) }}%</span>
            <button type="button" class="zoom-btn" @click="adjustZoom(0.1)">+</button>
            <button type="button" class="zoom-btn" @click="zoom = 1">重置</button>
          </div>
        </div>

        <div class="wf-canvas-scroll">
          <div
            v-if="layout.nodes.length"
            class="wf-stage"
            :style="{
              width: layout.width + 'px',
              height: layout.height + 'px',
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
            }"
          >
            <!-- SVG 贝塞尔连线层 -->
            <svg
              class="wf-edges-svg"
              :width="layout.width"
              :height="layout.height"
              :viewBox="`0 0 ${layout.width} ${layout.height}`"
            >
              <g v-for="edge in layout.edges" :key="edge.id">
                <path
                  :d="edge.path"
                  class="wf-edge-path"
                  :class="{
                    highlighted: edge.highlighted,
                    done: edge.isDone,
                  }"
                />
                <circle
                  :cx="edge.x1"
                  :cy="edge.y1"
                  r="3.5"
                  class="wf-edge-dot"
                  :class="{ highlighted: edge.highlighted, done: edge.isDone }"
                />
                <circle
                  :cx="edge.x2"
                  :cy="edge.y2"
                  r="4"
                  class="wf-edge-dot"
                  :class="{ highlighted: edge.highlighted, done: edge.isDone }"
                />
              </g>
            </svg>

            <!-- 节点卡片层 -->
            <div
              v-for="item in layout.nodes"
              :key="item.node.id"
              class="wf-node-card"
              :class="[
                `status-${item.node.status}`,
                { selected: selectedNodeId === item.node.id },
              ]"
              :style="{
                left: item.x + 'px',
                top: item.y + 'px',
                width: NODE_WIDTH + 'px',
                height: item.h + 'px',
              }"
              @click="selectedNodeId = item.node.id"
            >
              <div class="node-head">
                <span class="node-stage-tag">阶段 {{ item.col + 1 }}</span>
                <span class="node-status-pill" :class="`st-${item.node.status}`">
                  {{ statusLabel(item.node.status) }}
                </span>
              </div>

              <div class="node-title" :title="item.node.title">
                {{ item.node.title || '未命名节点' }}
              </div>

              <div class="node-meta-row">
                <span class="node-owner">{{ item.node.owner || '未指派' }}</span>
                <span class="node-due">{{ item.node.dueDate || '未设日期' }}</span>
              </div>

              <div class="node-checklist-preview">
                <div
                  v-for="ck in item.node.checklist || []"
                  :key="ck.id"
                  class="node-ck-item"
                  :class="{ checked: ck.done }"
                  @click.stop="toggleNodeChecklist(item.node.id, ck.id)"
                >
                  <span class="ck-box">{{ ck.done ? '✓' : '' }}</span>
                  <span class="ck-text" :title="ck.text">{{ ck.text }}</span>
                </div>
                <div v-if="!(item.node.checklist || []).length" class="node-ck-empty">
                  点击右侧添加检查项
                </div>
              </div>

              <div class="node-progress-wrap">
                <div class="node-progress-bar">
                  <div
                    class="node-progress-fill"
                    :class="{ full: calcNodePercent(item.node) === 100 }"
                    :style="{ width: calcNodePercent(item.node) + '%' }"
                  ></div>
                </div>
                <span class="node-progress-pct">{{ calcNodePercent(item.node) }}%</span>
              </div>

              <div class="node-foot">
                <span class="node-foot-stat">
                  清单 {{ countChecklistDone(item.node) }}/{{ (item.node.checklist || []).length }}
                </span>
                <span v-if="(item.node.dependsOn || []).length" class="node-foot-dep">
                  前置 {{ item.node.dependsOn.length }}
                </span>
              </div>
            </div>
          </div>

          <el-empty v-else description="当前项目还没有阶段节点，点击右上角「+ 添加节点」开始拆解" />
        </div>
      </div>

      <!-- 右侧节点详情侧栏 -->
      <aside class="wf-inspector">
        <template v-if="selectedNode">
          <div class="inspector-head">
            <div class="inspector-title">节点详情</div>
            <el-button link type="danger" size="small" @click="deleteSelectedNode">
              删除节点
            </el-button>
          </div>

          <div class="inspector-body">
            <div class="ins-field">
              <label class="ins-label">节点名称</label>
              <el-input
                :model-value="selectedNode.title"
                placeholder="输入阶段名称"
                maxlength="60"
                @update:model-value="(v) => patchSelectedNode({ title: v })"
              />
            </div>

            <div class="ins-field">
              <label class="ins-label">当前状态</label>
              <div class="status-switch-group">
                <button
                  v-for="opt in STATUS_OPTIONS"
                  :key="opt.value"
                  type="button"
                  class="st-btn"
                  :class="{ active: selectedNode.status === opt.value }"
                  @click="setSelectedNodeStatus(opt.value)"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>

            <div class="ins-row-2">
              <div class="ins-field">
                <label class="ins-label">负责人</label>
                <el-input
                  :model-value="selectedNode.owner"
                  placeholder="如：Ray"
                  maxlength="24"
                  @update:model-value="(v) => patchSelectedNode({ owner: v })"
                />
              </div>
              <div class="ins-field">
                <label class="ins-label">截止日期</label>
                <el-input
                  :model-value="selectedNode.dueDate"
                  placeholder="YYYY-MM-DD"
                  maxlength="20"
                  @update:model-value="(v) => patchSelectedNode({ dueDate: v })"
                />
              </div>
            </div>

            <div class="ins-field">
              <label class="ins-label">上游前置节点（连线依赖）</label>
              <el-select
                :model-value="selectedNode.dependsOn || []"
                multiple
                collapse-tags
                collapse-tags-tooltip
                placeholder="选择前置依赖节点（留空为起点）"
                style="width: 100%"
                @update:model-value="updateSelectedDepends"
              >
                <el-option
                  v-for="opt in availableDependOptions"
                  :key="opt.id"
                  :label="opt.title || '未命名节点'"
                  :value="opt.id"
                />
              </el-select>
            </div>

            <div class="ins-field">
              <div class="ins-label-row">
                <label class="ins-label">
                  检查清单 ({{ countChecklistDone(selectedNode) }}/{{ (selectedNode.checklist || []).length }} · {{ calcNodePercent(selectedNode) }}%)
                </label>
              </div>
              <div class="ins-checklist">
                <div
                  v-for="ck in selectedNode.checklist || []"
                  :key="ck.id"
                  class="ins-ck-row"
                >
                  <el-checkbox
                    :model-value="ck.done"
                    @update:model-value="() => toggleNodeChecklist(selectedNode.id, ck.id)"
                  >
                    <span :class="{ 'ck-done-line': ck.done }">{{ ck.text }}</span>
                  </el-checkbox>
                  <button
                    type="button"
                    class="ins-ck-del"
                    title="删除"
                    @click="removeChecklistItem(ck.id)"
                  >
                    ×
                  </button>
                </div>
                <div class="ins-ck-add">
                  <el-input
                    v-model="newChecklistText"
                    size="small"
                    placeholder="新增检查项，回车添加..."
                    @keyup.enter="addChecklistItem"
                  />
                  <el-button size="small" @click="addChecklistItem">添加</el-button>
                </div>
              </div>
            </div>

            <div class="ins-field">
              <label class="ins-label">阶段备注</label>
              <el-input
                :model-value="selectedNode.notes"
                type="textarea"
                :rows="3"
                placeholder="记录本阶段的关键约束、输出物或验收标准..."
                @update:model-value="(v) => patchSelectedNode({ notes: v })"
              />
            </div>
          </div>
        </template>

        <div v-else class="inspector-empty">
          点击画布中的任意节点卡片，查看或编辑依赖关系与检查清单。
        </div>
      </aside>
    </div>

    <div v-else class="wf-empty-card">
      <el-empty description="还没有项目工作流，点击「+ 新建项目」创建第一条流水线" />
    </div>

    <!-- 新建项目弹窗 -->
    <el-dialog
      v-model="newProjectVisible"
      title="新建项目工作流"
      width="440px"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="80px">
        <el-form-item label="项目名称">
          <el-input v-model="projectForm.name" placeholder="例如：个人博客 V3 改版计划" maxlength="50" />
        </el-form-item>
        <el-form-item label="项目说明">
          <el-input
            v-model="projectForm.desc"
            type="textarea"
            :rows="2"
            placeholder="简述流水线目标..."
            maxlength="140"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="newProjectVisible = false">取消</el-button>
        <el-button type="primary" @click="createProject">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps({
  workflows: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['update-workflows'])

const NODE_WIDTH = 224
const NODE_HEIGHT = 172
const COL_GAP = 72
const ROW_GAP = 28
const PAD_X = 36
const PAD_Y = 36

const STATUS_OPTIONS = [
  { value: 'upcoming', label: '待开始' },
  { value: 'in_progress', label: '进行中' },
  { value: 'done', label: '已完成' },
]

const activeProjectId = ref('')
const selectedNodeId = ref('')
const zoom = ref(1)
const newChecklistText = ref('')
const newProjectVisible = ref(false)
const projectForm = reactive({
  name: '',
  desc: '',
})

const activeProject = computed(() => {
  if (!props.workflows.length) return null
  return props.workflows.find((p) => p.id === activeProjectId.value) || props.workflows[0]
})

watch(
  () => props.workflows,
  (list) => {
    if (!list.length) {
      activeProjectId.value = ''
      selectedNodeId.value = ''
      return
    }
    if (!list.some((p) => p.id === activeProjectId.value)) {
      activeProjectId.value = list[0].id
    }
    const proj = list.find((p) => p.id === activeProjectId.value) || list[0]
    if (proj && proj.nodes?.length && !proj.nodes.some((n) => n.id === selectedNodeId.value)) {
      selectedNodeId.value = proj.nodes[0].id
    }
  },
  { immediate: true, deep: true }
)

watch(activeProjectId, () => {
  const proj = activeProject.value
  selectedNodeId.value = proj?.nodes?.[0]?.id || ''
})

const selectedNode = computed(() => {
  if (!activeProject.value) return null
  return (activeProject.value.nodes || []).find((n) => n.id === selectedNodeId.value) || null
})

const availableDependOptions = computed(() => {
  if (!activeProject.value || !selectedNode.value) return []
  return (activeProject.value.nodes || []).filter((n) => n.id !== selectedNode.value.id)
})

const completionStats = computed(() => {
  const nodes = activeProject.value?.nodes || []
  const total = nodes.length
  const done = nodes.filter((n) => n.status === 'done').length
  return {
    total,
    done,
    percent: total ? Math.round((done / total) * 100) : 0,
  }
})

// 计算每个节点的拓扑列号（按最长上游路径深度），自动防环
const layout = computed(() => {
  const nodes = activeProject.value?.nodes || []
  if (!nodes.length) {
    return { width: 640, height: 360, nodes: [], edges: [] }
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]))
  const depthMemo = new Map()

  const calcDepth = (id, visiting = new Set()) => {
    if (depthMemo.has(id)) return depthMemo.get(id)
    if (visiting.has(id)) return 0
    const node = nodeMap.get(id)
    if (!node) return 0
    const deps = (node.dependsOn || []).filter((d) => nodeMap.has(d) && d !== id)
    if (!deps.length) {
      depthMemo.set(id, 0)
      return 0
    }
    visiting.add(id)
    let maxD = 0
    for (const d of deps) {
      maxD = Math.max(maxD, calcDepth(d, visiting) + 1)
    }
    visiting.delete(id)
    depthMemo.set(id, maxD)
    return maxD
  }

  const cols = new Map()
  for (const n of nodes) {
    const col = calcDepth(n.id)
    if (!cols.has(col)) cols.set(col, [])
    cols.get(col).push(n)
  }

  const calcNodeHeight = (node) => {
    const count = Math.max(1, (node?.checklist || []).length)
    return Math.max(NODE_HEIGHT, 134 + count * 22)
  }

  const maxCol = Math.max(...cols.keys(), 0)
  const colHeights = new Map()
  let maxColHeight = 0
  for (let col = 0; col <= maxCol; col++) {
    const colNodes = cols.get(col) || []
    const hSum =
      colNodes.reduce((acc, n) => acc + calcNodeHeight(n), 0) +
      Math.max(0, colNodes.length - 1) * ROW_GAP
    colHeights.set(col, hSum)
    maxColHeight = Math.max(maxColHeight, hSum)
  }

  const totalHeight = Math.max(420, PAD_Y * 2 + maxColHeight)
  const totalWidth = Math.max(
    720,
    PAD_X * 2 + (maxCol + 1) * NODE_WIDTH + maxCol * COL_GAP
  )

  const positioned = []
  const posMap = new Map()

  for (let col = 0; col <= maxCol; col++) {
    const colNodes = cols.get(col) || []
    const colHeight = colHeights.get(col) || 0
    let curY = Math.max(PAD_Y, Math.round((totalHeight - colHeight) / 2))

    colNodes.forEach((node, rowIdx) => {
      const h = calcNodeHeight(node)
      const x = PAD_X + col * (NODE_WIDTH + COL_GAP)
      const y = curY
      curY += h + ROW_GAP
      const entry = { node, col, row: rowIdx, x, y, h }
      positioned.push(entry)
      posMap.set(node.id, entry)
    })
  }

  const edges = []
  for (const item of positioned) {
    const deps = item.node.dependsOn || []
    for (const depId of deps) {
      const src = posMap.get(depId)
      if (!src) continue
      const x1 = src.x + NODE_WIDTH
      const y1 = src.y + src.h / 2
      const x2 = item.x
      const y2 = item.y + item.h / 2
      const dx = Math.max(36, Math.abs(x2 - x1) * 0.5)
      const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
      edges.push({
        id: `${depId}->${item.node.id}`,
        path,
        x1,
        y1,
        x2,
        y2,
        highlighted:
          selectedNodeId.value === depId || selectedNodeId.value === item.node.id,
        isDone: src.node.status === 'done',
      })
    }
  }

  return {
    width: totalWidth,
    height: totalHeight,
    nodes: positioned,
    edges,
  }
})

function statusLabel(st) {
  if (st === 'done') return '已完成'
  if (st === 'in_progress') return '进行中'
  return '待开始'
}

function countChecklistDone(node) {
  return (node?.checklist || []).filter((c) => c.done).length
}

function calcNodePercent(node) {
  const list = node?.checklist || []
  if (!list.length) {
    return node?.status === 'done' ? 100 : 0
  }
  return Math.round((countChecklistDone(node) / list.length) * 100)
}

function adjustZoom(delta) {
  const next = Number((zoom.value + delta).toFixed(2))
  zoom.value = Math.min(1.3, Math.max(0.7, next))
}

function emitUpdateProject(updater) {
  if (!activeProject.value) return
  const next = props.workflows.map((p) => {
    if (p.id !== activeProject.value.id) return p
    return updater(JSON.parse(JSON.stringify(p)))
  })
  emit('update-workflows', next)
}

function patchSelectedNode(patch) {
  if (!selectedNode.value) return
  const targetId = selectedNode.value.id
  emitUpdateProject((proj) => {
    proj.nodes = (proj.nodes || []).map((n) => (n.id === targetId ? { ...n, ...patch } : n))
    return proj
  })
}

function hasCycle(nodes, candidateNodeId, nextDepends) {
  const adj = new Map()
  for (const n of nodes) {
    adj.set(n.id, n.id === candidateNodeId ? nextDepends : (n.dependsOn || []))
  }
  const visited = new Set()
  const stack = [...nextDepends]
  while (stack.length) {
    const cur = stack.pop()
    if (cur === candidateNodeId) return true
    if (visited.has(cur)) continue
    visited.add(cur)
    for (const parent of adj.get(cur) || []) {
      stack.push(parent)
    }
  }
  return false
}

function updateSelectedDepends(depIds) {
  if (!activeProject.value || !selectedNode.value) return
  if (hasCycle(activeProject.value.nodes || [], selectedNode.value.id, depIds)) {
    ElMessage.warning('检测到循环依赖，已阻止该连线')
    return
  }
  patchSelectedNode({ dependsOn: depIds })
}

function addNode() {
  if (!activeProject.value) return
  const nodes = activeProject.value.nodes || []
  const newId = `node_${Date.now()}`
  const defaultDep = selectedNode.value
    ? [selectedNode.value.id]
    : nodes.length
      ? [nodes[nodes.length - 1].id]
      : []

  const newNode = {
    id: newId,
    title: `新阶段 ${nodes.length + 1}`,
    status: 'upcoming',
    owner: 'Ray',
    dueDate: new Date().toISOString().slice(0, 10),
    dependsOn: defaultDep,
    checklist: [{ id: `ck_${Date.now()}`, text: '待补充验收要点', done: false }],
    notes: '',
  }

  emitUpdateProject((proj) => {
    proj.nodes = [...(proj.nodes || []), newNode]
    return proj
  })
  selectedNodeId.value = newId
  ElMessage.success('已添加阶段节点')
}

async function deleteSelectedNode() {
  if (!selectedNode.value) return
  try {
    await ElMessageBox.confirm(
      `确定删除节点「${selectedNode.value.title || '未命名节点'}」吗？相关下游连线将自动断开。`,
      '删除节点',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
    const delId = selectedNode.value.id
    emitUpdateProject((proj) => {
      proj.nodes = (proj.nodes || [])
        .filter((n) => n.id !== delId)
        .map((n) => ({
          ...n,
          dependsOn: (n.dependsOn || []).filter((d) => d !== delId),
        }))
      return proj
    })
    ElMessage.success('节点已删除')
  } catch {
    // 取消
  }
}

function deriveStatusByChecklist(checklist, fallbackStatus = 'upcoming') {
  const list = checklist || []
  if (!list.length) return fallbackStatus
  const doneCount = list.filter((c) => c.done).length
  const pct = Math.round((doneCount / list.length) * 100)
  if (pct === 100) return 'done'
  if (pct === 0) return 'upcoming'
  return 'in_progress'
}

function setSelectedNodeStatus(status) {
  if (!selectedNode.value) return
  const list = selectedNode.value.checklist || []
  if (status === 'done' && list.length) {
    patchSelectedNode({
      status: 'done',
      checklist: list.map((c) => ({ ...c, done: true })),
    })
  } else if (status === 'upcoming' && list.length) {
    patchSelectedNode({
      status: 'upcoming',
      checklist: list.map((c) => ({ ...c, done: false })),
    })
  } else {
    patchSelectedNode({ status })
  }
}

function toggleNodeChecklist(nodeId, ckId) {
  emitUpdateProject((proj) => {
    proj.nodes = (proj.nodes || []).map((n) => {
      if (n.id !== nodeId) return n
      const nextList = (n.checklist || []).map((c) =>
        c.id === ckId ? { ...c, done: !c.done } : c
      )
      return {
        ...n,
        checklist: nextList,
        status: deriveStatusByChecklist(nextList, n.status),
      }
    })
    return proj
  })
}

function addChecklistItem() {
  const text = newChecklistText.value.trim()
  if (!text || !selectedNode.value) return
  const nextList = [
    ...(selectedNode.value.checklist || []),
    { id: `ck_${Date.now()}`, text, done: false },
  ]
  patchSelectedNode({
    checklist: nextList,
    status: deriveStatusByChecklist(nextList, selectedNode.value.status),
  })
  newChecklistText.value = ''
}

function removeChecklistItem(ckId) {
  if (!selectedNode.value) return
  const nextList = (selectedNode.value.checklist || []).filter((c) => c.id !== ckId)
  patchSelectedNode({
    checklist: nextList,
    status: deriveStatusByChecklist(nextList, selectedNode.value.status),
  })
}

function openNewProjectDialog() {
  projectForm.name = ''
  projectForm.desc = ''
  newProjectVisible.value = true
}

function createProject() {
  const name = projectForm.name.trim()
  if (!name) {
    ElMessage.warning('请输入项目名称')
    return
  }
  const pid = `wf_${Date.now()}`
  const n1 = `node_${Date.now()}_1`
  const n2 = `node_${Date.now()}_2`
  const newProj = {
    id: pid,
    name,
    desc: projectForm.desc.trim() || '自定义项目流水线',
    nodes: [
      {
        id: n1,
        title: '需求拆解与方案确认',
        status: 'in_progress',
        owner: 'Ray',
        dueDate: new Date().toISOString().slice(0, 10),
        dependsOn: [],
        checklist: [
          { id: `ck_${Date.now()}_a`, text: '明确核心目标与边界', done: true },
          { id: `ck_${Date.now()}_b`, text: '拆分子任务节点', done: false },
        ],
        notes: '',
      },
      {
        id: n2,
        title: '开发与验收交付',
        status: 'upcoming',
        owner: 'Ray',
        dueDate: '',
        dependsOn: [n1],
        checklist: [{ id: `ck_${Date.now()}_c`, text: '完成功能自测', done: false }],
        notes: '',
      },
    ],
  }

  emit('update-workflows', [newProj, ...props.workflows])
  activeProjectId.value = pid
  selectedNodeId.value = n1
  newProjectVisible.value = false
  ElMessage.success('已创建项目工作流')
}

function runFlowCheck() {
  const nodes = activeProject.value?.nodes || []
  if (!nodes.length) {
    ElMessage.info('当前项目暂无节点')
    return
  }
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))
  const warnings = []

  for (const n of nodes) {
    const unfinishedDeps = (n.dependsOn || [])
      .map((d) => nodeMap.get(d))
      .filter((d) => d && d.status !== 'done')
    if (n.status === 'in_progress' && unfinishedDeps.length) {
      warnings.push(`「${n.title}」处于进行中，但前置「${unfinishedDeps[0].title}」尚未完成`)
    }
    const ck = n.checklist || []
    if (n.status === 'done' && ck.some((c) => !c.done)) {
      warnings.push(`「${n.title}」已标记完成，但仍有未勾选的检查项`)
    }
  }

  if (!warnings.length) {
    ElMessage.success(
      `流程校验通过：共 ${nodes.length} 个节点，已完成 ${completionStats.value.done} 个（${completionStats.value.percent}%），无依赖冲突。`
    )
  } else {
    ElMessage.warning(`发现 ${warnings.length} 项提醒：${warnings[0]}`)
  }
}

// 思维导图快捷键：Insert 新增节点，Delete 删除当前选中节点
function isTypingElement(el) {
  if (!el) return false
  const tag = String(el.tagName || '').toUpperCase()
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

function handleWorkflowKeydown(e) {
  if (!activeProject.value || newProjectVisible.value) return
  if (isTypingElement(e.target)) return
  if (document.querySelector('.el-message-box')) return

  if (e.key === 'Insert') {
    e.preventDefault()
    addNode()
  } else if (e.key === 'Delete') {
    if (!selectedNode.value) return
    e.preventDefault()
    deleteSelectedNode()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleWorkflowKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleWorkflowKeydown)
})
</script>

<style scoped>
.wf-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  min-height: 540px;
}

.wf-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.wf-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.wf-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #111113;
}

.wf-project-select {
  width: 220px;
}

.wf-progress-pill {
  padding: 3px 10px;
  border-radius: 99px;
  background: #eef0f4;
  color: #3a3a3c;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.wf-sub {
  margin: 5px 0 0;
  font-size: 12.5px;
  color: #6e6e73;
}

.wf-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.wf-primary-btn {
  padding: 8px 14px;
  border: none;
  border-radius: 9px;
  background: #111113;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease;
}

.wf-primary-btn:hover {
  background: #2c2c2e;
}

.wf-workspace {
  display: flex;
  gap: 14px;
  flex: 1;
  min-height: 460px;
}

/* 左侧画布卡片 */
.wf-canvas-card {
  flex: 1;
  min-width: 0;
  background: #ffffff;
  border: 1px solid #eceef2;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.wf-canvas-toolbar {
  padding: 10px 14px;
  border-bottom: 1px solid #eceef2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: #fafbfc;
}

.wf-legend {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 12px;
  color: #6e6e73;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.wf-shortcut-hint {
  margin-left: 6px;
  padding-left: 12px;
  border-left: 1px solid #e5e7eb;
  font-size: 11.5px;
  color: #9ca3af;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.dot.done {
  background: #28cd41;
}

.dot.in_progress {
  background: #007aff;
}

.dot.upcoming {
  background: #aeaeb2;
}

.wf-zoom-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.zoom-btn {
  border: 1px solid #e5e7eb;
  background: #ffffff;
  color: #3a3a3c;
  border-radius: 7px;
  padding: 2px 8px;
  font-size: 12px;
  cursor: pointer;
}

.zoom-btn:hover {
  background: #f3f4f6;
}

.zoom-label {
  font-size: 12px;
  color: #6e6e73;
  min-width: 38px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.wf-canvas-scroll {
  flex: 1;
  overflow: auto;
  background-color: #f8f9fb;
  background-image: radial-gradient(#d8dce3 1px, transparent 1px);
  background-size: 18px 18px;
  position: relative;
}

.wf-stage {
  position: relative;
}

.wf-edges-svg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.wf-edge-path {
  fill: none;
  stroke: #c7cdd8;
  stroke-width: 2;
  transition: stroke 0.16s ease, stroke-width 0.16s ease;
}

.wf-edge-path.done {
  stroke: #8fd9a8;
}

.wf-edge-path.highlighted {
  stroke: #007aff;
  stroke-width: 2.5;
}

.wf-edge-dot {
  fill: #c7cdd8;
}

.wf-edge-dot.done {
  fill: #28cd41;
}

.wf-edge-dot.highlighted {
  fill: #007aff;
}

/* 节点卡片 */
.wf-node-card {
  position: absolute;
  box-sizing: border-box;
  background: #ffffff;
  gap: 6px;
  border: 1.5px solid #e5e7eb;
  border-radius: 13px;
  padding: 12px 13px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  cursor: pointer;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
  transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
}

.wf-node-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
}

.wf-node-card.selected {
  border-color: #007aff;
  box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.14), 0 8px 20px rgba(0, 0, 0, 0.08);
}

.wf-node-card.status-done {
  border-top: 3px solid #28cd41;
}

.wf-node-card.status-in_progress {
  border-top: 3px solid #007aff;
}

.wf-node-card.status-upcoming {
  border-top: 3px solid #c7c7cc;
}

.node-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.node-stage-tag {
  font-size: 11px;
  color: #86868b;
  font-weight: 600;
}

.node-status-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 99px;
}

.node-status-pill.st-done {
  background: rgba(40, 205, 65, 0.12);
  color: #1a9e30;
}

.node-status-pill.st-in_progress {
  background: rgba(0, 122, 255, 0.12);
  color: #0066d6;
}

.node-status-pill.st-upcoming {
  background: #f2f2f7;
  color: #6e6e73;
}

.node-title {
  font-size: 14px;
  font-weight: 700;
  color: #111113;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.node-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  color: #6e6e73;
}

.node-checklist-preview {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-height: 36px;
}

.node-ck-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: #3a3a3c;
}

.node-ck-item.checked .ck-text {
  text-decoration: line-through;
  color: #8e8e93;
}

.ck-box {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  border: 1px solid #c7c7cc;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  flex-shrink: 0;
  color: #ffffff;
}

.node-ck-item.checked .ck-box {
  background: #007aff;
  border-color: #007aff;
}

.ck-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.node-ck-empty {
  font-size: 11px;
  color: #aeaeb2;
}

.node-progress-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
}

.node-progress-bar {
  flex: 1;
  height: 5px;
  border-radius: 99px;
  background: #eef0f4;
  overflow: hidden;
}

.node-progress-fill {
  height: 100%;
  border-radius: 99px;
  background: #007aff;
  transition: width 0.2s ease, background 0.2s ease;
}

.node-progress-fill.full {
  background: #28cd41;
}

.node-progress-pct {
  font-size: 11px;
  font-weight: 700;
  color: #3a3a3c;
  min-width: 30px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.node-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 6px;
  border-top: 1px solid #f2f3f5;
  font-size: 11px;
  color: #86868b;
}

/* 右侧节点详情侧栏 */
.wf-inspector {
  width: 300px;
  flex-shrink: 0;
  background: #ffffff;
  border: 1px solid #eceef2;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.inspector-head {
  padding: 12px 14px;
  border-bottom: 1px solid #eceef2;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.inspector-title {
  font-size: 14px;
  font-weight: 700;
  color: #111113;
}

.inspector-body {
  padding: 14px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ins-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.ins-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.ins-label {
  font-size: 12px;
  font-weight: 600;
  color: #6e6e73;
}

.status-switch-group {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.st-btn {
  border: 1px solid #e5e7eb;
  background: #f9fafb;
  color: #3a3a3c;
  border-radius: 8px;
  padding: 6px 0;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s ease;
}

.st-btn.active {
  background: #111113;
  border-color: #111113;
  color: #ffffff;
}

.ins-checklist {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ins-ck-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 8px;
  background: #f8f9fb;
}

.ck-done-line {
  text-decoration: line-through;
  color: #8e8e93;
}

.ins-ck-del {
  border: none;
  background: transparent;
  color: #9ca3af;
  font-size: 15px;
  cursor: pointer;
  line-height: 1;
  padding: 0 4px;
}

.ins-ck-del:hover {
  color: #ff3b30;
}

.ins-ck-add {
  display: flex;
  gap: 6px;
  margin-top: 2px;
}

.inspector-empty {
  padding: 28px 18px;
  font-size: 12.5px;
  color: #86868b;
  text-align: center;
  line-height: 1.6;
}

.wf-empty-card {
  background: #ffffff;
  border: 1px solid #eceef2;
  border-radius: 14px;
  padding: 40px 20px;
}
</style>
