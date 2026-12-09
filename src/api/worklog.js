import apiClient from './admin'

/** 获取工作日志列表 */
export const getWorkLogList = (params = {}) =>
	apiClient.get('/worklog/list', { params })

/** 获取单篇工作日志详情 */
export const getWorkLogDetail = (logId) =>
	apiClient.get(`/worklog/detail/${logId}`)

/** 新增工作日志 */
export const addWorkLog = (data) =>
	apiClient.post('/worklog/add', data)

/** 更新工作日志 */
export const updateWorkLog = (logId, data) =>
	apiClient.post(`/worklog/put/${logId}`, data)

/** 删除工作日志 */
export const deleteWorkLog = (logId) =>
	apiClient.post(`/worklog/delete/${logId}`)
