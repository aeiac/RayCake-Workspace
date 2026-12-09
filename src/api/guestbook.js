import apiClient from './admin'

export const GUESTBOOK_STATUS = {
	PENDING: 0,  // 待审核
	APPROVED: 1, // 已通过
	REJECTED: 2, // 已驳回
}

/** 获取留言板分页列表 */
export const getGuestbookList = (params = {}) =>
	apiClient.get('/guestbook/list', { params })

/** 审核留言（status: 1=通过, 2=驳回） */
export const auditGuestbook = (messageId, data) =>
	apiClient.post(`/guestbook/audit/${messageId}`, data)

/** 回复留言 */
export const replyGuestbook = (messageId, replyContent) =>
	apiClient.post(`/guestbook/reply/${messageId}`, { reply_content: replyContent })

/** 删除留言 */
export const deleteGuestbook = (messageId) =>
	apiClient.post(`/guestbook/delete/${messageId}`)

/** 后台模拟提交一条测试留言 */
export const submitGuestbookTest = (data) =>
	apiClient.post('/guestbook/submit', data)
