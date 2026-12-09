import apiClient from './admin'

/** 获取文件列表 */
export const getFileList = (params = {}) =>
	apiClient.get('/utils/file/list', { params })

/** 普通文件上传（multipart/form-data） */
export const uploadFile = (file, extra = {}) => {
	const formData = new FormData()
	formData.append('file', file)
	if (extra.remark) formData.append('remark', extra.remark)
	if (extra.storage_type) formData.append('storage_type', extra.storage_type)
	return apiClient.post('/utils/file/upload', formData, {
		headers: { 'Content-Type': 'multipart/form-data' },
		timeout: 60000,
	})
}

/** 操作文件（重命名、备注、状态、软删除） */
export const operateFile = (fileId, data) =>
	apiClient.post(`/utils/file/operate/${fileId}`, data)
