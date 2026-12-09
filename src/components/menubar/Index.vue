<template>
  <div class="wrapper">
    <LiquidGlass variant="dock">
      <div class="dock">
        <template v-for="(item, index) in items" :key="item.id ?? index">
          <div class="icon-container">
            <span v-if="hoverIndex === index && item.name" class="dock-tooltip">
              {{ item.name }}
            </span>
            <img
              :src="item.icon_url"
              :alt="item.name || 'App Icon'"
              @click="handleClick(index)"
              @mouseenter="hoverIndex = index"
              @mouseleave="hoverIndex = null"
              :style="getIconStyle(index)"
              :class="{ hovered: hoverIndex === index }"
            />
            <div v-show="clickedIndices.includes(index)" class="dot-indicator"></div>
          </div>
        </template>
      </div>
    </LiquidGlass>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import LiquidGlass from '../glass/LiquidGlass.vue'

defineProps({
  items: {
    type: Array,
    default: () => []
  },
  clickedIndices: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['icon-click', 'icon-close'])

const hoverIndex = ref(null)

function getIconStyle(index) {
  if (hoverIndex.value === null) return {}
  const distance = Math.abs(index - hoverIndex.value)
  if (distance > 2) return {}
  const scale = 1 + (0.42 * (1 - distance * 0.35))
  return {
    transform: `scale(${scale}) translateY(${-12 * (1 - distance * 0.35)}px)`,
    zIndex: 10 - distance,
    transition: `transform ${0.18 + distance * 0.04}s cubic-bezier(0.22, 1, 0.36, 1)`
  }
}

function handleClick(index) {
  emit('icon-click', index)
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

.icon-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  padding-bottom: 8px;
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
</style>
