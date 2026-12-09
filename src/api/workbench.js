import apiClient from './admin'

const LOCAL_CACHE_KEY = 'raycake_workbench_modules_v1'

/** 从后端加载工作台全部模块数据与项目实时摘要 */
export const loadWorkbench = () =>
	apiClient.get('/workbench/load')

/** 保存单个模块数据到后端 */
export const saveWorkbenchModule = (moduleKey, payload) =>
	apiClient.post('/workbench/save', {
		module_key: moduleKey,
		payload,
	})

/** 本地兜底读取（未执行 migrate 或断网时立即可用） */
export const readLocalWorkbench = () => {
	try {
		const raw = localStorage.getItem(LOCAL_CACHE_KEY)
		return raw ? JSON.parse(raw) : {}
	} catch {
		return {}
	}
}

/** 本地兜底写入 */
export const writeLocalWorkbench = (modules) => {
	try {
		localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(modules))
	} catch {
		// 忽略存储配额异常
	}
}
