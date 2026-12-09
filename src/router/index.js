import {
	createWebHistory,
	createRouter
} from 'vue-router'
import {
	verify
} from '../api/auth.js'
import {
	ElMessage
} from 'element-plus'

// 公共路由
export const constantRoutes = [{
		path: '/index',
		component: () => import('../../src/layout/Default.vue'),
		children: [{
			path: '',
			component: () => import('../../src/views/Home/Index.vue')
		}, ]
	},
	{
		path: '/',
		component: () => import('../../src/layout/Auth.vue'),
		children: [{
			path: '/login',
			component: () => import('../../src/views/Auth/Login.vue')
		}, ]
	}
]

const router = createRouter({
	history: createWebHistory(),
	routes: constantRoutes,
	scrollBehavior(to, from, savedPosition) {
		if (savedPosition) {
			return savedPosition
		}
		return {
			top: 0
		}
	},
})

/**
 * 全局路由守卫。
 * 没有 token 时只能停留在登录页。
 * 有 token 时先等校验完成，再决定放行或退回登录。
 */
router.beforeEach(async (to) => {
	const token = localStorage.getItem('token')
	const isLoginPage = to.path === '/login'

	if (!token) {
		return isLoginPage || '/login'
	}

	try {
		const result = await verify()
		if (result?.code === 200) {
			return true
		}

		ElMessage.error(result?.msg || '登录已失效')
		localStorage.removeItem('token')
	} catch (error) {
		ElMessage.error(error?.msg || error?.message || '登录校验失败')
	}

	return isLoginPage || '/login'
})

export default router