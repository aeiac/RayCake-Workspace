import apiClient from './admin'

/** 获取综合可视化数据看板统计 */
export const getLogDashboard = () =>
	apiClient.get('/system/log/dashboard')

/** 获取文章数据可视化统计 */
export const getArticleStats = () =>
	apiClient.get('/system/log/article-stats')

/** 获取系统运行与安全可视化统计 */
export const getSystemStats = () =>
	apiClient.get('/system/log/system-stats')

/** 获取操作日志分页列表 */
export const getLogList = (params = {}) =>
	apiClient.get('/system/log/list', { params })
