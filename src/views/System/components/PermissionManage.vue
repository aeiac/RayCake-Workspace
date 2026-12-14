<template>
  <div class="mac-page perm-page">
    <!-- 顶部模块分段导航 -->
    <div class="mac-toolbar-card perm-top-tabs">
      <el-radio-group v-model="activeTab" size="default">
        <el-radio-button value="admins">管理员账户</el-radio-button>
        <el-radio-button value="roles">角色管理</el-radio-button>
        <el-radio-button value="permissions">权限节点</el-radio-button>
      </el-radio-group>

      <div class="perm-top-right">
        <span class="perm-top-tip">
          RBAC 权限控制 · 支持新增账户、有效期限制、角色分配与路由权限树
        </span>
        <el-button
          type="primary"
          plain
          size="small"
          :loading="syncingPerms"
          @click="handleSyncRoutePermissions"
        >
          一键生成权限
        </el-button>
      </div>
    </div>

    <!-- ==================== Tab 1：管理员账户 ==================== -->
    <template v-if="activeTab === 'admins'">
      <div class="mac-toolbar-card perm-filter-bar">
        <el-input
          v-model="adminFilters.name"
          placeholder="搜索账户名"
          clearable
          style="width: 180px"
          @keyup.enter="fetchAdmins(1)"
        />
        <el-input
          v-model="adminFilters.nickname"
          placeholder="搜索昵称"
          clearable
          style="width: 180px"
          @keyup.enter="fetchAdmins(1)"
        />
        <el-select v-model="adminFilters.status" placeholder="全部状态" clearable style="width: 130px">
          <el-option label="已启用" :value="1" />
          <el-option label="已禁用" :value="0" />
        </el-select>
        <el-button type="primary" @click="fetchAdmins(1)">查询</el-button>
        <el-button @click="resetAdminFilters">重置</el-button>
        <div style="flex: 1"></div>
        <el-button type="primary" @click="openAdminDialog()">+ 新增账户</el-button>
      </div>

      <el-table :data="adminList" v-loading="adminLoading" style="width: 100%">
        <el-table-column prop="id" label="ID" width="66" />
        <el-table-column prop="name" label="账户名" min-width="120" />
        <el-table-column prop="nickname" label="昵称" min-width="110" />
        <el-table-column label="已分配角色" min-width="170">
          <template #default="{ row }">
            <div class="role-tag-wrap">
              <el-tag
                v-for="ur in row.user_roles || []"
                :key="ur.id"
                size="small"
                :type="ur.role_id === 1 ? 'warning' : 'primary'"
              >
                {{ ur.role_detail?.role_name || `角色#${ur.role_id}` }}
              </el-tag>
              <span v-if="!(row.user_roles || []).length" class="muted-text">未分配</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="账户有效期" min-width="180">
          <template #default="{ row }">
            <template v-if="row.id === 1 || !row.expires_at">
              <el-tag size="small" type="success" effect="plain">永久有效</el-tag>
            </template>
            <template v-else>
              <div class="expire-cell">
                <span>{{ formatDateTime(row.expires_at) }}</span>
                <el-tag v-if="isExpired(row.expires_at)" size="small" type="danger">已过期</el-tag>
                <el-tag v-else size="small" type="info" effect="plain">有效期内</el-tag>
              </div>
            </template>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-switch
              :model-value="Number(row.status) === 1"
              :disabled="row.id === 1"
              @change="(val) => handleToggleAdminStatus(row, val)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="last_login_ip" label="最近登录 IP" width="130">
          <template #default="{ row }">{{ row.last_login_ip || '-' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="210" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openAdminDialog(row)">
              编辑/续期
            </el-button>
            <el-button link type="primary" size="small" @click="openAssignRolesDialog(row)">
              分配角色
            </el-button>
            <el-button
              v-if="row.id !== 1"
              link
              type="danger"
              size="small"
              @click="handleDeleteAdmin(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="mac-pagination">
        <el-pagination
          background
          layout="total, prev, pager, next"
          :total="adminPagination.total"
          :page-size="adminPagination.per_page"
          :current-page="adminPagination.page"
          @current-change="(p) => fetchAdmins(p)"
        />
      </div>
    </template>

    <!-- ==================== Tab 2：角色管理 ==================== -->
    <template v-else-if="activeTab === 'roles'">
      <div class="mac-toolbar-card perm-filter-bar">
        <el-input
          v-model="roleFilters.role_name"
          placeholder="搜索角色名称"
          clearable
          style="width: 200px"
          @keyup.enter="fetchRoles(1)"
        />
        <el-select v-model="roleFilters.status" placeholder="全部状态" clearable style="width: 130px">
          <el-option label="使用中" value="active" />
          <el-option label="已禁用" value="inactive" />
        </el-select>
        <el-button type="primary" @click="fetchRoles(1)">查询</el-button>
        <div style="flex: 1"></div>
        <el-button type="primary" @click="openRoleDialog()">+ 新增角色</el-button>
      </div>

      <el-table :data="roleList" v-loading="roleLoading" style="width: 100%">
        <el-table-column prop="id" label="ID" width="66" />
        <el-table-column prop="code" label="角色码" width="90" />
        <el-table-column prop="role_name" label="角色名称" min-width="140" />
        <el-table-column prop="remark" label="备注说明" min-width="180">
          <template #default="{ row }">{{ row.remark || '-' }}</template>
        </el-table-column>
        <el-table-column label="已授权节点" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.id === 1" size="small" type="warning">全部权限</el-tag>
            <el-tag v-else size="small" type="info">{{ row.permission_count || 0 }} 项</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="95">
          <template #default="{ row }">
            <el-tag size="small" :type="row.status === 'active' ? 'success' : 'info'">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="210" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.id !== 1"
              link
              type="primary"
              size="small"
              @click="openAssignPermsDialog(row)"
            >
              分配权限
            </el-button>
            <el-button link type="primary" size="small" @click="openRoleDialog(row)">
              编辑
            </el-button>
            <el-button
              v-if="row.id !== 1 && Number(row.fixed) !== 1"
              link
              type="danger"
              size="small"
              @click="handleDeleteRole(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="mac-pagination">
        <el-pagination
          background
          layout="total, prev, pager, next"
          :total="rolePagination.total"
          :page-size="rolePagination.per_page"
          :current-page="rolePagination.page"
          @current-change="(p) => fetchRoles(p)"
        />
      </div>
    </template>

    <!-- ==================== Tab 3：权限节点（树状结构） ==================== -->
    <template v-else-if="activeTab === 'permissions'">
      <div class="mac-toolbar-card perm-filter-bar">
        <el-input
          v-model="permFilters.content"
          placeholder="搜索权限名称或路由路径"
          clearable
          style="width: 230px"
        />
        <el-select v-model="permFilters.status" placeholder="全部状态" clearable style="width: 130px">
          <el-option label="启用" value="active" />
          <el-option label="禁用" value="inactive" />
        </el-select>
        <el-button @click="toggleExpandAllPerms">
          {{ permExpandAll ? '全部折叠' : '全部展开' }}
        </el-button>
        <div style="flex: 1"></div>
        <el-button :loading="syncingPerms" @click="handleSyncRoutePermissions">
          一键生成权限
        </el-button>
        <el-button type="primary" @click="openPermDialog()">+ 新增顶级权限</el-button>
      </div>

      <el-table
        :key="permTableKey"
        :data="filteredPermTree"
        v-loading="permLoading"
        row-key="id"
        :default-expand-all="permExpandAll"
        :tree-props="{ children: 'children' }"
        style="width: 100%"
      >
        <el-table-column prop="name" label="权限名称（层级结构）" min-width="220">
          <template #default="{ row }">
            <span class="perm-tree-name">{{ row.name }}</span>
            <span v-if="row.children?.length" class="perm-child-count">
              ({{ row.children.length }})
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="权限内容 / 接口路由" min-width="230">
          <template #default="{ row }">
            <code class="perm-code-pill">{{ row.content }}</code>
          </template>
        </el-table-column>
        <el-table-column prop="code" label="权限码" width="110" />
        <el-table-column label="状态" width="85">
          <template #default="{ row }">
            <el-tag size="small" :type="row.status === 'active' ? 'success' : 'info'">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="195" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openPermDialog(null, row)">
              + 子权限
            </el-button>
            <el-button link type="primary" size="small" @click="openPermDialog(row)">
              编辑
            </el-button>
            <el-button link type="danger" size="small" @click="handleDeletePerm(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </template>

    <!-- ==================== 弹窗 1：新增 / 编辑管理员账户（含有效期限制） ==================== -->
    <el-dialog
      v-model="adminDialogVisible"
      :title="adminForm.id ? '编辑账户 / 有效期设置' : '新增管理员账户'"
      width="500px"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="92px">
        <el-form-item label="登录账户" required>
          <el-input
            v-model="adminForm.name"
            placeholder="3~48位字母/数字"
            :disabled="adminForm.id === 1"
            maxlength="48"
          />
        </el-form-item>
        <el-form-item :label="adminForm.id ? '重置密码' : '登录密码'" :required="!adminForm.id">
          <el-input
            v-model="adminForm.password"
            type="password"
            show-password
            :placeholder="adminForm.id ? '留空表示不修改密码' : '6~32位登录密码'"
            maxlength="32"
          />
        </el-form-item>
        <el-form-item label="显示昵称">
          <el-input v-model="adminForm.nickname" placeholder="例如：内容编辑 / 运营专员" maxlength="48" />
        </el-form-item>
        <el-form-item label="分配角色">
          <el-select
            v-model="adminForm.role_ids"
            multiple
            placeholder="选择该账户所属角色"
            style="width: 100%"
          >
            <el-option
              v-for="r in allRoles"
              :key="r.id"
              :label="r.role_name"
              :value="r.id"
            />
          </el-select>
        </el-form-item>

        <!-- 账户有效期限制 -->
        <el-form-item v-if="adminForm.id !== 1" label="有效期限制">
          <div class="expire-setting-wrap">
            <el-radio-group v-model="adminForm.expireMode" size="small">
              <el-radio-button value="forever">永久有效</el-radio-button>
              <el-radio-button value="limited">指定有效期</el-radio-button>
            </el-radio-group>

            <template v-if="adminForm.expireMode === 'limited'">
              <div class="quick-expire-btns">
                <el-button size="small" plain @click="applyQuickExpire(7)">7 天</el-button>
                <el-button size="small" plain @click="applyQuickExpire(30)">30 天</el-button>
                <el-button size="small" plain @click="applyQuickExpire(90)">90 天</el-button>
                <el-button size="small" plain @click="applyQuickExpire(365)">1 年</el-button>
              </div>
              <el-date-picker
                v-model="adminForm.expires_at"
                type="datetime"
                value-format="YYYY-MM-DD HH:mm:ss"
                placeholder="选择到期时间，到期后自动禁止登录"
                style="width: 100%"
              />
            </template>
          </div>
        </el-form-item>

        <el-form-item label="邮箱">
          <el-input v-model="adminForm.email" placeholder="可选" maxlength="120" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="adminForm.phone" placeholder="可选" maxlength="15" />
        </el-form-item>
        <el-form-item v-if="adminForm.id !== 1" label="启用状态">
          <el-switch v-model="adminForm.statusBool" active-text="启用" inactive-text="禁用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adminDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitAdminForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- ==================== 弹窗 2：快捷分配管理员角色 ==================== -->
    <el-dialog
      v-model="assignRolesVisible"
      :title="`分配角色 - ${assignRoleTarget?.name || ''}`"
      width="420px"
      append-to-body
      destroy-on-close
    >
      <el-checkbox-group v-model="assignRoleIds" class="role-checkbox-list">
        <el-checkbox v-for="r in allRoles" :key="r.id" :value="r.id">
          <span class="role-ck-name">{{ r.role_name }}</span>
          <span v-if="r.remark" class="role-ck-remark">（{{ r.remark }}）</span>
        </el-checkbox>
      </el-checkbox-group>
      <template #footer>
        <el-button @click="assignRolesVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitAssignRoles">保存角色</el-button>
      </template>
    </el-dialog>

    <!-- ==================== 弹窗 3：新增 / 编辑角色 ==================== -->
    <el-dialog
      v-model="roleDialogVisible"
      :title="roleForm.id ? '编辑角色' : '新增角色'"
      width="440px"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="86px">
        <el-form-item label="角色名称" required>
          <el-input v-model="roleForm.role_name" placeholder="例如：内容编辑 / 审核员" maxlength="50" />
        </el-form-item>
        <el-form-item label="角色码">
          <el-input-number v-model="roleForm.code" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注说明">
          <el-input v-model="roleForm.remark" type="textarea" :rows="2" maxlength="200" />
        </el-form-item>
        <el-form-item v-if="roleForm.id !== 1" label="状态">
          <el-radio-group v-model="roleForm.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitRoleForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- ==================== 弹窗 4：角色分配权限树 ==================== -->
    <el-dialog
      v-model="assignPermsVisible"
      :title="`分配权限 - ${assignPermTarget?.role_name || ''}`"
      width="520px"
      append-to-body
      destroy-on-close
    >
      <div class="perm-tree-toolbar">
        <el-button size="small" @click="checkAllPerms(true)">全选</el-button>
        <el-button size="small" @click="checkAllPerms(false)">清空</el-button>
      </div>
      <div class="perm-tree-box" v-loading="permTreeLoading">
        <el-tree
          ref="permTreeRef"
          :data="permTreeData"
          node-key="id"
          show-checkbox
          default-expand-all
          :props="{ label: 'name', children: 'children' }"
        >
          <template #default="{ data }">
            <span class="tree-node-row">
              <span>{{ data.name }}</span>
              <code class="tree-node-path">{{ data.content }}</code>
            </span>
          </template>
        </el-tree>
        <el-empty v-if="!permTreeData.length && !permTreeLoading" description="暂无权限节点，请先在「权限节点」页同步路由权限" />
      </div>
      <template #footer>
        <el-button @click="assignPermsVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitAssignPerms">保存权限</el-button>
      </template>
    </el-dialog>

    <!-- ==================== 弹窗 5：新增 / 编辑权限节点 ==================== -->
    <el-dialog
      v-model="permDialogVisible"
      :title="permForm.id ? '编辑权限节点' : '新增权限节点'"
      width="460px"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="92px">
        <el-form-item label="权限名称" required>
          <el-input v-model="permForm.name" placeholder="例如：文章列表查询" maxlength="100" />
        </el-form-item>
        <el-form-item label="路由/内容" required>
          <el-input v-model="permForm.content" placeholder="例如：admin/article/list" maxlength="200" />
        </el-form-item>
        <el-form-item label="权限码">
          <el-input v-model="permForm.code" placeholder="留空自动生成（最多9位）" maxlength="9" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="permForm.remark" placeholder="可选" maxlength="200" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="permForm.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="permDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitPermForm">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getAdminList,
  saveAdmin,
  toggleAdminStatus,
  assignAdminRoles,
  deleteAdmin,
  getRoleList,
  saveRole,
  deleteRole,
  assignRolePermissions,
  getPermissionList,
  getPermissionTree,
  savePermission,
  deletePermission,
  syncRoutePermissions,
} from '../../../api/permission'

const activeTab = ref('admins')
const submitting = ref(false)

// ===== 管理员状态 =====
const adminLoading = ref(false)
const adminList = ref([])
const adminFilters = reactive({ name: '', nickname: '', status: '' })
const adminPagination = reactive({ page: 1, per_page: 10, total: 0 })

const adminDialogVisible = ref(false)
const adminForm = reactive({
  id: 0,
  name: '',
  password: '',
  nickname: '',
  phone: '',
  email: '',
  role_ids: [],
  expireMode: 'forever',
  expires_at: '',
  statusBool: true,
})

const assignRolesVisible = ref(false)
const assignRoleTarget = ref(null)
const assignRoleIds = ref([])

// ===== 角色状态 =====
const roleLoading = ref(false)
const roleList = ref([])
const allRoles = ref([])
const roleFilters = reactive({ role_name: '', status: '' })
const rolePagination = reactive({ page: 1, per_page: 15, total: 0 })

const roleDialogVisible = ref(false)
const roleForm = reactive({
  id: 0,
  role_name: '',
  code: 10,
  remark: '',
  status: 'active',
})

const assignPermsVisible = ref(false)
const assignPermTarget = ref(null)
const permTreeLoading = ref(false)
const permTreeData = ref([])
const permTreeRef = ref(null)

// ===== 权限节点状态（树状） =====
const permLoading = ref(false)
const syncingPerms = ref(false)
const permList = ref([])
const permExpandAll = ref(true)
const permTableKey = ref(0)
const permFilters = reactive({ content: '', status: '' })

function filterTreeNodes(nodes, kw, status) {
  const result = []
  for (const node of nodes || []) {
    const filteredChildren = filterTreeNodes(node.children || [], kw, status)
    const matchKw =
      !kw ||
      String(node.name || '').toLowerCase().includes(kw) ||
      String(node.content || '').toLowerCase().includes(kw) ||
      String(node.code || '').toLowerCase().includes(kw)
    const matchStatus = !status || node.status === status
    if ((matchKw && matchStatus) || filteredChildren.length > 0) {
      result.push({ ...node, children: filteredChildren })
    }
  }
  return result
}

const filteredPermTree = computed(() => {
  const kw = permFilters.content.trim().toLowerCase()
  const st = permFilters.status || ''
  if (!kw && !st) return permList.value
  return filterTreeNodes(permList.value, kw, st)
})

function toggleExpandAllPerms() {
  permExpandAll.value = !permExpandAll.value
  permTableKey.value += 1
}

const permDialogVisible = ref(false)
const permForm = reactive({
  id: 0,
  f_id: 0,
  name: '',
  content: '',
  code: '',
  remark: '',
  status: 'active',
})

function formatDateTime(val) {
  if (!val) return '-'
  return String(val).replace('T', ' ').slice(0, 19)
}

function isExpired(val) {
  if (!val) return false
  const ts = new Date(String(val).replace(' ', 'T')).getTime()
  return Number.isFinite(ts) && ts < Date.now()
}

function applyQuickExpire(days) {
  const d = new Date(Date.now() + days * 24 * 3600 * 1000)
  const pad = (n) => String(n).padStart(2, '0')
  adminForm.expires_at = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

// ===== 加载数据 =====
async function fetchAdmins(page = adminPagination.page) {
  adminLoading.value = true
  adminPagination.page = page
  try {
    const params = { page, per_page: adminPagination.per_page }
    if (adminFilters.name) params.name = adminFilters.name
    if (adminFilters.nickname) params.nickname = adminFilters.nickname
    if (adminFilters.status !== '' && adminFilters.status !== null && adminFilters.status !== undefined) {
      params.status = adminFilters.status
    }
    const res = await getAdminList(params)
    const info = res?.data?.admin_user_info || {}
    adminList.value = info.data || []
    adminPagination.total = info.total || 0
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '获取管理员列表失败')
  } finally {
    adminLoading.value = false
  }
}

function resetAdminFilters() {
  adminFilters.name = ''
  adminFilters.nickname = ''
  adminFilters.status = ''
  fetchAdmins(1)
}

async function fetchRoles(page = rolePagination.page) {
  roleLoading.value = true
  rolePagination.page = page
  try {
    const params = { page, per_page: rolePagination.per_page }
    if (roleFilters.role_name) params.role_name = roleFilters.role_name
    if (roleFilters.status) params.status = roleFilters.status
    const res = await getRoleList(params)
    const info = res?.data?.info || {}
    roleList.value = info.data || []
    rolePagination.total = info.total || 0
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '获取角色列表失败')
  } finally {
    roleLoading.value = false
  }
}

async function loadAllRoles() {
  try {
    const res = await getRoleList({ page: 1, per_page: 100 })
    allRoles.value = res?.data?.info?.data || []
  } catch {
    // 忽略
  }
}

async function fetchPermissions() {
  permLoading.value = true
  try {
    const res = await getPermissionTree()
    permList.value = res?.data || []
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '获取权限树失败')
  } finally {
    permLoading.value = false
  }
}

// ===== 管理员操作 =====
function openAdminDialog(row = null) {
  loadAllRoles()
  if (row) {
    adminForm.id = row.id
    adminForm.name = row.name || ''
    adminForm.password = ''
    adminForm.nickname = row.nickname || ''
    adminForm.phone = row.phone || ''
    adminForm.email = row.email || ''
    adminForm.role_ids = Array.isArray(row.role_ids)
      ? [...row.role_ids]
      : (row.user_roles || []).map((r) => Number(r.role_id))
    adminForm.expireMode = row.expires_at ? 'limited' : 'forever'
    adminForm.expires_at = row.expires_at ? formatDateTime(row.expires_at) : ''
    adminForm.statusBool = Number(row.status) === 1
  } else {
    adminForm.id = 0
    adminForm.name = ''
    adminForm.password = ''
    adminForm.nickname = ''
    adminForm.phone = ''
    adminForm.email = ''
    adminForm.role_ids = []
    adminForm.expireMode = 'forever'
    adminForm.expires_at = ''
    adminForm.statusBool = true
  }
  adminDialogVisible.value = true
}

async function submitAdminForm() {
  if (!adminForm.name.trim()) {
    ElMessage.warning('请输入登录账户名')
    return
  }
  if (!adminForm.id && adminForm.password.length < 6) {
    ElMessage.warning('登录密码至少需要 6 位')
    return
  }
  if (adminForm.expireMode === 'limited' && !adminForm.expires_at) {
    ElMessage.warning('请选择有效期截止时间，或切换为永久有效')
    return
  }

  submitting.value = true
  try {
    const payload = {
      name: adminForm.name.trim(),
      nickname: adminForm.nickname.trim(),
      phone: adminForm.phone.trim() || null,
      email: adminForm.email.trim() || null,
      status: adminForm.statusBool ? 1 : 0,
      expires_at: adminForm.expireMode === 'limited' ? adminForm.expires_at : null,
      role_ids: adminForm.role_ids,
    }
    if (adminForm.id) payload.id = adminForm.id
    if (adminForm.password) payload.password = adminForm.password

    const res = await saveAdmin(payload)
    if (res?.code === 200) {
      ElMessage.success(res?.msg || '保存成功')
      adminDialogVisible.value = false
      fetchAdmins()
    } else {
      ElMessage.error(res?.msg || '保存失败')
    }
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

async function handleToggleAdminStatus(row, val) {
  try {
    const res = await toggleAdminStatus(row.id, val ? 1 : 0)
    if (res?.code === 200) {
      row.status = val ? 1 : 0
      ElMessage.success(val ? '已启用账户' : '已禁用账户')
    } else {
      ElMessage.error(res?.msg || '操作失败')
    }
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '操作失败')
  }
}

function openAssignRolesDialog(row) {
  loadAllRoles()
  assignRoleTarget.value = row
  assignRoleIds.value = Array.isArray(row.role_ids)
    ? [...row.role_ids]
    : (row.user_roles || []).map((r) => Number(r.role_id))
  assignRolesVisible.value = true
}

async function submitAssignRoles() {
  if (!assignRoleTarget.value) return
  submitting.value = true
  try {
    const res = await assignAdminRoles(assignRoleTarget.value.id, assignRoleIds.value)
    if (res?.code === 200) {
      ElMessage.success('角色分配成功')
      assignRolesVisible.value = false
      fetchAdmins()
    } else {
      ElMessage.error(res?.msg || '分配失败')
    }
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '分配失败')
  } finally {
    submitting.value = false
  }
}

async function handleDeleteAdmin(row) {
  try {
    await ElMessageBox.confirm(`确定删除管理员账户「${row.name}」吗？`, '删除账户', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    const res = await deleteAdmin(row.id)
    if (res?.code === 200) {
      ElMessage.success('已删除账户')
      fetchAdmins()
    } else {
      ElMessage.error(res?.msg || '删除失败')
    }
  } catch {
    // 取消
  }
}

// ===== 角色操作 =====
function openRoleDialog(row = null) {
  if (row) {
    roleForm.id = row.id
    roleForm.role_name = row.role_name
    roleForm.code = Number(row.code || 0)
    roleForm.remark = row.remark || ''
    roleForm.status = row.status || 'active'
  } else {
    roleForm.id = 0
    roleForm.role_name = ''
    roleForm.code = 10
    roleForm.remark = ''
    roleForm.status = 'active'
  }
  roleDialogVisible.value = true
}

async function submitRoleForm() {
  if (!roleForm.role_name.trim()) {
    ElMessage.warning('请输入角色名称')
    return
  }
  submitting.value = true
  try {
    const payload = {
      role_name: roleForm.role_name.trim(),
      code: roleForm.code,
      remark: roleForm.remark.trim(),
      status: roleForm.status,
    }
    if (roleForm.id) payload.id = roleForm.id
    const res = await saveRole(payload)
    if (res?.code === 200) {
      ElMessage.success(res?.msg || '保存成功')
      roleDialogVisible.value = false
      fetchRoles()
      loadAllRoles()
    } else {
      ElMessage.error(res?.msg || '保存失败')
    }
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

async function handleDeleteRole(row) {
  try {
    await ElMessageBox.confirm(`确定删除角色「${row.role_name}」吗？`, '删除角色', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    const res = await deleteRole(row.id)
    if (res?.code === 200) {
      ElMessage.success('角色已删除')
      fetchRoles()
      loadAllRoles()
    } else {
      ElMessage.error(res?.msg || '删除失败')
    }
  } catch {
    // 取消
  }
}

async function openAssignPermsDialog(role) {
  assignPermTarget.value = role
  assignPermsVisible.value = true
  permTreeLoading.value = true
  try {
    const res = await getPermissionTree()
    permTreeData.value = res?.data || []
    await nextTick()
    permTreeRef.value?.setCheckedKeys(role.permission_ids || [])
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '加载权限树失败')
  } finally {
    permTreeLoading.value = false
  }
}

function collectAllTreeIds(nodes, out = []) {
  for (const n of nodes || []) {
    out.push(n.id)
    if (n.children?.length) collectAllTreeIds(n.children, out)
  }
  return out
}

function checkAllPerms(flag) {
  if (!permTreeRef.value) return
  permTreeRef.value.setCheckedKeys(flag ? collectAllTreeIds(permTreeData.value) : [])
}

async function submitAssignPerms() {
  if (!assignPermTarget.value || !permTreeRef.value) return
  const checked = permTreeRef.value.getCheckedKeys()
  const halfChecked = permTreeRef.value.getHalfCheckedKeys()
  const allIds = Array.from(new Set([...checked, ...halfChecked]))

  submitting.value = true
  try {
    const res = await assignRolePermissions(assignPermTarget.value.id, allIds)
    if (res?.code === 200) {
      ElMessage.success('角色权限已保存')
      assignPermsVisible.value = false
      fetchRoles()
    } else {
      ElMessage.error(res?.msg || '保存失败')
    }
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

// ===== 权限节点操作 =====
function openPermDialog(row = null, parentRow = null) {
  if (row) {
    permForm.id = row.id
    permForm.f_id = row.f_id || 0
    permForm.name = row.name || ''
    permForm.content = row.content || ''
    permForm.code = row.code || ''
    permForm.remark = row.remark || ''
    permForm.status = row.status || 'active'
  } else {
    permForm.id = 0
    permForm.f_id = parentRow ? parentRow.id : 0
    permForm.name = ''
    permForm.content = parentRow?.content ? `${parentRow.content}/` : ''
    permForm.code = ''
    permForm.remark = ''
    permForm.status = 'active'
  }
  permDialogVisible.value = true
}

async function submitPermForm() {
  if (!permForm.name.trim() || !permForm.content.trim()) {
    ElMessage.warning('请填写权限名称与路由/内容')
    return
  }
  submitting.value = true
  try {
    const payload = {
      name: permForm.name.trim(),
      content: permForm.content.trim(),
      code: permForm.code.trim(),
      remark: permForm.remark.trim(),
      status: permForm.status,
    }
    if (permForm.id) payload.id = permForm.id
    if (permForm.f_id) payload.f_id = permForm.f_id

    const res = await savePermission(payload)
    if (res?.code === 200) {
      ElMessage.success(res?.msg || '保存成功')
      permDialogVisible.value = false
      fetchPermissions()
    } else {
      ElMessage.error(res?.msg || '保存失败')
    }
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

async function handleDeletePerm(row) {
  try {
    await ElMessageBox.confirm(`确定删除权限节点「${row.name}」吗？`, '删除权限', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    const res = await deletePermission(row.id)
    if (res?.code === 200) {
      ElMessage.success('已删除权限节点')
      fetchPermissions()
    } else {
      ElMessage.error(res?.msg || '删除失败')
    }
  } catch {
    // 取消
  }
}

async function handleSyncRoutePermissions() {
  syncingPerms.value = true
  try {
    const res = await syncRoutePermissions()
    if (res?.code === 200) {
      const count = Number(res?.data?.count ?? 0)
      if (count > 0) {
        ElMessage.success(`一键生成完成：新增 ${count} 条权限节点`)
      } else {
        ElMessage.info(res?.data?.msg || '当前所有路由权限均已生成，无新增项')
      }
      fetchPermissions(1)
      if (assignPermsVisible.value) {
        const treeRes = await getPermissionTree()
        permTreeData.value = treeRes?.data || []
      }
    } else {
      ElMessage.error(res?.msg || '一键生成权限失败')
    }
  } catch (e) {
    ElMessage.error(e?.msg || e?.message || '一键生成权限失败')
  } finally {
    syncingPerms.value = false
  }
}

watch(activeTab, (tab) => {
  if (tab === 'admins') fetchAdmins(1)
  else if (tab === 'roles') fetchRoles(1)
  else if (tab === 'permissions') fetchPermissions(1)
})

onMounted(() => {
  fetchAdmins(1)
  loadAllRoles()
})
</script>

<style scoped>
.perm-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.perm-top-tabs {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.perm-top-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.perm-top-tip {
  font-size: 12px;
  color: var(--mac-text-secondary);
}

.perm-filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.role-tag-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.muted-text {
  font-size: 12px;
  color: var(--mac-text-secondary);
}

.expire-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 12.5px;
}

.expire-setting-wrap {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quick-expire-btns {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.role-checkbox-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.role-ck-name {
  font-weight: 600;
}

.role-ck-remark {
  font-size: 12px;
  color: var(--mac-text-secondary);
}

.perm-code-pill {
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(0, 122, 255, 0.08);
  color: #0066d6;
  font-size: 12px;
}

.perm-tree-name {
  font-weight: 600;
}

.perm-child-count {
  margin-left: 5px;
  font-size: 11.5px;
  color: var(--mac-text-secondary);
}

.perm-tree-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.perm-tree-box {
  max-height: 380px;
  overflow-y: auto;
  border: 1px solid var(--mac-divider);
  border-radius: 10px;
  padding: 10px;
}

.tree-node-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.tree-node-path {
  font-size: 11.5px;
  color: var(--mac-text-secondary);
}
</style>
