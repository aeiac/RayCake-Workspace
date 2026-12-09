<script setup>
defineProps({
  variant: {
    type: String,
    default: 'panel'
  }
})
</script>

<template>
  <div class="lg" :class="`lg--${variant}`">
    <div class="lg__effect"></div>
    <div class="lg__tint"></div>
    <div class="lg__shine"></div>
    <div class="lg__content">
      <slot />
    </div>
  </div>
</template>
