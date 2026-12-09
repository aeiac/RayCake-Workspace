<script setup>
import { ref, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue'
import VerticalMenu from '../../components/menubar/VerticalMenu.vue'

const ArticleStats = defineAsyncComponent(() => import('./components/ArticleStats.vue'))
const SystemStats = defineAsyncComponent(() => import('./components/SystemStats.vue'))
const LogList = defineAsyncComponent(() => import('./components/LogList.vue'))

const treeData = ref([
  {
    label: '数据可视化',
    id: 0,
    children: [
      {
        label: '文章数据可视化',
        id: 1,
        component: ArticleStats
      },
      {
        label: '系统可视化',
        id: 2,
        component: SystemStats
      }
    ]
  },
  {
    label: '操作日志',
    id: 3,
    component: LogList
  }
])

const defaultProps = { children: 'children', label: 'label' }
const currentComponent = ref(ArticleStats)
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
