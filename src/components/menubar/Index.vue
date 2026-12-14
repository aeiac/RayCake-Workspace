<template>
  <div class="wrapper" :class="`pos-${dockPosition}`">
    <LiquidGlass variant="dock">
      <div class="dock" @mouseleave="hoverGlobalIndex = null">
        <!-- 左侧可拖拽排序的应用图标区 -->
        <template v-for="(item, index) in items" :key="item.id ?? index">
          <div
            class="icon-container"
            :class="{
              dragging: dragIndex === index,
              'drag-over': dragOverIndex === index && dragIndex !== null && dragIndex !== index
            }"
            draggable="true"
            @dragstart="onDragStart($event, index)"
            @dragover.prevent="onDragOver(index)"
            @drop.prevent="onDrop(index)"
            @dragend="onDragEnd"
          >
            <span
              v-if="hoverGlobalIndex === index && dragIndex === null && item.name"
              class="dock-tooltip"
            >
              {{ item.name }}
            </span>
            <img
              :src="item.icon_url"
              :alt="item.name || 'App Icon'"
              draggable="false"
              @click="handleClick(index)"
              @mouseenter="hoverGlobalIndex = index"
              :style="getIconStyle(index)"
              :class="{ hovered: hoverGlobalIndex === index && dragIndex === null }"
            />
            <div v-show="clickedIndices.includes(index)" class="dot-indicator"></div>
          </div>
        </template>

        <!-- macOS Dock 竖线分隔符 -->
        <div class="dock-divider" aria-hidden="true"></div>

        <!-- 右侧固定区：文件夹（文件中心）+ 垃圾桶（全局回收站） -->
        <template v-for="(fixedItem, fIdx) in fixedItems" :key="fixedItem.id">
          <div class="icon-container fixed-item">
            <span
              v-if="hoverGlobalIndex === items.length + fIdx && dragIndex === null"
              class="dock-tooltip"
            >
              {{ fixedItem.name }}
            </span>
            <img
              :src="fixedItem.icon_url"
              :alt="fixedItem.name"
              draggable="false"
              @click="handleFixedClick(fixedItem)"
              @mouseenter="hoverGlobalIndex = items.length + fIdx"
              :style="getIconStyle(items.length + fIdx)"
              :class="{ hovered: hoverGlobalIndex === items.length + fIdx && dragIndex === null }"
            />
            <div v-show="activeFixedKeys.includes(fixedItem.moduleKey)" class="dot-indicator"></div>
          </div>
        </template>
      </div>
    </LiquidGlass>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import LiquidGlass from '../glass/LiquidGlass.vue'
import { systemSettings } from '../../utils/settingsStore'

const props = defineProps({
  items: {
    type: Array,
    default: () => []
  },
  clickedIndices: {
    type: Array,
    required: true
  },
  activeFixedKeys: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['icon-click', 'icon-close', 'reorder', 'fixed-click'])

const fixedItems = [
  { id: 'fixed-settings', moduleKey: 'settings', name: '设置', icon_url: '/icons/dock/settings.svg' },
  { id: 'fixed-folder', moduleKey: 'files', name: '文件夹', icon_url: '/icons/dock/folder.svg' },
  { id: 'fixed-trash', moduleKey: 'trash', name: '垃圾桶', icon_url: '/icons/dock/trash.svg' },
]

const hoverGlobalIndex = ref(null)
const dragIndex = ref(null)
const dragOverIndex = ref(null)

const dockPosition = computed(() => systemSettings.dockPosition || 'bottom-center')

function getIconStyle(globalIndex) {
  if (hoverGlobalIndex.value === null || dragIndex.value !== null) return {}
  const distance = Math.abs(globalIndex - hoverGlobalIndex.value)
  if (distance > 2) return {}
  const scale = 1 + (0.42 * (1 - distance * 0.35))
  const offset = 12 * (1 - distance * 0.35)
  const pos = dockPosition.value
  let translate = `translateY(${-offset}px)`
  if (pos === 'top-center') translate = `translateY(${offset}px)`
  else if (pos === 'left') translate = `translateX(${offset}px)`
  else if (pos === 'right') translate = `translateX(${-offset}px)`
  return {
    transform: `scale(${scale}) ${translate}`,
    zIndex: 10 - distance,
    transition: `transform ${0.18 + distance * 0.04}s cubic-bezier(0.22, 1, 0.36, 1)`
  }
}

function handleClick(index) {
  if (dragIndex.value !== null) return
  emit('icon-click', index)
}

function handleFixedClick(fixedItem) {
  emit('fixed-click', fixedItem)
}

function onDragStart(e, index) {
  dragIndex.value = index
  hoverGlobalIndex.value = null
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(index))
  }
}

function onDragOver(index) {
  if (dragIndex.value === null || dragIndex.value === index) return
  dragOverIndex.value = index
}

function onDrop(targetIndex) {
  if (dragIndex.value === null || dragIndex.value === targetIndex) {
    onDragEnd()
    return
  }
  const next = [...props.items]
  const [moved] = next.splice(dragIndex.value, 1)
  next.splice(targetIndex, 0, moved)
  emit('reorder', next)
  onDragEnd()
}

function onDragEnd() {
  dragIndex.value = null
  dragOverIndex.value = null
}
</script>

<style scoped>
.wrapper {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 10px;
  display: flex;
  justify-content: center;
  align-items: flex-end;
  z-index: 2500;
  pointer-events: none;
}

.wrapper :deep(.lg) {
  pointer-events: auto;
}

.dock {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 6px 12px 4px;
  gap: 10px;
  max-width: 94vw;
  touch-action: pan-x;
}

.dock-divider {
  width: 1px;
  height: 36px;
  margin: 0 2px 12px;
  background: rgba(255, 255, 255, 0.36);
  box-shadow: 0 0 1px rgba(0, 0, 0, 0.2);
  flex-shrink: 0;
}

.icon-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  padding-bottom: 8px;
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.icon-container.dragging {
  opacity: 0.42;
}

.icon-container.drag-over::before {
  content: "";
  position: absolute;
  left: -6px;
  top: 4px;
  bottom: 12px;
  width: 3px;
  border-radius: 3px;
  background: #007aff;
  box-shadow: 0 0 8px rgba(0, 122, 255, 0.75);
}

.dock-tooltip {
  position: absolute;
  bottom: calc(100% + 28px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 30;
  padding: 5px 11px;
  border-radius: 7px;
  background: rgba(28, 28, 32, 0.86);
  backdrop-filter: blur(18px);
  color: #fff;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28), 0 0 0 0.5px rgba(255, 255, 255, 0.18);
}

.dock-tooltip::after {
  content: "";
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border-width: 5px 5px 0 5px;
  border-style: solid;
  border-color: rgba(28, 28, 32, 0.86) transparent transparent transparent;
}

.dock img {
  width: clamp(36px, 3.8vw, 48px);
  height: clamp(36px, 3.8vw, 48px);
  object-fit: contain;
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), filter 0.2s ease;
  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.24));
  z-index: 1;
}

.fixed-item img {
  cursor: pointer;
}

.dock img.hovered {
  filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.32));
  z-index: 10;
}

.dot-indicator {
  position: absolute;
  bottom: 0;
  width: 4px;
  height: 4px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 50%;
  box-shadow: 0 0 4px rgba(0, 0, 0, 0.45);
}

/* ===== Dock 多位置停靠（底部左/中/右、顶部、左侧、右侧） ===== */
.wrapper.pos-bottom-left {
  justify-content: flex-start;
  padding-left: 16px;
}

.wrapper.pos-bottom-right {
  justify-content: flex-end;
  padding-right: 16px;
}

.wrapper.pos-top-center {
  bottom: auto;
  top: 36px;
  align-items: flex-start;
}

.wrapper.pos-top-center .dock {
  align-items: flex-start;
  padding: 4px 12px 6px;
}

.wrapper.pos-top-center .icon-container {
  padding-bottom: 0;
  padding-top: 8px;
}

.wrapper.pos-top-center .dot-indicator {
  bottom: auto;
  top: 0;
}

.wrapper.pos-top-center .dock-divider {
  margin: 12px 2px 0;
}

.wrapper.pos-top-center .dock-tooltip {
  bottom: auto;
  top: calc(100% + 22px);
}

.wrapper.pos-top-center .dock-tooltip::after {
  top: auto;
  bottom: 100%;
  border-width: 0 5px 5px 5px;
  border-color: transparent transparent rgba(28, 28, 32, 0.86) transparent;
}

/* 左侧 / 右侧竖向 Dock */
.wrapper.pos-left,
.wrapper.pos-right {
  top: 36px;
  bottom: 16px;
  align-items: center;
}

.wrapper.pos-left {
  left: 10px;
  right: auto;
  justify-content: flex-start;
}

.wrapper.pos-right {
  left: auto;
  right: 10px;
  justify-content: flex-end;
}

.wrapper.pos-left .dock,
.wrapper.pos-right .dock {
  flex-direction: column;
  align-items: center;
  max-height: 86vh;
  max-width: none;
  padding: 10px 6px;
  gap: 8px;
}

.wrapper.pos-left .dock-divider,
.wrapper.pos-right .dock-divider {
  width: 32px;
  height: 1px;
  margin: 2px 0;
}

.wrapper.pos-left .icon-container {
  padding-bottom: 0;
  padding-left: 8px;
  flex-direction: row;
}

.wrapper.pos-right .icon-container {
  padding-bottom: 0;
  padding-right: 8px;
  flex-direction: row;
}

.wrapper.pos-left .dot-indicator {
  bottom: auto;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
}

.wrapper.pos-right .dot-indicator {
  bottom: auto;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
}

.wrapper.pos-left .dock-tooltip {
  bottom: auto;
  left: calc(100% + 22px);
  top: 50%;
  transform: translateY(-50%);
}

.wrapper.pos-left .dock-tooltip::after {
  top: 50%;
  left: auto;
  right: 100%;
  transform: translateY(-50%);
  border-width: 5px 5px 5px 0;
  border-color: transparent rgba(28, 28, 32, 0.86) transparent transparent;
}

.wrapper.pos-right .dock-tooltip {
  bottom: auto;
  left: auto;
  right: calc(100% + 22px);
  top: 50%;
  transform: translateY(-50%);
}

.wrapper.pos-right .dock-tooltip::after {
  top: 50%;
  left: 100%;
  transform: translateY(-50%);
  border-width: 5px 0 5px 5px;
  border-color: transparent transparent transparent rgba(28, 28, 32, 0.86);
}
</style>
