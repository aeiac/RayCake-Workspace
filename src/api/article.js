import apiClient from './admin'

/**
 * 后端文章状态常量（与 App\Models\Articles\Articlesr 保持一致）
 */
export const ARTICLE_STATUS = {
	TRASH: 0,      // 回收站
	DRAFT: 1,      // 草稿
	DEFAULT: 2,    // 默认
	PENDING: 3,    // 待发布
	PUBLISHED: 4,  // 已发布
	OFFLINE: 5,    // 已下线
	DISABLED: 6,   // 禁用
	SCHEDULED: 7,  // 定时发布
	FEATURED: 8,   // 精选
	PRIVATE: 9,    // 私密
	PROMOTED: 10,  // 推流文章
}

export const ARTICLE_STATUS_OPTIONS = [
	{ value: ARTICLE_STATUS.TRASH, label: '回收站', tagType: 'danger' },
	{ value: ARTICLE_STATUS.DRAFT, label: '草稿', tagType: 'info' },
	{ value: ARTICLE_STATUS.DEFAULT, label: '默认', tagType: 'info' },
	{ value: ARTICLE_STATUS.PENDING, label: '待发布', tagType: 'warning' },
	{ value: ARTICLE_STATUS.PUBLISHED, label: '已发布', tagType: 'success' },
	{ value: ARTICLE_STATUS.OFFLINE, label: '已下线', tagType: 'warning' },
	{ value: ARTICLE_STATUS.DISABLED, label: '禁用', tagType: 'danger' },
	{ value: ARTICLE_STATUS.SCHEDULED, label: '定时发布', tagType: 'primary' },
	{ value: ARTICLE_STATUS.FEATURED, label: '精选', tagType: 'success' },
	{ value: ARTICLE_STATUS.PRIVATE, label: '私密', tagType: 'warning' },
	{ value: ARTICLE_STATUS.PROMOTED, label: '推流文章', tagType: 'primary' },
]

export const getArticleStatusMeta = (status) => {
	const num = Number(status)
	return ARTICLE_STATUS_OPTIONS.find(item => item.value === num) || {
		value: num,
		label: `状态(${status ?? '-'})`,
		tagType: 'info',
	}
}

/**
 * 兼容解析后端分页返回结构（支持单层/双层 { code, data } 以及 data.info / data.articles_info / data.list）
 */
export const extractPaginateData = (payload) => {
	let current = payload
	// 兼容部分接口（如 /admin/article/list）返回双层 { code, msg, data } 嵌套
	for (let i = 0; i < 3; i++) {
		if (current && typeof current === 'object' && !Array.isArray(current) && 'code' in current && 'data' in current) {
			current = current.data
		} else {
			break
		}
	}

	if (!current) {
		return { data: [], total: 0, per_page: 10, current_page: 1, last_page: 1 }
	}
	if (Array.isArray(current.data)) {
		return {
			data: current.data,
			total: Number(current.total ?? current.data.length),
			per_page: Number(current.per_page ?? 10),
			current_page: Number(current.current_page ?? 1),
			last_page: Number(current.last_page ?? 1),
		}
	}
	const candidates = [
		current.info,
		current.articles_info,
		current.list,
		current.articles,
		current.article_info,
	]
	for (const candidate of candidates) {
		if (candidate && Array.isArray(candidate.data)) {
			return {
				data: candidate.data,
				total: Number(candidate.total ?? candidate.data.length),
				per_page: Number(candidate.per_page ?? 10),
				current_page: Number(candidate.current_page ?? 1),
				last_page: Number(candidate.last_page ?? 1),
			}
		}
	}
	if (Array.isArray(current)) {
		return { data: current, total: current.length, per_page: current.length || 10, current_page: 1, last_page: 1 }
	}
	return { data: [], total: 0, per_page: 10, current_page: 1, last_page: 1 }
}

// =======================
// 文章管理接口
// =======================

/** 获取文章列表 */
export const getArticleList = (params = {}) =>
	apiClient.get('/article/list', { params })

/** 获取近一年文章更新记录热力图数据 */
export const getArticleHeatmap = () =>
	apiClient.get('/article/heatmap')

/** 获取文章详情（含所属一级/二级分类与标签） */
export const getArticleDetail = (articleId) =>
	apiClient.get(`/article/detail/${articleId}`)

/** 新增文章 */
export const addArticle = (data) =>
	apiClient.post('/article/add', data)

/** 编辑/操作文章（修改内容、分类、标签、状态、排序、软删除等） */
export const updateArticle = (articleId, data) =>
	apiClient.post(`/article/put/${articleId}`, data)

/** 单独同步文章标签 */
export const syncArticleTags = (articleId, tagIds) =>
	apiClient.post(`/article/tags/${articleId}`, { tag_ids: tagIds })

/** 文章点赞 / 取消点赞 */
export const toggleArticleLike = (articleId) =>
	apiClient.post(`/article/like/${articleId}`)

// =======================
// 文章分类接口（一级 / 二级）
// =======================

/** 获取分类分页列表 */
export const getArticleTypeList = (params = {}) =>
	apiClient.get('/article/type/list', { params })

/** 获取一级 -> 二级分类树 */
export const getArticleTypeTree = (params = {}) =>
	apiClient.get('/article/type/tree', { params })

/** 新增一级/二级分类 */
export const addArticleType = (data) =>
	apiClient.post('/article/type/add', data)

/** 编辑分类 */
export const updateArticleType = (typeId, data) =>
	apiClient.post(`/article/type/put/${typeId}`, data)

/** 删除分类 */
export const deleteArticleType = (typeId) =>
	apiClient.post(`/article/type/delete/${typeId}`)

// =======================
// 文章标签接口
// =======================

/** 获取标签分页列表 */
export const getArticleTagList = (params = {}) =>
	apiClient.get('/article/tag/list', { params })

/** 获取所有启用标签（供文章编辑页多选） */
export const getAllActiveTags = () =>
	apiClient.get('/article/tag/all')

/** 新增标签 */
export const addArticleTag = (data) =>
	apiClient.post('/article/tag/add', data)

/** 编辑标签 */
export const updateArticleTag = (tagId, data) =>
	apiClient.post(`/article/tag/put/${tagId}`, data)

/** 删除标签 */
export const deleteArticleTag = (tagId) =>
	apiClient.post(`/article/tag/delete/${tagId}`)
