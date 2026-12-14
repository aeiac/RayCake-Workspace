import apiClient from './admin'
import { systemSettings } from '../utils/settingsStore'

/** 获取文件列表 */
export const getFileList = (params = {}) =>
	apiClient.get('/utils/file/list', { params })

/** 普通文件上传（multipart/form-data，按系统设置校验大小与扩展名） */
export const uploadFile = (file, extra = {}) => {
	const maxMB = Number(systemSettings.uploadMaxSizeMB || 20)
	if (file && file.size > maxMB * 1024 * 1024) {
		return Promise.reject(new Error(`文件超过系统上传限制（最大 ${maxMB} MB），可在「设置 → 上传与存储限制」中调整`))
	}
	const allowed = systemSettings.uploadAllowedExts || []
	if (file?.name && allowed.length > 0) {
		const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : ''
		if (ext && !allowed.includes(ext)) {
			return Promise.reject(new Error(`不支持上传 .${ext} 格式文件，可在「设置 → 上传与存储限制」中放行`))
		}
	}

	const formData = new FormData()
	formData.append('file', file)
	if (extra.remark) formData.append('remark', extra.remark)
	const storageType = extra.storage_type || systemSettings.defaultStorageType
	if (storageType) formData.append('storage_type', storageType)
	return apiClient.post('/utils/file/upload', formData, {
		headers: { 'Content-Type': 'multipart/form-data' },
		timeout: 60000,
	})
}

/** 操作文件（重命名、备注、状态、软删除） */
export const operateFile = (fileId, data) =>
	apiClient.post(`/utils/file/operate/${fileId}`, data)
