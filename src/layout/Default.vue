<script setup>
	import {
		ref,
		reactive,
		computed,
		onMounted,
		onUnmounted,
		defineAsyncComponent
	} from 'vue'
	import Bar from '../components/Navigation/Index.vue'
	import Menubar from '../components/menubar/Index.vue'
	import WindowBox from '../components/window/WindowBox.vue'
	import SpotlightSearch from '../components/spotlight/SpotlightSearch.vue'
	import DesktopWidgets from '../components/widgets/DesktopWidgets.vue'
	import { extractPaginateData } from '../api/article'
	import {
		getDockList,
		sortDockItems,
		DEFAULT_DOCK_ITEMS,
		DOCK_UPDATED_EVENT
	} from '../api/system'
	import {
		systemSettings,
		initSystemSettings,
		updateSystemSettings,
		resolveWallpaperStyle
	} from '../utils/settingsStore'

	// 内置窗口模块映射
	const moduleComponentMap = {
		article: defineAsyncComponent(() => import('../views/Article/Index.vue')),
		system: defineAsyncComponent(() => import('../views/System/Index.vue')),
		log: defineAsyncComponent(() => import('../views/Log/Index.vue')),
		guestbook: defineAsyncComponent(() => import('../views/Guestbook/Index.vue')),
		worklog: defineAsyncComponent(() => import('../views/WorkLog/Index.vue')),
		workbench: defineAsyncComponent(() => import('../views/Workbench/Index.vue')),
		files: defineAsyncComponent(() => import('../views/Files/Index.vue')),
		trash: defineAsyncComponent(() => import('../views/Trash/Index.vue')),
		settings: defineAsyncComponent(() => import('../views/Settings/Index.vue')),
		home: defineAsyncComponent(() => import('../views/Home/Index.vue')),
	}

	const windows = ref([])
	let idCount = 0
	let topZIndex = 10
	const dockItems = ref([...DEFAULT_DOCK_ITEMS])
	const spotlightVisible = ref(false)

	// 计算当前已打开窗口对应的 Dock 索引与固定区标识
	const activeDockIndices = computed(() => {
		const openModules = new Set(windows.value.map(w => w.moduleKey))
		return dockItems.value
			.map((item, idx) => (openModules.has(item.path_url) ? idx : -1))
			.filter(idx => idx !== -1)
	})

	const activeFixedKeys = computed(() =>
		windows.value
			.map(w => w.moduleKey)
			.filter(k => k === 'settings' || k === 'files' || k === 'trash')
	)

	// 动态桌面壁纸与柔化/暗度层
	const customWallpaperLayerStyle = computed(() => {
		const base = resolveWallpaperStyle()
		const blur = Number(systemSettings.wallpaperBlur || 0)
		if (!base && blur <= 0) return null
		return {
			...(base || {
				backgroundImage: 'url("/login-back.jpg")',
				backgroundSize: 'cover',
				backgroundPosition: 'center',
			}),
			filter: blur > 0 ? `blur(${blur}px)` : undefined,
			transform: blur > 0 ? 'scale(1.04)' : undefined,
		}
	})

	const wallpaperDimStyle = computed(() => {
		const dim = Number(systemSettings.wallpaperDim || 0)
		if (dim <= 0) return null
		return { backgroundColor: `rgba(0, 0, 0, ${(dim / 100).toFixed(2)})` }
	})

	async function loadDockItems() {
		try {
			const res = await getDockList({ status: 1, per_page: 50 })
			if (res?.code === 200) {
				const pageData = extractPaginateData(res.data)
				if (pageData.data.length > 0) {
					// 自动收敛：移除独立留言板 Dock 项，并将原「文章管理」统一更名为「博客应用」
					dockItems.value = pageData.data
						.filter(item => item.path_url !== 'guestbook')
						.map(item =>
							item.path_url === 'article' && (!item.name || item.name === '文章管理')
								? { ...item, name: '博客应用' }
								: item
						)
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
			if (existing.zIndex < topZIndex) {
				bringToFront(existing.id)
			} else {
				closeWindow(existing.id)
			}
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
			zIndex: ++topZIndex,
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

	async function handleDockReorder(newList) {
		dockItems.value = newList
		const numericIds = newList
			.map(item => Number(item.id))
			.filter(id => Number.isInteger(id) && id > 0)
		if (numericIds.length > 0) {
			try {
				await sortDockItems(numericIds)
			} catch (error) {
				console.error('保存 Dock 排序失败:', error)
			}
		}
	}

	function closeWindow(id) {
		windows.value = windows.value.filter(w => w.id !== id)
	}

	function bringToFront(id) {
		const win = windows.value.find(w => w.id === id)
		if (!win || win.zIndex === topZIndex) return
		win.zIndex = ++topZIndex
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

	function handleFixedDockClick(fixedItem) {
		if (!fixedItem?.moduleKey) return
		openModuleWindow(fixedItem.moduleKey, fixedItem.name)
	}

	function handleSpotlightOpen({ moduleKey, title }) {
		const existing = windows.value.find(w => w.moduleKey === moduleKey)
		if (existing) {
			bringToFront(existing.id)
		} else {
			openModuleWindow(moduleKey, title)
		}
	}

	// 桌面空白区右键快捷菜单
	const desktopMenu = reactive({
		visible: false,
		x: 0,
		y: 0,
	})

	function handleDesktopContextMenu(e) {
		const el = e.target
		// 若右键点在窗口、顶部菜单栏、Dock 栏、弹窗或小组件输入框内，不拦截原生或局部右键菜单
		if (
			el?.closest?.('.window') ||
			el?.closest?.('.desktop-top') ||
			el?.closest?.('.wrapper') ||
			el?.closest?.('.desktop-widgets') ||
			el?.closest?.('.el-overlay') ||
			el?.closest?.('.spotlight-mask') ||
			el?.closest?.('.desktop-ctx-menu')
		) {
			return
		}
		e.preventDefault()
		const menuW = 216
		const menuH = 380
		desktopMenu.x = Math.min(e.clientX, Math.max(8, window.innerWidth - menuW - 10))
		desktopMenu.y = Math.min(e.clientY, Math.max(36, window.innerHeight - menuH - 12))
		desktopMenu.visible = true
	}

	function closeDesktopMenu() {
		desktopMenu.visible = false
	}

	function openOrFocusModule(moduleKey, title) {
		closeDesktopMenu()
		const existing = windows.value.find(w => w.moduleKey === moduleKey)
		if (existing) {
			bringToFront(existing.id)
		} else {
			openModuleWindow(moduleKey, title)
		}
	}

	function toggleDesktopTheme() {
		closeDesktopMenu()
		const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
		if (isDark) {
			document.documentElement.removeAttribute('data-theme')
			document.documentElement.classList.remove('dark')
			localStorage.setItem('raycake_theme', 'light')
		} else {
			document.documentElement.setAttribute('data-theme', 'dark')
			document.documentElement.classList.add('dark')
			localStorage.setItem('raycake_theme', 'dark')
		}
	}

	function closeAllWindows() {
		closeDesktopMenu()
		windows.value = []
	}

	function handleGlobalKeydown(e) {
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault()
			closeDesktopMenu()
			spotlightVisible.value = !spotlightVisible.value
		} else if (e.key === 'Escape' && desktopMenu.visible) {
			closeDesktopMenu()
		}
	}

	onMounted(() => {
		initSystemSettings()
		loadDockItems()
		window.addEventListener(DOCK_UPDATED_EVENT, loadDockItems)
		window.addEventListener('keydown', handleGlobalKeydown)
		window.addEventListener('contextmenu', handleDesktopContextMenu)
		window.addEventListener('mousedown', closeDesktopMenu)
	})

	onUnmounted(() => {
		window.removeEventListener(DOCK_UPDATED_EVENT, loadDockItems)
		window.removeEventListener('keydown', handleGlobalKeydown)
		window.removeEventListener('contextmenu', handleDesktopContextMenu)
		window.removeEventListener('mousedown', closeDesktopMenu)
	})
</script>

<template>
	<div v-if="customWallpaperLayerStyle" class="desktop-wallpaper-layer" :style="customWallpaperLayerStyle"></div>
	<div v-if="wallpaperDimStyle" class="desktop-wallpaper-dim" :style="wallpaperDimStyle"></div>

	<div v-if="systemSettings.showTopBar" class="desktop-top">
		<Bar
			@avatar-click="openUserWindow"
			@open-spotlight="spotlightVisible = true"
			@open-module="handleSpotlightOpen"
		/>
	</div>

	<DesktopWidgets v-if="systemSettings.widgetsEnabled" />

	<WindowBox
		v-for="win in windows"
		:key="win.id"
		:title="win.title"
		:component="win.component"
		:left="win.left"
		:top="win.top"
		:zIndex="win.zIndex"
		:maximized="win.maximized"
		@close="closeWindow(win.id)"
		@toggle-maximize="toggleMaximize(win.id)"
		@bring-to-front="bringToFront(win.id)"
	/>

	<Menubar
		:items="dockItems"
		:clickedIndices="activeDockIndices"
		:activeFixedKeys="activeFixedKeys"
		@icon-click="handleDockClick"
		@fixed-click="handleFixedDockClick"
		@icon-close="closeWindow"
		@reorder="handleDockReorder"
	/>

	<SpotlightSearch v-model:visible="spotlightVisible" @open-module="handleSpotlightOpen" />

	<!-- 桌面空白处 macOS 风格鼠标右键快捷菜单 -->
	<div
		v-if="desktopMenu.visible"
		class="desktop-ctx-menu"
		:style="{ left: desktopMenu.x + 'px', top: desktopMenu.y + 'px' }"
		@mousedown.stop
		@contextmenu.prevent
	>
		<div class="dctx-group-title">快捷创作</div>
		<div class="dctx-item" @click="openOrFocusModule('article', '博客应用')">
			<span>打开博客应用</span>
			<span class="dctx-hint">博客</span>
		</div>
		<div class="dctx-item" @click="openOrFocusModule('worklog', '工作日志')">
			<span>新建工作日志</span>
			<span class="dctx-hint">MD</span>
		</div>
		<div class="dctx-item" @click="openOrFocusModule('workbench', '个人工作台')">
			<span>打开个人工作台</span>
			<span class="dctx-hint">工作台</span>
		</div>

		<div class="dctx-sep"></div>
		<div class="dctx-group-title">运维与资源</div>
		<div class="dctx-item" @click="openOrFocusModule('log', '日志')">
			<span>查看日志与数据</span>
		</div>
		<div class="dctx-item" @click="openOrFocusModule('files', '文件夹')">
			<span>打开文件中心</span>
		</div>
		<div class="dctx-item" @click="openOrFocusModule('system', '系统管理')">
			<span>打开系统管理</span>
		</div>

		<div class="dctx-sep"></div>
		<div class="dctx-item" @click="closeDesktopMenu(); spotlightVisible = true">
			<span>聚焦搜索</span>
			<span class="dctx-hint">Ctrl+K</span>
		</div>
		<div class="dctx-item" @click="toggleDesktopTheme">
			<span>切换浅色 / 暗黑主题</span>
		</div>
		<div class="dctx-item" @click="closeDesktopMenu(); updateSystemSettings({ showTopBar: !systemSettings.showTopBar })">
			<span>{{ systemSettings.showTopBar ? '隐藏顶部任务栏' : '显示顶部任务栏' }}</span>
		</div>
		<div class="dctx-item" @click="openOrFocusModule('settings', '设置')">
			<span>系统设置 / 更换壁纸</span>
		</div>
		<template v-if="windows.length">
			<div class="dctx-sep"></div>
			<div class="dctx-item danger" @click="closeAllWindows">
				<span>关闭全部窗口 ({{ windows.length }})</span>
			</div>
		</template>
	</div>
</template>
<style>
	.desktop-wallpaper-layer,
	.desktop-wallpaper-dim {
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		transition: background 0.28s ease, filter 0.2s ease, background-color 0.2s ease;
	}

	.desktop-top {
		position: relative;
		z-index: 3000;
	}

	/* 桌面 macOS 毛玻璃右键快捷菜单 */
	.desktop-ctx-menu {
		position: fixed;
		z-index: 4200;
		width: 214px;
		padding: 6px;
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.88);
		backdrop-filter: blur(24px) saturate(180%);
		-webkit-backdrop-filter: blur(24px) saturate(180%);
		border: 1px solid rgba(0, 0, 0, 0.08);
		box-shadow: 0 16px 40px rgba(0, 0, 0, 0.2), 0 0 0 0.5px rgba(255, 255, 255, 0.5) inset;
		font-family: var(--mac-font);
		user-select: none;
	}

	[data-theme="dark"] .desktop-ctx-menu {
		background: rgba(30, 30, 36, 0.92);
		border-color: rgba(255, 255, 255, 0.12);
		box-shadow: 0 18px 44px rgba(0, 0, 0, 0.52);
	}

	.dctx-group-title {
		padding: 4px 10px 3px;
		font-size: 11px;
		font-weight: 600;
		color: #8e8e93;
	}

	.dctx-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 7px 10px;
		border-radius: 7px;
		font-size: 13px;
		font-weight: 500;
		color: #1d1d1f;
		cursor: pointer;
		transition: background 0.12s ease, color 0.12s ease;
	}

	[data-theme="dark"] .dctx-item {
		color: #f5f5f7;
	}

	.dctx-item:hover {
		background: #007aff;
		color: #ffffff;
	}

	.dctx-item:hover .dctx-hint {
		color: rgba(255, 255, 255, 0.85);
	}

	.dctx-item.danger {
		color: #ff3b30;
	}

	.dctx-item.danger:hover {
		background: #ff3b30;
		color: #ffffff;
	}

	.dctx-hint {
		font-size: 11px;
		color: #8e8e93;
	}

	.dctx-sep {
		height: 1px;
		margin: 5px 8px;
		background: rgba(0, 0, 0, 0.08);
	}

	[data-theme="dark"] .dctx-sep {
		background: rgba(255, 255, 255, 0.1);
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
