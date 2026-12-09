import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL

if (!baseURL) {
	throw new Error('缺少环境变量 VITE_API_BASE_URL，请在项目根目录的 .env 中配置')
}

const apiClient = axios.create({
	baseURL,
	timeout: 15000,
	headers: {
		'Content-Type': 'application/json'
	}
})

apiClient.interceptors.request.use(config => {
	const token = localStorage.getItem('token')
	if (token) {
		config.headers.Authorization = `Bearer ${token}`
	}
	return config
}, error => Promise.reject(error))

apiClient.interceptors.response.use(
	response => {
		const data = response.data
		if (data?.code === 401) {
			localStorage.removeItem('token')
			if (window.location.pathname !== '/login') {
				window.location.href = '/login'
			}
		}
		return data
	},
	error => {
		console.error('请求错误:', error)
		if (error.response?.status === 401) {
			localStorage.removeItem('token')
			if (window.location.pathname !== '/login') {
				window.location.href = '/login'
			}
		}
		return Promise.reject(error.response?.data || {
			msg: '网络请求失败，请检查接口服务是否启动',
			message: '请求失败'
		})
	}
)

export default apiClient
