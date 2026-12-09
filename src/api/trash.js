import apiClient from './admin'

/** 获取全局回收站列表 */
export const getTrashList = (params = {}) =>
	apiClient.get('/system/trash/list', { params })

/** 一键还原回收站条目 */
export const restoreTrashItem = (type, id) =>
	apiClient.post('/system/trash/restore', { type, id })

/** 彻底删除回收站条目 */
export const destroyTrashItem = (type, id) =>
	apiClient.post('/system/trash/destroy', { type, id })

/** 清空回收站 */
export const clearTrash = (type = '') =>
	apiClient.post('/system/trash/clear', type ? { type } : {})
