<script setup>
import { ref, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue'
import VerticalMenu from '../../components/menubar/VerticalMenu.vue'

const GuestbookManage = defineAsyncComponent(() => import('../System/components/GuestbookManage.vue'))

const treeData = ref([
  {
    label: '留言审核管理',
    id: 0,
    component: GuestbookManage
  }
])

const defaultProps = { children: 'children', label: 'label' }
const currentComponent = ref(GuestbookManage)
const asideWidth = ref('200px')

function updateWidth() {
  asideWidth.value = window.innerWidth < 768 ? '80px' : '200px'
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
