import apiClient from './admin'

/** 获取游客分页列表与汇总统计 */
export const getVisitorList = (params = {}) =>
	apiClient.get('/system/visitor/list', { params })

/** 获取单个游客完整详情（含访问轨迹与设备指纹） */
export const getVisitorDetail = (visitorId) =>
	apiClient.get(`/system/visitor/detail/${visitorId}`)

/** 更新单个游客昵称/备注 */
export const updateVisitorRemark = (visitorId, data) =>
	apiClient.post(`/system/visitor/remark/${visitorId}`, data)

/** 批量备注 */
export const batchVisitorRemark = (ids, remark) =>
	apiClient.post('/system/visitor/batch-remark', { ids, remark })

/** 拉黑 / 解除拉黑（同步黑名单表） */
export const toggleVisitorBlock = (visitorId, reason = '') =>
	apiClient.post(`/system/visitor/block/${visitorId}`, reason ? { reason } : {})

/** 删除游客记录 */
export const deleteVisitor = (visitorId) =>
	apiClient.post(`/system/visitor/delete/${visitorId}`)

/** 采集当前浏览器访客信息（便于后台直接测试详情与轨迹） */
export const simulateVisitor = (data = {}) =>
	apiClient.post('/system/visitor/simulate', data)
