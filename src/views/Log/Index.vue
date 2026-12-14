<script setup>
import { ref, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue'
import VerticalMenu from '../../components/menubar/VerticalMenu.vue'

const DataOverview = defineAsyncComponent(() => import('./components/DataOverview.vue'))
const LogList = defineAsyncComponent(() => import('./components/LogList.vue'))
const CallbackLogList = defineAsyncComponent(() => import('./components/CallbackLogList.vue'))

const treeData = ref([
  {
    label: '数据',
    id: 1,
    component: DataOverview
  },
  {
    label: '操作日志',
    id: 2,
    component: LogList
  },
  {
    label: '回调日志',
    id: 3,
    component: CallbackLogList
  }
])

const defaultProps = { children: 'children', label: 'label' }
const currentComponent = ref(DataOverview)
const asideWidth = ref('210px')

function updateWidth() {
  asideWidth.value = window.innerWidth < 768 ? '80px' : '210px'
}

onMounted(() => {
  updateWidth()
  window.addEventListener('resize', updateWidth)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateWidth)
})

function handleTreeClick(data) {
  if (data.component) {
    currentComponent.value = data.component
  } else if (Array.isArray(data.children) && data.children[0]?.component) {
    currentComponent.value = data.children[0].component
  }
}
</script>

<template>
  <div class="mac-file-frame">
    <el-container>
      <el-aside :style="{ width: asideWidth }" class="tree-aside">
        <VerticalMenu
          :treeData="treeData"
          :defaultProps="defaultProps"
          @tree-click="handleTreeClick"
        />
      </el-aside>

      <el-main class="article-main">
        <component v-if="currentComponent" :is="currentComponent" />
      </el-main>
    </el-container>
  </div>
</template>

<style scoped>
.tree-aside {
  transition: width 0.3s ease;
  overflow: hidden;
}
</style>
