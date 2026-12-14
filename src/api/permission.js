import apiClient from './admin'

/** ===== 管理员账户 ===== */
export const getAdminList = (params = {}) =>
  apiClient.get('/permission/admins', { params })

export const saveAdmin = (data) =>
  apiClient.post('/permission/admin/save', data)

export const toggleAdminStatus = (userId, status) =>
  apiClient.post(`/permission/admin/status/${userId}`, { status })

export const assignAdminRoles = (userId, roleIds) =>
  apiClient.post(`/permission/admin/assign-roles/${userId}`, { role_ids: roleIds })

export const deleteAdmin = (userId) =>
  apiClient.post(`/permission/admin/delete/${userId}`)

/** ===== 角色管理 ===== */
export const getRoleList = (params = {}) =>
  apiClient.get('/permission/roles', { params })

export const saveRole = (data) =>
  apiClient.post('/permission/role/save', data)

export const deleteRole = (roleId) =>
  apiClient.post(`/permission/role/delete/${roleId}`)

export const assignRolePermissions = (roleId, permissionIds) =>
  apiClient.post(`/permission/role/assign-permissions/${roleId}`, {
    permission_ids: permissionIds,
  })

/** ===== 权限节点 ===== */
export const getPermissionList = (params = {}) =>
  apiClient.get('/permission/list', { params })

export const getPermissionTree = () =>
  apiClient.get('/permission/tree')

export const savePermission = (data) =>
  apiClient.post('/permission/save', data)

export const deletePermission = (permissionId) =>
  apiClient.post(`/permission/delete/${permissionId}`)

/** 一键扫描后端路由并同步权限节点 */
export const syncRoutePermissions = () =>
  apiClient.get('/utils/generate/permission')
