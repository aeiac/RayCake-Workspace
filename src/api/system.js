import apiClient from './admin'

export const DOCK_UPDATED_EVENT = 'raycake:dock-updated'

/**
 * 可绑定的内置桌面窗口模块
 */
export const DOCK_MODULE_OPTIONS = [
	{ value: 'article', label: '文章管理窗口' },
	{ value: 'system', label: '系统管理窗口' },
	{ value: 'log', label: '日志与数据看板窗口' },
	{ value: 'guestbook', label: '留言板审核窗口' },
	{ value: 'worklog', label: '工作日志（Markdown）窗口' },
	{ value: 'workbench', label: '个人工作台窗口' },
	{ value: 'home', label: '个人设置窗口' },
	{ value: 'external', label: '外部链接（新窗口打开）' },
]

export const getDockModuleLabel = (pathUrl) => {
	const found = DOCK_MODULE_OPTIONS.find(item => item.value === pathUrl)
	if (found) return found.label
	if (pathUrl && /^https?:\/\//i.test(pathUrl)) return '外部链接'
	return pathUrl || '未绑定'
}

/**
 * 内置预设 macOS 风格图标（位于 public/icons/dock/，短路径且离线可用）
 */
export const PRESET_DOCK_ICONS = [
	{ name: '备忘录 / 文章', url: '/icons/dock/notes.svg' },
	{ name: '访达 / 系统', url: '/icons/dock/finder.svg' },
	{ name: '日志 / 可视化', url: '/icons/dock/logs.svg' },
	{ name: '工作日志 / Markdown', url: '/icons/dock/worklog.svg' },
	{ name: '工作台 / 个人成长', url: '/icons/dock/workbench.svg' },
	{ name: '设置 / 个人', url: '/icons/dock/settings.svg' },
	{ name: '浏览器 / 博客', url: '/icons/dock/safari.svg' },
	{ name: '信息 / 评论', url: '/icons/dock/messages.svg' },
	{ name: '文件 / 图床', url: '/icons/dock/files.svg' },
]

/** 数据库尚未配置任何 Dock 项时的默认兜底图标 */
export const DEFAULT_DOCK_ITEMS = [
	{
		id: 'default-article',
		name: '文章管理',
		icon_url: '/icons/dock/notes.svg',
		path_url: 'article',
	},
	{
		id: 'default-system',
		name: '系统管理',
		icon_url: '/icons/dock/finder.svg',
		path_url: 'system',
	},
	{
		id: 'default-log',
		name: '日志',
		icon_url: '/icons/dock/logs.svg',
		path_url: 'log',
	},
	{
		id: 'default-guestbook',
		name: '留言板',
		icon_url: '/icons/dock/messages.svg',
		path_url: 'guestbook',
	},
	{
		id: 'default-worklog',
		name: '工作日志',
		icon_url: '/icons/dock/worklog.svg',
		path_url: 'worklog',
	},
	{
		id: 'default-workbench',
		name: '工作台',
		icon_url: '/icons/dock/workbench.svg',
		path_url: 'workbench',
	},
]

/** 获取 Dock / 页面布局配置列表 */
export const getDockList = (params = {}) =>
	apiClient.get('/system/layout/list', {
		params: {
			area: 'dock',
			...params,
		},
	})

/** 新增 Dock 配置 */
export const addDockItem = (data) =>
	apiClient.post('/system/layout/add', {
		page_name: 'admin_desktop',
		type: 'dock',
		area: 'dock',
		position: 'bottom',
		...data,
	})

/** 编辑 Dock 配置 */
export const updateDockItem = (layoutId, data) =>
	apiClient.post(`/system/layout/put/${layoutId}`, data)

/** 删除 Dock 配置 */
export const deleteDockItem = (layoutId) =>
	apiClient.post(`/system/layout/delete/${layoutId}`)

/** 批量保存 Dock 排序 */
export const sortDockItems = (ids) =>
	apiClient.post('/system/layout/sort', { ids })
