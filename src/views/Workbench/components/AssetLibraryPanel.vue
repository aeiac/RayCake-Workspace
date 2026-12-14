<template>
  <div class="asset-panel" @click="closeContextMenu">
    <!-- 顶部标题与主操作 -->
    <div class="asset-header">
      <div class="asset-header-left">
        <div class="asset-breadcrumb-top">
          <span>{{ activeProject ? activeProject.name : '全部项目' }}</span>
          <span class="crumb-sep">/</span>
          <span>{{ currentDirFolders.length }} 个文件夹 · {{ currentDirFiles.length }} 个文件</span>
        </div>
        <h2 class="asset-title">项目资源库</h2>
      </div>
      <div class="asset-header-actions">
        <el-button @click="openFolderDialog()">+ 新建文件夹</el-button>
        <el-button @click="openAddDialog('link')">+ 添加链接/资料</el-button>
        <button type="button" class="asset-primary-btn" @click="openAddDialog('upload')">
          + 上传文件
        </button>
      </div>
    </div>

    <!-- 顶部：根据「项目工作流」自动生成的项目文件夹栏 -->
    <div class="folder-strip">
      <div
        class="folder-card"
        :class="{ active: activeProjectId === 'all' }"
        @click="selectProject('all')"
      >
        <div class="folder-tab"><span class="folder-tab-badge">汇总</span></div>
        <div class="folder-body">
          <div class="folder-icon-wrap">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <div class="folder-info">
            <div class="folder-name">全部项目</div>
            <div class="folder-meta">{{ items.length }} 个文件 · {{ workflows.length }} 个项目</div>
          </div>
          <span class="folder-arrow">›</span>
        </div>
      </div>

      <div
        v-for="proj in workflows"
        :key="proj.id"
        class="folder-card"
        :class="{ active: activeProjectId === proj.id }"
        @click="selectProject(proj.id)"
      >
        <div class="folder-tab"><span class="folder-tab-badge">项目</span></div>
        <div class="folder-body">
          <div class="folder-icon-wrap">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <div class="folder-info">
            <div class="folder-name" :title="proj.name">{{ proj.name }}</div>
            <div class="folder-meta">
              {{ countProjectItems(proj.id) }} 个文件 · {{ countProjectSubFolders(proj.id) }} 个文件夹
            </div>
          </div>
          <span class="folder-arrow">›</span>
        </div>
      </div>
    </div>

    <!-- macOS Finder 路径栏 + 筛选栏 -->
    <div class="finder-bar">
      <div class="finder-path">
        <button
          type="button"
          class="finder-nav-btn"
          :disabled="!currentDirId"
          title="返回上一级"
          @click="goParentDir"
        >
          ‹
        </button>
        <div class="path-crumbs">
          <span
            class="path-crumb"
            :class="{ active: !currentDirId, 'drop-target': dragOverTargetId === '__root__' }"
            @click="currentDirId = ''"
            @dragover.prevent="dragOverTargetId = '__root__'"
            @dragleave="dragOverTargetId = ''"
            @drop.prevent="onDropToDir('')"
          >
            {{ activeProject ? activeProject.name : '全部项目' }}
          </span>
          <template v-for="crumb in dirBreadcrumbs" :key="crumb.id">
            <span class="crumb-sep">/</span>
            <span
              class="path-crumb"
              :class="{
                active: currentDirId === crumb.id,
                'drop-target': dragOverTargetId === crumb.id,
              }"
              @click="currentDirId = crumb.id"
              @dragover.prevent="dragOverTargetId = crumb.id"
              @dragleave="dragOverTargetId = ''"
              @drop.prevent="onDropToDir(crumb.id)"
            >
              {{ crumb.name }}
            </span>
          </template>
        </div>
      </div>

      <div class="finder-filters">
        <el-input
          v-model="keyword"
          placeholder="搜索当前项目文件/文件夹..."
          clearable
          size="small"
          style="width: 210px"
        />
        <el-select v-model="typeFilter" placeholder="全部类型" size="small" style="width: 108px">
          <el-option label="全部类型" value="all" />
          <el-option label="图片" value="image" />
          <el-option label="视频" value="video" />
          <el-option label="音频" value="audio" />
          <el-option label="文档" value="document" />
          <el-option label="链接" value="link" />
          <el-option label="其他" value="other" />
        </el-select>
        <div class="view-toggle-group">
          <button
            type="button"
            class="view-btn"
            :class="{ active: viewMode === 'grid' }"
            title="图标网格视图"
            @click="viewMode = 'grid'"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
          </button>
          <button
            type="button"
            class="view-btn"
            :class="{ active: viewMode === 'list' }"
            title="列表视图"
            @click="viewMode = 'list'"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <circle cx="4" cy="6" r="1" fill="currentColor" />
              <circle cx="4" cy="12" r="1" fill="currentColor" />
              <circle cx="4" cy="18" r="1" fill="currentColor" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- 主工作区：左侧 macOS Finder 风格文件区 + 右侧 File details -->
    <div class="asset-workspace">
      <div
        class="asset-main-pane"
        @contextmenu.prevent="openContextMenu($event, 'blank', null)"
      >
        <!-- 网格视图（子文件夹 + 文件混排，支持双击进入 & 拖拽归档 & 右键菜单） -->
        <div v-if="viewMode === 'grid' && (currentDirFolders.length || currentDirFiles.length)" class="asset-grid">
          <!-- 子文件夹卡片（macOS 蓝色文件夹风格） -->
          <div
            v-for="dir in currentDirFolders"
            :key="dir.id"
            class="asset-card mac-dir-card"
            :class="{
              selected: selectedEntry.type === 'folder' && selectedEntry.id === dir.id,
              'drop-over': dragOverTargetId === dir.id,
            }"
            draggable="true"
            @click.stop="selectEntry('folder', dir.id)"
            @dblclick.stop="enterDir(dir)"
            @contextmenu.prevent.stop="openContextMenu($event, 'folder', dir)"
            @dragstart="onDragStart('folder', dir.id, $event)"
            @dragend="onDragEnd"
            @dragover.prevent="onDragOverFolder(dir.id)"
            @dragleave="dragOverTargetId = ''"
            @drop.prevent="onDropToDir(dir.id)"
          >
            <div class="mac-dir-thumb">
              <svg viewBox="0 0 64 52" width="66" height="54" class="mac-folder-svg">
                <defs>
                  <linearGradient :id="`fg_${dir.id}`" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#69b8ff" />
                    <stop offset="100%" stop-color="#2b89f6" />
                  </linearGradient>
                </defs>
                <path
                  d="M4 10 C4 6.7 6.7 4 10 4 L23 4 C25.2 4 27 5.2 28.4 7 L30.5 9.5 L54 9.5 C57.3 9.5 60 12.2 60 15.5 L60 44 C60 47.3 57.3 50 54 50 L10 50 C6.7 50 4 47.3 4 44 Z"
                  fill="#4ea5fc"
                />
                <rect x="4" y="14" width="56" height="36" rx="6" :fill="`url(#fg_${dir.id})`" />
                <rect x="4" y="14" width="56" height="3" fill="rgba(255,255,255,0.28)" />
              </svg>
              <span class="card-kind-badge">文件夹</span>
            </div>
            <div class="asset-card-body">
              <div class="asset-card-name" :title="dir.name">{{ dir.name }}</div>
              <div class="asset-card-sub">
                <span class="sub-proj">{{ countDirDirectChildren(dir.id) }} 项内容</span>
                <span>双击打开</span>
              </div>
            </div>
          </div>

          <!-- 文件卡片（图片/视频真实可视化封面） -->
          <div
            v-for="item in currentDirFiles"
            :key="item.id"
            class="asset-card"
            :class="{ selected: selectedEntry.type === 'file' && selectedEntry.id === item.id }"
            draggable="true"
            @click.stop="selectEntry('file', item.id)"
            @dblclick.stop="openOrDownload(item)"
            @contextmenu.prevent.stop="openContextMenu($event, 'file', item)"
            @dragstart="onDragStart('file', item.id, $event)"
            @dragend="onDragEnd"
          >
            <div class="asset-thumb">
              <!-- 图片或自定义封面 -->
              <img
                v-if="resolveCover(item)"
                :src="resolveCover(item)"
                :alt="item.name"
                class="asset-thumb-img"
                @error="onImgError(item.id)"
              />
              <!-- 视频首帧可视化封面 -->
              <video
                v-else-if="isVideoAsset(item) && resolveUrl(item.url)"
                :src="resolveUrl(item.url)"
                class="asset-thumb-video"
                muted
                playsinline
                preload="metadata"
                @loadedmetadata="(e) => onVideoMetaLoaded(item.id, e)"
              />
              <!-- 外部链接站点图标 -->
              <div v-else-if="item.kind === 'link'" class="asset-thumb-link">
                <img
                  v-if="getFavicon(item.url)"
                  :src="getFavicon(item.url)"
                  class="link-favicon"
                  @error="(e) => (e.target.style.display = 'none')"
                />
                <span class="ext-pill">LINK</span>
              </div>
              <!-- 其他文档扩展名 -->
              <div v-else class="asset-thumb-ext">
                <span class="ext-pill">{{ (item.ext || kindLabel(item.kind)).toUpperCase() }}</span>
              </div>

              <!-- 视频时长角标 -->
              <span v-if="isVideoAsset(item)" class="video-play-badge">
                ▶ {{ videoDurations[item.id] || item.duration || '视频' }}
              </span>

              <span class="card-kind-badge">{{ kindLabel(item.kind) }}</span>
            </div>

            <div class="asset-card-body">
              <div class="asset-card-name" :title="item.name">{{ item.name }}</div>
              <div class="asset-card-sub">
                <span class="sub-proj">{{ getProjectName(item.projectId) }}</span>
                <span>{{ item.sizeText || item.createdAt }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 列表视图（子文件夹 + 文件混排） -->
        <div v-else-if="viewMode === 'list' && (currentDirFolders.length || currentDirFiles.length)" class="asset-list-wrap">
          <div
            v-for="dir in currentDirFolders"
            :key="dir.id"
            class="asset-list-row"
            :class="{
              selected: selectedEntry.type === 'folder' && selectedEntry.id === dir.id,
              'drop-over': dragOverTargetId === dir.id,
            }"
            draggable="true"
            @click.stop="selectEntry('folder', dir.id)"
            @dblclick.stop="enterDir(dir)"
            @contextmenu.prevent.stop="openContextMenu($event, 'folder', dir)"
            @dragstart="onDragStart('folder', dir.id, $event)"
            @dragend="onDragEnd"
            @dragover.prevent="onDragOverFolder(dir.id)"
            @dragleave="dragOverTargetId = ''"
            @drop.prevent="onDropToDir(dir.id)"
          >
            <div class="row-mini-cover folder-mini">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="#3b93f8">
                <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
              </svg>
            </div>
            <div class="row-main">
              <div class="row-name">{{ dir.name }}</div>
              <div class="row-sub">文件夹 · {{ countDirDirectChildren(dir.id) }} 项内容</div>
            </div>
            <span class="row-meta">文件夹</span>
            <span class="row-meta">{{ dir.createdAt || '-' }}</span>
          </div>

          <div
            v-for="item in currentDirFiles"
            :key="item.id"
            class="asset-list-row"
            :class="{ selected: selectedEntry.type === 'file' && selectedEntry.id === item.id }"
            draggable="true"
            @click.stop="selectEntry('file', item.id)"
            @dblclick.stop="openOrDownload(item)"
            @contextmenu.prevent.stop="openContextMenu($event, 'file', item)"
            @dragstart="onDragStart('file', item.id, $event)"
            @dragend="onDragEnd"
          >
            <div class="row-mini-cover">
              <img
                v-if="resolveCover(item)"
                :src="resolveCover(item)"
                class="row-cover-img"
                @error="onImgError(item.id)"
              />
              <video
                v-else-if="isVideoAsset(item) && resolveUrl(item.url)"
                :src="resolveUrl(item.url)"
                class="row-cover-img"
                muted
                playsinline
                preload="metadata"
              />
              <span v-else class="row-ext">
                {{ (item.ext || kindLabel(item.kind)).toUpperCase() }}
              </span>
            </div>
            <div class="row-main">
              <div class="row-name">{{ item.name }}</div>
              <div class="row-sub">
                {{ getProjectName(item.projectId) }}
                <template v-if="getNodeTitle(item.projectId, item.nodeId)">
                  · {{ getNodeTitle(item.projectId, item.nodeId) }}
                </template>
              </div>
            </div>
            <span class="row-meta">{{ item.sizeText || '-' }}</span>
            <span class="row-meta">{{ item.createdAt }}</span>
          </div>
        </div>

        <div v-else class="asset-empty-box">
          <el-empty description="当前目录为空，右键空白处或点击右上角「+ 新建文件夹 / + 上传文件」" />
        </div>
      </div>

      <!-- 右侧 File details 详情侧栏 -->
      <aside class="asset-detail-panel">
        <!-- 选中子文件夹时 -->
        <template v-if="selectedFolder">
          <div class="detail-head">
            <span class="detail-head-title">Folder details</span>
            <el-button link type="danger" size="small" @click="deleteFolder(selectedFolder)">
              删除
            </el-button>
          </div>
          <div class="detail-body">
            <div class="detail-preview">
              <svg viewBox="0 0 64 52" width="76" height="62">
                <path
                  d="M4 10 C4 6.7 6.7 4 10 4 L23 4 C25.2 4 27 5.2 28.4 7 L30.5 9.5 L54 9.5 C57.3 9.5 60 12.2 60 15.5 L60 44 C60 47.3 57.3 50 54 50 L10 50 C6.7 50 4 47.3 4 44 Z"
                  fill="#4ea5fc"
                />
                <rect x="4" y="14" width="56" height="36" rx="6" fill="#328ef8" />
              </svg>
            </div>
            <div class="detail-name">{{ selectedFolder.name }}</div>
            <div class="detail-meta-list">
              <div class="detail-meta-row">
                <span class="dm-label">所属项目</span>
                <span class="dm-val">{{ getProjectName(selectedFolder.projectId) }}</span>
              </div>
              <div class="detail-meta-row">
                <span class="dm-label">包含内容</span>
                <span class="dm-val">{{ countDirDirectChildren(selectedFolder.id) }} 项</span>
              </div>
              <div class="detail-meta-row">
                <span class="dm-label">创建时间</span>
                <span class="dm-val">{{ selectedFolder.createdAt || '-' }}</span>
              </div>
            </div>
            <div class="detail-actions">
              <el-button size="small" style="flex: 1" @click="openFolderDialog(selectedFolder)">
                重命名
              </el-button>
              <el-button type="primary" size="small" style="flex: 1" @click="enterDir(selectedFolder)">
                打开文件夹
              </el-button>
            </div>
          </div>
        </template>

        <!-- 选中文件时 -->
        <template v-else-if="selectedFile">
          <div class="detail-head">
            <span class="detail-head-title">File details</span>
            <el-button link type="danger" size="small" @click="deleteFile(selectedFile)">
              删除
            </el-button>
          </div>
          <div class="detail-body">
            <div class="detail-preview">
              <video
                v-if="isVideoAsset(selectedFile) && resolveUrl(selectedFile.url)"
                :key="selectedFile.id"
                :src="resolveUrl(selectedFile.url)"
                :poster="resolveUrl(selectedFile.coverUrl) || undefined"
                class="detail-preview-video"
                controls
                preload="metadata"
                playsinline
              />
              <img
                v-else-if="resolveCover(selectedFile)"
                :src="resolveCover(selectedFile)"
                :alt="selectedFile.name"
                class="detail-preview-img"
                @error="onImgError(selectedFile.id)"
              />
              <div v-else class="detail-preview-placeholder">
                <span class="detail-ext-large">
                  {{ (selectedFile.ext || kindLabel(selectedFile.kind)).toUpperCase() }}
                </span>
              </div>
            </div>

            <div class="detail-name" :title="selectedFile.name">{{ selectedFile.name }}</div>

            <!-- 快捷移动所在目录 -->
            <div class="detail-edit-block">
              <label class="de-label">所在目录（支持拖拽或下拉归类）</label>
              <el-select
                :model-value="selectedFile.parentId || ''"
                size="small"
                style="width: 100%"
                @update:model-value="(dirId) => moveFileToDir(selectedFile.id, dirId)"
              >
                <el-option label="项目根目录" value="" />
                <el-option
                  v-for="f in getProjectFolders(selectedFile.projectId)"
                  :key="f.id"
                  :label="`📁 ${f.name}`"
                  :value="f.id"
                />
              </el-select>
            </div>

            <div class="detail-meta-list">
              <div class="detail-meta-row">
                <span class="dm-label">所属项目</span>
                <span class="dm-val">{{ getProjectName(selectedFile.projectId) }}</span>
              </div>
              <div v-if="getNodeTitle(selectedFile.projectId, selectedFile.nodeId)" class="detail-meta-row">
                <span class="dm-label">关联阶段</span>
                <span class="dm-val">{{ getNodeTitle(selectedFile.projectId, selectedFile.nodeId) }}</span>
              </div>
              <div class="detail-meta-row">
                <span class="dm-label">资源类型</span>
                <span class="dm-val">{{ kindLabel(selectedFile.kind) }}</span>
              </div>
              <div v-if="isVideoAsset(selectedFile) && (videoDurations[selectedFile.id] || selectedFile.duration)" class="detail-meta-row">
                <span class="dm-label">视频时长</span>
                <span class="dm-val">{{ videoDurations[selectedFile.id] || selectedFile.duration }}</span>
              </div>
              <div class="detail-meta-row">
                <span class="dm-label">文件大小</span>
                <span class="dm-val">{{ selectedFile.sizeText || '-' }}</span>
              </div>
              <div class="detail-meta-row">
                <span class="dm-label">添加时间</span>
                <span class="dm-val">{{ selectedFile.createdAt || '-' }}</span>
              </div>
            </div>

            <div class="detail-edit-block">
              <label class="de-label">标签（逗号分隔）</label>
              <el-input
                v-model="detailTagsInput"
                size="small"
                placeholder="如：设计稿, 视频素材, 封面"
                @blur="saveDetailMeta"
              />
              <div v-if="(selectedFile.tags || []).length" class="detail-tag-list">
                <span v-for="t in selectedFile.tags" :key="t" class="detail-tag-chip">{{ t }}</span>
              </div>
            </div>

            <div class="detail-edit-block">
              <label class="de-label">资源备注</label>
              <el-input
                v-model="detailNotesInput"
                type="textarea"
                :rows="2"
                placeholder="补充用途、版本说明..."
                @blur="saveDetailMeta"
              />
            </div>

            <div v-if="resolveUrl(selectedFile.url)" class="detail-actions">
              <el-button size="small" style="flex: 1" @click="copyAssetUrl(selectedFile)">复制链接</el-button>
              <el-button
                type="primary"
                size="small"
                style="flex: 1"
                @click="openOrDownload(selectedFile)"
              >
                {{ selectedFile.kind === 'link' ? '打开链接' : '下载原文件' }}
              </el-button>
            </div>
          </div>
        </template>

        <div v-else class="detail-empty">
          单击任意文件夹或文件查看详情；双击文件夹进入子目录；支持右键菜单与拖拽文件进文件夹。
        </div>
      </aside>
    </div>

    <!-- macOS 风格右键上下文菜单 -->
    <div
      v-if="ctxMenu.visible"
      class="mac-ctx-menu"
      :style="{ left: ctxMenu.x + 'px', top: ctxMenu.y + 'px' }"
      @click.stop
    >
      <template v-if="ctxMenu.targetType === 'blank'">
        <div class="ctx-item" @click="handleCtxAction('new-folder')">新建文件夹</div>
        <div class="ctx-item" @click="handleCtxAction('upload')">上传文件到当前目录</div>
        <div class="ctx-item" @click="handleCtxAction('add-link')">添加链接 / 媒体资料</div>
        <div v-if="currentDirId" class="ctx-sep"></div>
        <div v-if="currentDirId" class="ctx-item" @click="handleCtxAction('go-parent')">返回上一级</div>
      </template>

      <template v-else-if="ctxMenu.targetType === 'folder'">
        <div class="ctx-item" @click="handleCtxAction('open-folder')">打开文件夹</div>
        <div class="ctx-item" @click="handleCtxAction('rename-folder')">重命名</div>
        <div class="ctx-sep"></div>
        <div class="ctx-item danger" @click="handleCtxAction('delete-folder')">删除文件夹</div>
      </template>

      <template v-else-if="ctxMenu.targetType === 'file'">
        <div class="ctx-item" @click="handleCtxAction('open-file')">打开 / 预览</div>
        <div class="ctx-item" @click="handleCtxAction('rename-file')">重命名</div>
        <div v-if="resolveUrl(ctxMenu.target?.url)" class="ctx-item" @click="handleCtxAction('copy-url')">
          复制外链
        </div>
        <div class="ctx-sep"></div>
        <div class="ctx-item danger" @click="handleCtxAction('delete-file')">删除文件</div>
      </template>
    </div>

    <!-- 新建 / 重命名子文件夹弹窗 -->
    <el-dialog
      v-model="folderDialogVisible"
      :title="editingFolderId ? '重命名文件夹' : '在当前项目下新建文件夹'"
      width="410px"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="86px">
        <el-form-item v-if="!editingFolderId" label="所属项目">
          <el-select v-model="folderForm.projectId" style="width: 100%">
            <el-option
              v-for="proj in workflows"
              :key="proj.id"
              :label="proj.name"
              :value="proj.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="文件夹名称">
          <el-input
            v-model="folderForm.name"
            placeholder="例如：设计稿 / 视频素材 / 接口文档"
            maxlength="40"
            @keyup.enter="submitFolder"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="folderDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitFolder">确定</el-button>
      </template>
    </el-dialog>

    <!-- 上传 / 添加资源弹窗 -->
    <el-dialog
      v-model="addDialogVisible"
      :title="addMode === 'upload' ? '上传文件到当前目录' : '添加链接 / 媒体资料'"
      width="480px"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="86px">
        <el-form-item label="所属项目">
          <el-select v-model="addForm.projectId" placeholder="选择项目" style="width: 100%">
            <el-option
              v-for="proj in workflows"
              :key="proj.id"
              :label="proj.name"
              :value="proj.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="存放目录">
          <el-select v-model="addForm.parentId" placeholder="项目根目录" style="width: 100%">
            <el-option label="项目根目录" value="" />
            <el-option
              v-for="f in getProjectFolders(addForm.projectId)"
              :key="f.id"
              :label="`📁 ${f.name}`"
              :value="f.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item v-if="dialogProjectNodes.length" label="关联阶段">
          <el-select
            v-model="addForm.nodeId"
            placeholder="可选：绑定到项目工作流节点"
            clearable
            style="width: 100%"
          >
            <el-option
              v-for="n in dialogProjectNodes"
              :key="n.id"
              :label="n.title"
              :value="n.id"
            />
          </el-select>
        </el-form-item>

        <template v-if="addMode === 'upload'">
          <el-form-item label="选择文件">
            <input type="file" class="native-file-input" @change="onFilePicked" />
            <div v-if="pickedFile" class="picked-file-tip">
              已选择：{{ pickedFile.name }} ({{ formatBytes(pickedFile.size) }})
            </div>
          </el-form-item>
        </template>

        <template v-else>
          <el-form-item label="资源名称">
            <el-input v-model="addForm.name" placeholder="例如：宣传片剪辑 v1 / 原型设计稿" maxlength="80" />
          </el-form-item>
          <el-form-item label="资源类型">
            <el-select v-model="addForm.kind" style="width: 100%">
              <el-option label="图片" value="image" />
              <el-option label="视频" value="video" />
              <el-option label="音频" value="audio" />
              <el-option label="外部链接" value="link" />
              <el-option label="文档资料" value="document" />
              <el-option label="其他" value="other" />
            </el-select>
          </el-form-item>
          <el-form-item label="资源地址">
            <el-input v-model="addForm.url" placeholder="https://...（图片/视频直链将自动渲染封面）" />
          </el-form-item>
        </template>

        <el-form-item label="封面图URL">
          <el-input
            v-model="addForm.coverUrl"
            placeholder="可选：自定义封面图（图片/视频默认自动预览）"
          />
        </el-form-item>

        <el-form-item label="标签">
          <el-input v-model="addForm.tagsText" placeholder="多个标签用逗号分隔，如：UI, 视频素材" />
        </el-form-item>

        <el-form-item label="备注">
          <el-input v-model="addForm.notes" type="textarea" :rows="2" placeholder="可选备注说明..." />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="addDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="uploading" @click="submitAddAsset">
          {{ addMode === 'upload' ? '上传并归档' : '保存资料' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { uploadFile } from '../../../api/file'

const props = defineProps({
  workflows: {
    type: Array,
    default: () => [],
  },
  assets: {
    type: [Array, Object],
    default: () => ({ folders: [], items: [] }),
  },
})

const emit = defineEmits(['update-assets'])

const apiOrigin = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/admin\/?$/i, '')

function resolveUrl(path) {
  if (!path) return ''
  const raw = String(path).trim()
  if (!raw) return ''
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw
  const normalized = raw.startsWith('/') ? raw : `/${raw}`
  return `${apiOrigin}${normalized}`
}

const subFolders = computed(() => {
  if (Array.isArray(props.assets)) return []
  return Array.isArray(props.assets?.folders) ? props.assets.folders : []
})

const items = computed(() => {
  if (Array.isArray(props.assets)) return props.assets
  return Array.isArray(props.assets?.items) ? props.assets.items : []
})

const activeProjectId = ref('all')
const currentDirId = ref('')
const keyword = ref('')
const typeFilter = ref('all')
const viewMode = ref('grid')

const selectedEntry = reactive({
  type: '', // 'folder' | 'file'
  id: '',
})

const brokenImages = reactive({})
const videoDurations = reactive({})
const detailTagsInput = ref('')
const detailNotesInput = ref('')

// 拖拽状态
const dragging = reactive({ type: '', id: '' })
const dragOverTargetId = ref('')

// 右键菜单状态
const ctxMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  targetType: 'blank',
  target: null,
})

// 文件夹弹窗
const folderDialogVisible = ref(false)
const editingFolderId = ref('')
const folderForm = reactive({
  projectId: '',
  name: '',
})

// 上传/添加资源弹窗
const addDialogVisible = ref(false)
const addMode = ref('upload')
const uploading = ref(false)
const pickedFile = ref(null)
const addForm = reactive({
  projectId: '',
  parentId: '',
  nodeId: '',
  name: '',
  kind: 'link',
  url: '',
  coverUrl: '',
  tagsText: '',
  notes: '',
})

const activeProject = computed(() => {
  if (activeProjectId.value === 'all') return null
  return (props.workflows || []).find((p) => p.id === activeProjectId.value) || null
})

// 面包屑路径链
const dirBreadcrumbs = computed(() => {
  const chain = []
  const map = new Map(subFolders.value.map((f) => [f.id, f]))
  let cur = currentDirId.value
  const guard = new Set()
  while (cur && map.has(cur) && !guard.has(cur)) {
    guard.add(cur)
    const node = map.get(cur)
    chain.unshift(node)
    cur = node.parentId || ''
  }
  return chain
})

// 当前目录展示的子文件夹
const currentDirFolders = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return subFolders.value.filter((f) => {
    const fProj = f.projectId || ''
    if (activeProjectId.value !== 'all' && fProj !== activeProjectId.value) return false
    if ((f.parentId || '') !== currentDirId.value) return false
    if (kw && !String(f.name || '').toLowerCase().includes(kw)) return false
    return true
  })
})

// 当前目录展示的文件
const currentDirFiles = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return items.value.filter((item) => {
    const projId = item.projectId || ''
    if (activeProjectId.value !== 'all' && projId !== activeProjectId.value) return false
    // 若在搜索关键词，全局搜索该项目下所有子目录；否则仅显示当前目录
    if (!kw && (item.parentId || '') !== currentDirId.value) return false
    if (typeFilter.value !== 'all' && item.kind !== typeFilter.value) return false
    if (kw) {
      const hay = [item.name, item.notes, ...(item.tags || []), getProjectName(projId)]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
})

const selectedFolder = computed(() => {
  if (selectedEntry.type !== 'folder') return null
  return subFolders.value.find((f) => f.id === selectedEntry.id) || null
})

const selectedFile = computed(() => {
  if (selectedEntry.type !== 'file') return null
  return items.value.find((a) => a.id === selectedEntry.id) || null
})

const dialogProjectNodes = computed(() => {
  const proj = (props.workflows || []).find((p) => p.id === addForm.projectId)
  return proj?.nodes || []
})

watch(
  selectedFile,
  (asset) => {
    if (!asset) {
      detailTagsInput.value = ''
      detailNotesInput.value = ''
      return
    }
    detailTagsInput.value = (asset.tags || []).join(', ')
    detailNotesInput.value = asset.notes || ''
  },
  { immediate: true }
)

function emitState(nextFolders, nextItems) {
  emit('update-assets', {
    folders: nextFolders,
    items: nextItems,
  })
}

function selectProject(projectId) {
  activeProjectId.value = projectId
  currentDirId.value = ''
  selectedEntry.type = ''
  selectedEntry.id = ''
}

function selectEntry(type, id) {
  selectedEntry.type = type
  selectedEntry.id = id
}

function enterDir(dir) {
  if (activeProjectId.value === 'all' && dir.projectId) {
    activeProjectId.value = dir.projectId
  }
  currentDirId.value = dir.id
  selectedEntry.type = ''
  selectedEntry.id = ''
}

function goParentDir() {
  if (!currentDirId.value) return
  const cur = subFolders.value.find((f) => f.id === currentDirId.value)
  currentDirId.value = cur?.parentId || ''
  selectedEntry.type = ''
  selectedEntry.id = ''
}

function countProjectItems(projectId) {
  return items.value.filter((a) => a.projectId === projectId).length
}

function countProjectSubFolders(projectId) {
  return subFolders.value.filter((f) => f.projectId === projectId).length
}

function countDirDirectChildren(dirId) {
  const fCount = subFolders.value.filter((f) => (f.parentId || '') === dirId).length
  const iCount = items.value.filter((i) => (i.parentId || '') === dirId).length
  return fCount + iCount
}

function getProjectFolders(projectId) {
  if (!projectId) return subFolders.value
  return subFolders.value.filter((f) => f.projectId === projectId)
}

function getProjectName(projectId) {
  const proj = (props.workflows || []).find((p) => p.id === projectId)
  return proj ? proj.name : '未归类项目'
}

function getNodeTitle(projectId, nodeId) {
  if (!nodeId) return ''
  const proj = (props.workflows || []).find((p) => p.id === projectId)
  const node = (proj?.nodes || []).find((n) => n.id === nodeId)
  return node ? node.title : ''
}

function resolveCover(item) {
  if (!item || brokenImages[item.id]) return ''
  if (item.coverUrl) return resolveUrl(item.coverUrl)
  if (item.kind === 'image' && item.url) return resolveUrl(item.url)
  return ''
}

function onImgError(id) {
  brokenImages[id] = true
}

function isVideoAsset(item) {
  if (!item) return false
  if (item.kind === 'video') return true
  const ext = String(item.ext || '').toLowerCase()
  if (['mp4', 'mov', 'webm', 'ogg', 'm4v', 'mkv'].includes(ext)) return true
  const url = String(item.url || '').toLowerCase()
  return /\.(mp4|mov|webm|ogg|m4v)(\?|$)/.test(url)
}

function onVideoMetaLoaded(assetId, event) {
  const sec = event?.target?.duration
  if (!sec || !Number.isFinite(sec)) return
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  videoDurations[assetId] = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function kindLabel(kind) {
  const map = {
    image: '图片',
    video: '视频',
    audio: '音频',
    document: '文档',
    link: '链接',
    media: '音视频',
    other: '其他',
  }
  return map[kind] || '其他'
}

function inferKindByExt(ext = '') {
  const e = ext.toLowerCase()
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif'].includes(e)) return 'image'
  if (['mp4', 'mov', 'webm', 'ogg', 'm4v', 'mkv'].includes(e)) return 'video'
  if (['mp3', 'wav', 'aac', 'flac', 'm4a'].includes(e)) return 'audio'
  if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'md', 'txt'].includes(e)) return 'document'
  return 'other'
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function getFavicon(url) {
  try {
    const u = new URL(url)
    return `https://www.google.com/s2/favicons?sz=64&domain=${u.hostname}`
  } catch {
    return ''
  }
}

function parseTags(str) {
  return String(str || '')
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

// ===== 拖拽归纳逻辑 =====
function onDragStart(type, id, e) {
  dragging.type = type
  dragging.id = id
  e.dataTransfer.effectAllowed = 'move'
}

function onDragEnd() {
  dragging.type = ''
  dragging.id = ''
  dragOverTargetId.value = ''
}

function onDragOverFolder(targetDirId) {
  if (dragging.type === 'folder' && dragging.id === targetDirId) return
  dragOverTargetId.value = targetDirId
}

function onDropToDir(targetDirId) {
  dragOverTargetId.value = ''
  if (!dragging.id) return
  if (dragging.type === 'file') {
    moveFileToDir(dragging.id, targetDirId)
  } else if (dragging.type === 'folder' && dragging.id !== targetDirId) {
    // 防止把父文件夹拖进自己的子文件夹
    let cur = targetDirId
    const map = new Map(subFolders.value.map((f) => [f.id, f]))
    while (cur) {
      if (cur === dragging.id) {
        ElMessage.warning('不能将文件夹移动到自身子目录中')
        return
      }
      cur = map.get(cur)?.parentId || ''
    }
    const nextFolders = subFolders.value.map((f) =>
      f.id === dragging.id ? { ...f, parentId: targetDirId } : f
    )
    emitState(nextFolders, items.value)
    ElMessage.success('已移动文件夹')
  }
  onDragEnd()
}

function moveFileToDir(fileId, targetDirId) {
  const nextItems = items.value.map((a) =>
    a.id === fileId ? { ...a, parentId: targetDirId || '' } : a
  )
  emitState(subFolders.value, nextItems)
  const dirName = targetDirId
    ? subFolders.value.find((f) => f.id === targetDirId)?.name || '目标文件夹'
    : '项目根目录'
  ElMessage.success(`已移入「${dirName}」`)
}

// ===== 右键菜单逻辑 =====
function openContextMenu(e, targetType, target) {
  ctxMenu.targetType = targetType
  ctxMenu.target = target
  ctxMenu.x = Math.min(e.clientX, window.innerWidth - 180)
  ctxMenu.y = Math.min(e.clientY, window.innerHeight - 200)
  ctxMenu.visible = true
  if (targetType === 'folder' && target) selectEntry('folder', target.id)
  if (targetType === 'file' && target) selectEntry('file', target.id)
}

function closeContextMenu() {
  ctxMenu.visible = false
}

function handleCtxAction(action) {
  const target = ctxMenu.target
  closeContextMenu()
  if (action === 'new-folder') openFolderDialog()
  else if (action === 'upload') openAddDialog('upload')
  else if (action === 'add-link') openAddDialog('link')
  else if (action === 'go-parent') goParentDir()
  else if (action === 'open-folder' && target) enterDir(target)
  else if (action === 'rename-folder' && target) openFolderDialog(target)
  else if (action === 'delete-folder' && target) deleteFolder(target)
  else if (action === 'open-file' && target) openOrDownload(target)
  else if (action === 'rename-file' && target) renameFile(target)
  else if (action === 'copy-url' && target) copyAssetUrl(target)
  else if (action === 'delete-file' && target) deleteFile(target)
}

// ===== 子文件夹增删改 =====
function openFolderDialog(folder = null) {
  if (!props.workflows.length) {
    ElMessage.warning('请先在「项目工作流」中创建至少一个项目')
    return
  }
  if (folder) {
    editingFolderId.value = folder.id
    folderForm.projectId = folder.projectId
    folderForm.name = folder.name
  } else {
    editingFolderId.value = ''
    folderForm.projectId =
      activeProjectId.value !== 'all' ? activeProjectId.value : props.workflows[0].id
    folderForm.name = ''
  }
  folderDialogVisible.value = true
}

function submitFolder() {
  const name = folderForm.name.trim()
  if (!name) {
    ElMessage.warning('请输入文件夹名称')
    return
  }
  if (editingFolderId.value) {
    const nextFolders = subFolders.value.map((f) =>
      f.id === editingFolderId.value ? { ...f, name } : f
    )
    emitState(nextFolders, items.value)
    ElMessage.success('已重命名文件夹')
  } else {
    const newDir = {
      id: `dir_${Date.now()}`,
      projectId: folderForm.projectId,
      parentId: currentDirId.value || '',
      name,
      createdAt: new Date().toISOString().slice(0, 10),
    }
    emitState([newDir, ...subFolders.value], items.value)
    selectEntry('folder', newDir.id)
    ElMessage.success('已新建文件夹')
  }
  folderDialogVisible.value = false
}

async function deleteFolder(folder) {
  try {
    await ElMessageBox.confirm(
      `确定删除文件夹「${folder.name}」吗？其中的文件将自动保留在上一级目录中。`,
      '删除文件夹',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
    const parentId = folder.parentId || ''
    const nextFolders = subFolders.value
      .filter((f) => f.id !== folder.id)
      .map((f) => (f.parentId === folder.id ? { ...f, parentId } : f))
    const nextItems = items.value.map((i) =>
      i.parentId === folder.id ? { ...i, parentId } : i
    )
    emitState(nextFolders, nextItems)
    if (selectedEntry.id === folder.id) {
      selectedEntry.type = ''
      selectedEntry.id = ''
    }
    ElMessage.success('已删除文件夹')
  } catch {
    // 取消
  }
}

// ===== 文件上传、添加、重命名、删除 =====
function openAddDialog(mode) {
  if (!props.workflows.length) {
    ElMessage.warning('请先在「项目工作流」中创建至少一个项目')
    return
  }
  addMode.value = mode
  addForm.projectId =
    activeProjectId.value !== 'all' ? activeProjectId.value : props.workflows[0].id
  addForm.parentId = currentDirId.value || ''
  addForm.nodeId = ''
  addForm.name = ''
  addForm.kind = mode === 'link' ? 'link' : 'other'
  addForm.url = ''
  addForm.coverUrl = ''
  addForm.tagsText = ''
  addForm.notes = ''
  pickedFile.value = null
  addDialogVisible.value = true
}

function onFilePicked(e) {
  const file = e.target.files?.[0]
  if (file) pickedFile.value = file
}

async function submitAddAsset() {
  if (!addForm.projectId) {
    ElMessage.warning('请选择所属项目')
    return
  }

  const nowStr = new Date().toISOString().slice(0, 10)
  const tags = parseTags(addForm.tagsText)

  if (addMode.value === 'upload') {
    if (!pickedFile.value) {
      ElMessage.warning('请先选择要上传的文件')
      return
    }
    uploading.value = true
    try {
      const res = await uploadFile(pickedFile.value, {
        remark: addForm.notes || `项目资源: ${getProjectName(addForm.projectId)}`,
      })
      const data = res?.data || {}
      const fileName = data.file_name || data.original_name || pickedFile.value.name
      const ext =
        data.file_extension ||
        (fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : '')
      // 关键修复：兼容后端返回的 file_path / url / file_url / path，并通过 resolveUrl 自动补全完整地址
      const rawUrl = data.file_path || data.url || data.file_url || data.path || ''
      const fullUrl = resolveUrl(rawUrl)
      const newAsset = {
        id: `ast_${Date.now()}`,
        projectId: addForm.projectId,
        parentId: addForm.parentId || '',
        nodeId: addForm.nodeId || '',
        name: fileName,
        kind: inferKindByExt(ext),
        ext,
        url: fullUrl,
        coverUrl: addForm.coverUrl.trim(),
        sizeText: formatBytes(data.file_size || data.size || pickedFile.value.size),
        tags,
        notes: addForm.notes.trim(),
        createdAt: nowStr,
      }
      emitState(subFolders.value, [newAsset, ...items.value])
      selectEntry('file', newAsset.id)
      addDialogVisible.value = false
      ElMessage.success('文件已上传并归档')
    } catch (err) {
      console.error('上传资源失败:', err)
      ElMessage.error('文件上传失败，请检查后端上传服务')
    } finally {
      uploading.value = false
    }
    return
  }

  if (!addForm.name.trim()) {
    ElMessage.warning('请输入资源名称')
    return
  }
  const urlStr = addForm.url.trim()
  const extFromUrl = urlStr.split('?')[0].includes('.')
    ? urlStr.split('?')[0].split('.').pop().toUpperCase()
    : ''
  const newAsset = {
    id: `ast_${Date.now()}`,
    projectId: addForm.projectId,
    parentId: addForm.parentId || '',
    nodeId: addForm.nodeId || '',
    name: addForm.name.trim(),
    kind: addForm.kind,
    ext: extFromUrl || (addForm.kind === 'link' ? 'LINK' : addForm.kind.toUpperCase()),
    url: urlStr,
    coverUrl: addForm.coverUrl.trim(),
    sizeText: addForm.kind === 'link' ? '外链' : '-',
    tags,
    notes: addForm.notes.trim(),
    createdAt: nowStr,
  }
  emitState(subFolders.value, [newAsset, ...items.value])
  selectEntry('file', newAsset.id)
  addDialogVisible.value = false
  ElMessage.success('已添加到资源库')
}

async function renameFile(file) {
  try {
    const { value } = await ElMessageBox.prompt('请输入新的文件名称', '重命名文件', {
      inputValue: file.name,
      confirmButtonText: '保存',
      cancelButtonText: '取消',
    })
    const nextName = String(value || '').trim()
    if (!nextName) return
    const nextItems = items.value.map((a) => (a.id === file.id ? { ...a, name: nextName } : a))
    emitState(subFolders.value, nextItems)
    ElMessage.success('已重命名')
  } catch {
    // 取消
  }
}

function saveDetailMeta() {
  if (!selectedFile.value) return
  const targetId = selectedFile.value.id
  const nextTags = parseTags(detailTagsInput.value)
  const nextNotes = detailNotesInput.value.trim()
  const nextItems = items.value.map((a) =>
    a.id === targetId ? { ...a, tags: nextTags, notes: nextNotes } : a
  )
  emitState(subFolders.value, nextItems)
}

async function copyAssetUrl(file) {
  const url = resolveUrl(file?.url)
  if (!url) return
  try {
    await navigator.clipboard.writeText(url)
    ElMessage.success('已复制链接')
  } catch {
    ElMessage.info(url)
  }
}

function openOrDownload(asset) {
  const url = resolveUrl(asset?.url)
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

async function deleteFile(file) {
  if (!file) return
  try {
    await ElMessageBox.confirm(`确定从资源库移除「${file.name}」吗？`, '移除文件', {
      type: 'warning',
      confirmButtonText: '移除',
      cancelButtonText: '取消',
    })
    emitState(
      subFolders.value,
      items.value.filter((a) => a.id !== file.id)
    )
    if (selectedEntry.id === file.id) {
      selectedEntry.type = ''
      selectedEntry.id = ''
    }
    ElMessage.success('已移除文件')
  } catch {
    // 取消
  }
}
</script>

<style scoped>
.asset-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  min-height: 540px;
}

.asset-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.asset-breadcrumb-top {
  font-size: 12px;
  color: #86868b;
  display: flex;
  align-items: center;
  gap: 6px;
}

.crumb-sep {
  opacity: 0.45;
}

.asset-title {
  margin: 3px 0 0;
  font-size: 20px;
  font-weight: 700;
  color: #111113;
}

.asset-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.asset-primary-btn {
  padding: 8px 14px;
  border: none;
  border-radius: 9px;
  background: #111113;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease;
}

.asset-primary-btn:hover {
  background: #2c2c2e;
}

/* 顶部项目文件夹栏 */
.folder-strip {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.folder-card {
  cursor: pointer;
  display: flex;
  flex-direction: column;
  transition: transform 0.15s ease;
}

.folder-card:hover {
  transform: translateY(-2px);
}

.folder-tab {
  width: 68px;
  height: 16px;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-bottom: none;
  border-radius: 7px 7px 0 0;
  margin-left: 12px;
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.folder-tab-badge {
  font-size: 10px;
  font-weight: 600;
  color: #86868b;
  line-height: 1;
}

.folder-body {
  margin-top: -1px;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 13px 14px;
  display: flex;
  align-items: center;
  gap: 11px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
}

.folder-card.active .folder-tab {
  border-color: #007aff;
  background: #f0f6ff;
}

.folder-card.active .folder-tab-badge {
  color: #007aff;
}

.folder-card.active .folder-body {
  border-color: #007aff;
  background: #f5f9ff;
  box-shadow: 0 0 0 2px rgba(0, 122, 255, 0.12);
}

.folder-icon-wrap {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: #f3f4f6;
  color: #3a3a3c;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.folder-card.active .folder-icon-wrap {
  background: #007aff;
  color: #ffffff;
}

.folder-info {
  flex: 1;
  min-width: 0;
}

.folder-name {
  font-size: 13.5px;
  font-weight: 700;
  color: #111113;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.folder-meta {
  margin-top: 2px;
  font-size: 11.5px;
  color: #86868b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.folder-arrow {
  font-size: 16px;
  color: #aeaeb2;
}

/* Finder 路径与筛选条 */
.finder-bar {
  background: #ffffff;
  border: 1px solid #eceef2;
  border-radius: 12px;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.finder-path {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.finder-nav-btn {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  border: 1px solid #e5e7eb;
  background: #f9fafb;
  color: #3a3a3c;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.finder-nav-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.path-crumbs {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  overflow-x: auto;
  white-space: nowrap;
}

.path-crumb {
  padding: 3px 8px;
  border-radius: 6px;
  color: #6e6e73;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.path-crumb:hover {
  background: #f3f4f6;
  color: #111113;
}

.path-crumb.active {
  font-weight: 700;
  color: #111113;
}

.path-crumb.drop-target {
  background: rgba(0, 122, 255, 0.16);
  color: #007aff;
}

.finder-filters {
  display: flex;
  align-items: center;
  gap: 8px;
}

.view-toggle-group {
  display: inline-flex;
  background: #f5f6f8;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 2px;
  gap: 2px;
}

.view-btn {
  border: none;
  background: transparent;
  color: #6e6e73;
  width: 28px;
  height: 24px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.view-btn.active {
  background: #111113;
  color: #ffffff;
}

/* 主内容双栏 */
.asset-workspace {
  display: flex;
  gap: 14px;
  flex: 1;
  min-height: 400px;
}

.asset-main-pane {
  flex: 1;
  min-width: 0;
  min-height: 380px;
}

.asset-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 12px;
}

.asset-card {
  background: #ffffff;
  border: 1.5px solid #eceef2;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  user-select: none;
  transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
}

.asset-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.06);
}

.asset-card.selected {
  border-color: #007aff;
  box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.12);
}

.asset-card.drop-over,
.asset-list-row.drop-over {
  border-color: #007aff !important;
  background: rgba(0, 122, 255, 0.08) !important;
  box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.18);
}

.mac-dir-thumb {
  height: 124px;
  background: linear-gradient(180deg, #f6f9ff 0%, #eef4fb 100%);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mac-folder-svg {
  filter: drop-shadow(0 4px 8px rgba(43, 137, 246, 0.22));
}

.asset-thumb {
  height: 124px;
  background: #f3f4f6;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.asset-thumb-img,
.asset-thumb-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.asset-thumb-link,
.asset-thumb-ext {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.link-favicon {
  width: 28px;
  height: 28px;
  border-radius: 6px;
}

.ext-pill {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 7px;
  background: rgba(17, 17, 19, 0.08);
  color: #3a3a3c;
}

.video-play-badge {
  position: absolute;
  left: 8px;
  bottom: 8px;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(17, 17, 19, 0.72);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  backdrop-filter: blur(6px);
  font-variant-numeric: tabular-nums;
}

.card-kind-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(17, 17, 19, 0.65);
  color: #ffffff;
  font-size: 10.5px;
  font-weight: 600;
  backdrop-filter: blur(6px);
}

.asset-card-body {
  padding: 10px 12px;
}

.asset-card-name {
  font-size: 13px;
  font-weight: 600;
  color: #111113;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.asset-card-sub {
  margin-top: 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
  color: #86868b;
}

.sub-proj {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 列表视图 */
.asset-list-wrap {
  background: #ffffff;
  border: 1px solid #eceef2;
  border-radius: 12px;
  overflow: hidden;
}

.asset-list-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid #f2f3f5;
  cursor: pointer;
  user-select: none;
  transition: background 0.14s ease;
}

.asset-list-row:last-child {
  border-bottom: none;
}

.asset-list-row:hover {
  background: #f8f9fb;
}

.asset-list-row.selected {
  background: #f0f6ff;
}

.row-mini-cover {
  width: 48px;
  height: 34px;
  border-radius: 7px;
  overflow: hidden;
  background: #f2f3f5;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.row-mini-cover.folder-mini {
  background: #eef5ff;
}

.row-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.row-ext {
  color: #3a3a3c;
  font-size: 10.5px;
  font-weight: 700;
}

.row-main {
  flex: 1;
  min-width: 0;
}

.row-name {
  font-size: 13px;
  font-weight: 600;
  color: #111113;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.row-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: #86868b;
}

.row-meta {
  font-size: 12px;
  color: #86868b;
  flex-shrink: 0;
}

.asset-empty-box {
  background: #ffffff;
  border: 1px solid #eceef2;
  border-radius: 12px;
  padding: 42px 20px;
}

/* 右侧 File details 侧栏 */
.asset-detail-panel {
  width: 300px;
  flex-shrink: 0;
  background: #ffffff;
  border: 1px solid #eceef2;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  align-self: flex-start;
}

.detail-head {
  padding: 12px 14px;
  border-bottom: 1px solid #eceef2;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.detail-head-title {
  font-size: 13.5px;
  font-weight: 700;
  color: #111113;
}

.detail-body {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-preview {
  height: 164px;
  border-radius: 10px;
  background: #f3f4f6;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-preview-img,
.detail-preview-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.detail-preview-video {
  background: #000000;
  object-fit: contain;
}

.detail-ext-large {
  font-size: 18px;
  font-weight: 800;
  color: #6e6e73;
}

.detail-name {
  font-size: 14px;
  font-weight: 700;
  color: #111113;
  word-break: break-all;
}

.detail-meta-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 0;
  border-top: 1px solid #f2f3f5;
  border-bottom: 1px solid #f2f3f5;
}

.detail-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
}

.dm-label {
  color: #86868b;
  flex-shrink: 0;
}

.dm-val {
  color: #111113;
  font-weight: 500;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.detail-edit-block {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.de-label {
  font-size: 11.5px;
  font-weight: 600;
  color: #6e6e73;
}

.detail-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 2px;
}

.detail-tag-chip {
  padding: 2px 8px;
  border-radius: 99px;
  background: #f0f2f5;
  color: #3a3a3c;
  font-size: 11px;
  font-weight: 500;
}

.detail-actions {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.detail-empty {
  padding: 30px 18px;
  font-size: 12.5px;
  color: #86868b;
  text-align: center;
  line-height: 1.6;
}

/* macOS 右键菜单 */
.mac-ctx-menu {
  position: fixed;
  z-index: 4500;
  min-width: 168px;
  padding: 5px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(0, 0, 0, 0.08);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.16);
}

.ctx-item {
  padding: 7px 11px;
  border-radius: 6px;
  font-size: 12.5px;
  color: #1d1d1f;
  cursor: pointer;
}

.ctx-item:hover {
  background: #007aff;
  color: #ffffff;
}

.ctx-item.danger {
  color: #ff3b30;
}

.ctx-item.danger:hover {
  background: #ff3b30;
  color: #ffffff;
}

.ctx-sep {
  height: 1px;
  margin: 4px 6px;
  background: rgba(0, 0, 0, 0.08);
}

.native-file-input {
  width: 100%;
  font-size: 12.5px;
}

.picked-file-tip {
  margin-top: 6px;
  font-size: 12px;
  color: #007aff;
}
</style>
