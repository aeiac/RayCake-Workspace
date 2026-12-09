<script setup>
	import {
		ref,
		computed,
		onMounted,
		onUnmounted,
		defineAsyncComponent
	} from 'vue'
	import Bar from '../components/Navigation/Index.vue'
	import Menubar from '../components/menubar/Index.vue'
	import WindowBox from '../components/window/WindowBox.vue'
	import { extractPaginateData } from '../api/article'
	import {
		getDockList,
		DEFAULT_DOCK_ITEMS,
		DOCK_UPDATED_EVENT
	} from '../api/system'

	// 内置窗口模块映射
	const moduleComponentMap = {
		article: defineAsyncComponent(() => import('../views/Article/Index.vue')),
		system: defineAsyncComponent(() => import('../views/System/Index.vue')),
		log: defineAsyncComponent(() => import('../views/Log/Index.vue')),
		home: defineAsyncComponent(() => import('../views/Home/Index.vue')),
	}

	const windows = ref([])
	let idCount = 0
	const dockItems = ref([...DEFAULT_DOCK_ITEMS])

	// 计算当前已打开窗口对应的 Dock 索引
	const activeDockIndices = computed(() => {
		const openModules = new Set(windows.value.map(w => w.moduleKey))
		return dockItems.value
			.map((item, idx) => (openModules.has(item.path_url) ? idx : -1))
			.filter(idx => idx !== -1)
	})

	async function loadDockItems() {
		try {
			const res = await getDockList({ status: 1, per_page: 50 })
			if (res?.code === 200) {
				const pageData = extractPaginateData(res.data)
				if (pageData.data.length > 0) {
					dockItems.value = pageData.data
					return
				}
			}
			dockItems.value = [...DEFAULT_DOCK_ITEMS]
		} catch (error) {
			console.error('加载 Dock 配置失败，使用默认配置:', error)
			dockItems.value = [...DEFAULT_DOCK_ITEMS]
		}
	}

	function openModuleWindow(moduleKey, title) {
		const component = moduleComponentMap[moduleKey]
		if (!component) return

		const existing = windows.value.find(w => w.moduleKey === moduleKey)
		if (existing) {
			closeWindow(existing.id)
			return
		}

		const leftOffset = 80 + windows.value.length * 20
		const topOffset = 60 + windows.value.length * 40

		windows.value.push({
			id: ++idCount,
			moduleKey,
			title,
			component,
			left: leftOffset,
			top: topOffset,
			maximized: false
		})
	}

	function handleDockClick(index) {
		const item = dockItems.value[index]
		if (!item) return

		const target = item.path_url || ''
		if (/^https?:\/\//i.test(target)) {
			window.open(target, '_blank', 'noopener,noreferrer')
			return
		}

		openModuleWindow(target, item.name || '应用窗口')
	}

	function closeWindow(id) {
		windows.value = windows.value.filter(w => w.id !== id)
	}

	function bringToFront(id) {
		const idx = windows.value.findIndex(w => w.id === id)
		if (idx === -1) return
		const win = windows.value.splice(idx, 1)[0]
		windows.value.push(win)
	}

	function toggleMaximize(id) {
		windows.value.forEach(w => {
			if (w.id === id) {
				w.maximized = !w.maximized
			} else {
				w.maximized = false
			}
		})
	}

	function openUserWindow() {
		const existing = windows.value.find(w => w.moduleKey === 'home')
		if (existing) {
			bringToFront(existing.id)
		} else {
			openModuleWindow('home', '设置')
		}
	}

	onMounted(() => {
		loadDockItems()
		window.addEventListener(DOCK_UPDATED_EVENT, loadDockItems)
	})

	onUnmounted(() => {
		window.removeEventListener(DOCK_UPDATED_EVENT, loadDockItems)
	})
</script>

<template>
	<div class="desktop-top">
		<Bar @avatar-click="openUserWindow" />
	</div>

	<div v-for="win in windows" :key="win.id" class="window-box-wrapper" :style="{ zIndex: windows.indexOf(win) + 1 }">
		<WindowBox :title="win.title" :component="win.component" :left="win.left" :top="win.top"
			:maximized="win.maximized" @close="closeWindow(win.id)" @toggle-maximize="toggleMaximize(win.id)"
			@mousedown="bringToFront(win.id)" :style="{ zIndex: windows.indexOf(win) + 1 }" />
	</div>

	<Menubar :items="dockItems" :clickedIndices="activeDockIndices" @icon-click="handleDockClick" @icon-close="closeWindow" />
</template>
<style>
	.desktop-top {
		position: relative;
		z-index: 3000;
	}

	html,
	body,
	#app {
		height: 100%;
		margin: 0;
		padding: 0;
		overflow: hidden;
		background: url('../../public/login-back.jpg') no-repeat center center fixed;
		background-size: cover;
		background-color: #0d1117;
	}
</style>
