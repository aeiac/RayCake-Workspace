<template>
	<LiquidGlass variant="window" class="window" :class="{ maximized: isMaximized }" :style="{
      top: pos.y + 'px',
      left: pos.x + 'px',
      width: width + 'px',
      height: height + 'px',
      zIndex: zIndex
    }" @mousedown="handleWindowMouseDown">
		<div class="header" @mousedown.stop="handleHeaderMouseDown" @dblclick="onHeaderDblClick">
			<div class="window-controls">
				<span class="close" title="关闭" @click.stop="handleClose"></span>
				<span class="minimize" title="收起" @click.stop="toggleMinimize"></span>
				<span class="maximize" title="最大化" @click.stop="toggleMaximize"></span>
			</div>
			<div class="title">{{ title }}</div>
			<div style="width: 60px;"></div>
		</div>

		<div class="content" v-show="!isMinimized">
			<Suspense>
				<component :is="component" />
			</Suspense>
		</div>

		<div v-for="dir in directions" :key="dir" class="resize-handle" :class="dir"
			@mousedown.prevent="startResize($event, dir)" />
	</LiquidGlass>
</template>

<script setup>
	import {
		ref,
		onMounted,
		watch
	} from 'vue'
	import LiquidGlass from '../glass/LiquidGlass.vue'

	const props = defineProps({
		component: Object,
		title: String,
		left: {
			type: Number,
			default: 100
		},
		top: {
			type: Number,
			default: 100
		},
		maximized: {
			type: Boolean,
			default: false
		},
		zIndex: {
			type: Number,
			default: 1
		}
	})

	const emit = defineEmits(['close', 'toggle-maximize', 'bring-to-front'])

	const pos = ref({
		x: props.left,
		y: props.top
	})
	const width = ref(460)
	const height = ref(320)
	const zIndex = ref(props.zIndex)

	const isMinimized = ref(false)
	const isMaximized = ref(props.maximized)

	let savedPos = null
	let savedWidth = null
	let savedHeight = null

	const directions = [
		'top', 'bottom', 'left', 'right',
		'topleft', 'topright', 'bottomleft', 'bottomright'
	]

	function handleClose() {
		emit('close')
	}

	function toggleMinimize() {
		isMinimized.value = !isMinimized.value
	}

	function toggleMaximize() {
		const vw = window.innerWidth
		const vh = window.innerHeight

		if (!isMaximized.value) {
			savedPos = {
				...pos.value
			}
			savedWidth = width.value
			savedHeight = height.value
			const topChrome = 34
			const bottomChrome = 104
			pos.value.x = 10
			pos.value.y = topChrome
			width.value = Math.max(300, vw - 20)
			height.value = Math.max(200, vh - topChrome - bottomChrome)
			isMaximized.value = true
			isMinimized.value = false
		} else {
			pos.value = savedPos
			width.value = savedWidth
			height.value = savedHeight
			isMaximized.value = false
		}

		emit('toggle-maximize')
	}

	function onHeaderDblClick() {
		if (!isMinimized.value) toggleMaximize()
	}

	function handleHeaderMouseDown(e) {
		e.preventDefault()
		startDrag(e)
		emit('bring-to-front')
	}

	function handleWindowMouseDown(e) {
		// 只有点击窗口非内容区域时才触发置顶
		if (e.target === e.currentTarget || e.target.closest('.header')) {
			emit('bring-to-front')
		}
	}

	let startX = 0,
		startY = 0,
		dragging = false

	function startDrag(e) {
		if (isMaximized.value || isMinimized.value) return
		startX = e.clientX - pos.value.x
		startY = e.clientY - pos.value.y
		dragging = true
		window.addEventListener('mousemove', onDrag)
		window.addEventListener('mouseup', stopDrag)
	}

	function onDrag(e) {
		if (!dragging) return
		const vw = window.innerWidth
		const vh = window.innerHeight
		let newX = e.clientX - startX
		let newY = e.clientY - startY

		const maxOverflowX = width.value * 0.5
		const maxOverflowY = height.value * 0.5

		newX = Math.max(-maxOverflowX, Math.min(newX, vw - width.value + maxOverflowX))
		newY = Math.max(-maxOverflowY, Math.min(newY, vh - height.value + maxOverflowY))

		pos.value.x = newX
		pos.value.y = newY
	}

	function stopDrag() {
		dragging = false
		window.removeEventListener('mousemove', onDrag)
		window.removeEventListener('mouseup', stopDrag)
	}

	let resizing = false
	let resizeStartX = 0
	let resizeStartY = 0
	let resizeDir = ''

	function startResize(e, dir) {
		if (isMaximized.value) return
		resizing = true
		resizeStartX = e.clientX
		resizeStartY = e.clientY
		savedWidth = width.value
		savedHeight = height.value
		savedPos = {
			...pos.value
		}
		resizeDir = dir
		window.addEventListener('mousemove', onResize)
		window.addEventListener('mouseup', stopResize)
	}

	function onResize(e) {
		if (!resizing) return
		const dx = e.clientX - resizeStartX
		const dy = e.clientY - resizeStartY

		if (resizeDir.includes('right')) {
			width.value = Math.max(300, savedWidth + dx)
		}
		if (resizeDir.includes('left')) {
			const newWidth = Math.max(300, savedWidth - dx)
			width.value = newWidth
			pos.value.x = savedPos.x + (savedWidth - newWidth)
		}
		if (resizeDir.includes('bottom')) {
			height.value = Math.max(200, savedHeight + dy)
		}
		if (resizeDir.includes('top')) {
			const newHeight = Math.max(200, savedHeight - dy)
			height.value = newHeight
			pos.value.y = savedPos.y + (savedHeight - newHeight)
		}
	}

	function stopResize() {
		resizing = false
		window.removeEventListener('mousemove', onResize)
		window.removeEventListener('mouseup', stopResize)
	}

	onMounted(() => {
		const vw = window.innerWidth
		const vh = window.innerHeight
		// 窗口初始化大小
		width.value = vw * 0.9
		height.value = vh * 0.8
	})

	watch(() => props.maximized, (newVal) => {
		isMaximized.value = newVal
	})

	watch(() => props.left, (newVal) => {
		pos.value.x = newVal
	})

	watch(() => props.top, (newVal) => {
		pos.value.y = newVal
	})

	watch(() => props.zIndex, (newVal) => {
		zIndex.value = newVal
	})
</script>

<style scoped>
	.window {
		position: absolute;
		user-select: none;
		-webkit-user-select: none;
		transition: width 0.2s, height 0.2s, border-radius 0.2s;
	}

	.window.maximized {
		border-radius: 12px !important;
	}

	.header {
		height: 38px;
		display: flex;
		align-items: center;
		padding: 0 14px;
		background: linear-gradient(180deg, rgba(255, 255, 255, 0.45), rgba(255, 255, 255, 0.18));
		border-bottom: 1px solid rgba(0, 0, 0, 0.08);
		cursor: grab;
		user-select: none;
		flex-shrink: 0;
	}

	.header:active {
		cursor: grabbing;
	}

	.window-controls {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 60px;
	}

	.window-controls span {
		position: relative;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		box-shadow: inset 0 0 0 0.5px rgba(0, 0, 0, 0.16);
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		transition: filter 0.15s ease;
	}

	.window-controls span:active {
		filter: brightness(0.88);
	}

	.window-controls span::before {
		opacity: 0;
		font-size: 9px;
		font-weight: 700;
		line-height: 1;
		color: rgba(0, 0, 0, 0.62);
		transition: opacity 0.12s ease;
	}

	.window-controls:hover span::before {
		opacity: 1;
	}

	.window-controls .close {
		background: #ff5f57;
	}

	.window-controls .close::before {
		content: "×";
		font-size: 10px;
	}

	.window-controls .minimize {
		background: #febc2e;
	}

	.window-controls .minimize::before {
		content: "−";
	}

	.window-controls .maximize {
		background: #28c840;
	}

	.window-controls .maximize::before {
		content: "+";
	}

	.title {
		flex: 1;
		text-align: center;
		font-size: 13.5px;
		font-weight: 600;
		color: rgba(29, 29, 31, 0.88);
		letter-spacing: -0.01em;
		pointer-events: none;
	}

	.content {
		flex: 1;
		min-height: 0;
		overflow: auto;
		background: rgba(248, 248, 250, 0.76);
	}

	.content::-webkit-scrollbar {
		width: 10px;
		height: 10px;
	}

	.content::-webkit-scrollbar-thumb {
		background: rgba(0, 0, 0, 0.22);
		border-radius: 8px;
		border: 2px solid transparent;
		background-clip: padding-box;
	}

	.resize-handle {
		position: absolute;
		z-index: 10;
	}

	.top,
	.bottom {
		height: 6px;
		left: 0;
		right: 0;
		cursor: ns-resize;
	}

	.top {
		top: -3px;
	}

	.bottom {
		bottom: -3px;
	}

	.left,
	.right {
		width: 6px;
		top: 0;
		bottom: 0;
		cursor: ew-resize;
	}

	.left {
		left: -3px;
	}

	.right {
		right: -3px;
	}

	.topleft,
	.topright,
	.bottomleft,
	.bottomright {
		width: 10px;
		height: 10px;
	}

	.topleft {
		top: -5px;
		left: -5px;
		cursor: nwse-resize;
	}

	.topright {
		top: -5px;
		right: -5px;
		cursor: nesw-resize;
	}

	.bottomleft {
		bottom: -5px;
		left: -5px;
		cursor: nesw-resize;
	}

	.bottomright {
		bottom: -5px;
		right: -5px;
		cursor: nwse-resize;
	}
</style>