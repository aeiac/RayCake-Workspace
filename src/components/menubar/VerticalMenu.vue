<template>
  <div class="tree-aside">
    <el-tree
      ref="treeRef"
      :data="treeData"
      :props="defaultProps"
      @node-click="handleClick"
      @node-expand="onExpand"
      @node-collapse="onCollapse"
      highlight-current
      default-expand-all
      :expand-on-click-node="false"
      class="mac-tree"
    />
  </div>
</template>

<script setup>
import {ref } from 'vue'

const props = defineProps({
  treeData: {
    type: Array,
    default: () => []
  },
  defaultProps: {
    type: Object,
    default: () => ({
      children: 'children',
      label: 'label'
    })
  }
})

const emit = defineEmits(['tree-click'])

function handleClick(node) {
  emit('tree-click', node)
}

// 展开/收起图标旋转动画处理
function onExpand(data, node, comp) {
  const icon = node.$el.querySelector('.el-tree-node__expand-icon')
  if (icon) icon.classList.add('expanded')
}

function onCollapse(data, node, comp) {
  const icon = node.$el.querySelector('.el-tree-node__expand-icon')
  if (icon) icon.classList.remove('expanded')
}
</script>

<style scoped>
.tree-aside {
  background-color: transparent;
  padding: 10px 8px;
  height: 100%;
  box-sizing: border-box;
}

/* macOS Finder 侧边栏风格 */
.mac-tree {
  background-color: transparent;
  color: #1d1d1f;
  padding: 0 2px;
  font-size: 13.5px;
  font-weight: 500;
  font-family: var(--mac-font);
  user-select: none;
}

.mac-tree :deep(.el-tree-node__content) {
  border-radius: 8px;
  padding: 0 10px !important;
  margin: 2px 0;
  height: 34px;
  line-height: 34px;
  color: rgba(29, 29, 31, 0.85);
  transition: background-color 0.16s ease, color 0.16s ease;
}

.mac-tree :deep(.el-tree-node__content:hover) {
  background-color: rgba(0, 0, 0, 0.055);
  color: #1d1d1f;
}

.mac-tree :deep(.el-tree-node.is-current > .el-tree-node__content) {
  background-color: rgba(0, 122, 255, 0.14);
  font-weight: 600;
  color: #007aff;
}

.mac-tree :deep(.el-tree-node__expand-icon) {
  color: rgba(29, 29, 31, 0.45);
  transition: transform 0.2s ease;
}

.mac-tree :deep(.el-tree-node__expand-icon.expanded) {
  transform: rotate(90deg);
}

.mac-tree :deep(.el-tree-node__children) {
  padding-left: 12px;
}

::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-thumb {
  background-color: rgba(0, 0, 0, 0.12);
  border-radius: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
</style>
