# RayCake 个人工作站 · 前端功能全景介绍

基于 Vue 3 + Vite 6 + Element Plus + Laravel 13 打造的 macOS Liquid Glass 风格多窗口个人工作站。集个人效率工作台、博客内容管理、Markdown 工作日志、数据可视化、留言审核、文件图床与全局回收站于一体。

---

## 一、技术栈与视觉设计亮点

- **前端技术栈**：Vue 3.5、Vite 6、Vue Router 4、Element Plus 2.10、Axios、WangEditor 5（零重型图表与 Markdown 第三方库，全部轻量化原生实现）。
- **macOS 桌面级体验**：
  - **Liquid Glass 液态玻璃质感**：顶部 28px 经典菜单栏（含线性图标、等宽时钟、Spotlight 放大镜）、自由拖动/缩放/最大化的多窗口容器（悬浮显示 ×/−/+ 交通灯）。
  - **可拖拽排序 Dock 栏**：支持图标悬浮波浪放大、气泡提示、自由拖拽排序并持久化到数据库，右侧带竖线分隔符与固定「文件夹」「垃圾桶」快捷入口。
  - **全局防误选**：默认禁止 UI 元素被蓝色框选，仅对输入框、富文本编辑器、表格单元格与代码块放行选中复制。

---

## 二、桌面总览与全局交互

### 1. macOS 液态玻璃桌面 & 桌面小组件
登录进入主桌面后，顶部为状态菜单栏，右侧背景层常驻 **时钟日历** 与 **快捷便签贴纸**（自动持久化到 localStorage，不遮挡多窗口），底部为动态 Dock 应用栏。

![macOS 液态玻璃桌面](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/01_desktop.png)

### 2. Spotlight 全局搜索（Ctrl + K）
在任意界面按 `Ctrl + K`（或点击顶栏放大镜图标）即可呼出毛玻璃 Spotlight 搜索框，支持实时检索全部桌面应用、博客文章与 Markdown 工作日志，配合键盘 `↑` / `↓` 与 `Enter` 一键直达。

![Spotlight 全局搜索](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/02_spotlight.png)

---

## 三、核心应用模块详解

### 3. 个人工作台（成长与效率中心）
采用极简苹果黑白灰 Bento 卡片美学，左侧按「总览与计划」「知识与资料」「健康与复盘」分组，内置 7 大效率面板，并实时聚合现有博客文章数、Markdown 工作日志数与待审核留言数：
- **今日总览**：每日问候、三项关键任务、25 分钟番茄专注计时器、目标里程碑、项目实时状态与饮水快捷打卡。
- **今日待办 & 周日历 & 目标规划**：关键任务筛选与预计时长统计、周一至周日时间块日程表、长期目标拖拽进度条。
- **统一资料库**：收藏/摘录/书签分类管理，输入链接自动抓取站点 Favicon 图标。
- **运动健康 & 今日复盘**：饮水环形进度（+100/+200/+300/+500ml）、运动时间线；三问复盘 + 五维 1~5 状态打分，支持一键同步生成 Markdown 工作日志。

![个人工作台](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/06_workbench.png)

### 4. 文章管理（博客内容全生命周期）

#### 4.1 文章列表与近一年更新记录热力图
- 顶部嵌入 53 周 × 7 天苹果蓝 **文章更新记录热力图**（悬浮显示每日日期与发布篇数）。
- 列表支持按标题、一级/二级分类、11 种状态筛选，展示 Slug、所属分类、心形点赞按钮（支持防同 IP 刷赞切换）与阅读量，支持弹窗编辑、快捷绑定标签、批量发布/下线/移入回收站。

![文章列表与热力图](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/03_article_list.png)

#### 4.2 文章创作（Word 纸张文档风格）
- 升级为类 Microsoft Word 纸张文档风格：吸顶居中 Ribbon 工具栏 + 柔和浅灰画布 + 居中 A4 白色纸张（顶部内置无边框大标题）+ 底部实时字数状态栏。
- 支持标题、Slug 一键自动生成、一级/二级分类级联选择、多选标签、文章密码加密、存草稿 / 立即发布 / 定时发布。

![文章创作](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/04_article_write.png)

#### 4.3 一级/二级分类管理 & 标签管理
- **分类管理**：支持「层级树视图（自动汇总子分类文章数）」与「分页列表视图」切换，严控最多二级层级，支持在一级分类下快捷创建二级分类及 SEO 元信息配置。
- **标签管理**：支持自定义标签颜色选择器预览、自动生成唯一 Slug、关联文章数统计与 CRUD。

![分类与标签管理](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/05_article_type.png)

### 5. 工作日志（纯 Markdown 分栏工作台）
面向日常开发记录与技术沉淀的轻量 Markdown 文档中心：
- 左侧支持关键词搜索、置顶优先排序与快速新建文档。
- 右侧内置 14 个常用语法快捷按钮（H1~H3、粗斜体、删除线、引用、行内/围栏代码、列表、任务复选框、链接、表格、分割线），支持 **编辑 / 分栏 / 预览** 三种视图切换、Tab 缩进、`Ctrl + S` 快捷保存、以及一键 **导入 .md / 导出 .md**。

![工作日志](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/07_worklog.png)

### 6. 日志与数据可视化
左侧采用树形分类结构，拆分为 **数据可视化**（文章数据可视化 / 系统可视化） 与 **操作日志**：
- **文章数据可视化**：文章 KPI（含总点赞/阅读）、近 7 天发文趋势 SVG 面积折线图、文章状态分布环形图、一二级分类文章排行与热门标签云。
- **系统可视化**：累计/今日请求量、独立 IP、黑名单数、近 7 天系统请求趋势图、高频接口 TOP 8 与高频来源 IP TOP 8 排行。
- **操作日志**：按接口路径、IP、时间区间分页检索，支持弹窗暗色代码块格式化查看请求参数 JSON（敏感字段已脱敏）。

![日志与数据可视化](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/08_log_stats.png)

### 7. 留言板（访客审核与环境留存）
- 支持按状态（全部 / 待审核 / 已通过 / 已驳回）与关键词筛选，附带「模拟留言」测试入口。
- 访客提交时自动解析并保留 IP 地址、操作系统、浏览器与原始 User-Agent；审核通过前前后端双重强制校验必须具备有效姓名与合法邮箱；支持驳回写原因、博主回复与逻辑删除。

![留言板](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/09_guestbook.png)

### 8. 系统管理（动态菜单 / 游客档案 / 黑名单）

#### 8.1 菜单管理（动态控制底部 Dock）
- 直接管理桌面底部 Dock 栏菜单项的增删改查与显隐状态，表格与弹窗均支持图标实时预览，内置本地 macOS 风格 SVG 预设图标库；修改后底部 Dock 实时热刷新。

![菜单管理](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/10_system_menu.png)

#### 8.2 游客列表与完整档案详情
- 顶部展示累计游客、今日活跃、累计 PV、已拉黑 4 项实时 KPI，支持按访客、IP、页面、设备类型（桌面端/移动端/平板/爬虫）与时间筛选。
- 点击「详情」弹出右侧档案抽屉，完整展示 **身份与备注、IP 与归属地/运营商、首末访问页与来源 Referer、设备与系统指纹（含原始 UA）、最近 20 条访问轨迹时间线**，并支持一键拉黑同步至 IP 黑名单。

![游客列表与档案详情](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/11_system_visitor.png)

### 9. Dock 右侧固定区：文件夹（文件中心）& 垃圾桶（全局回收站）

#### 9.1 文件夹 · 文件 / 图床中心
- 对接后端文件上传与管理接口，支持 Finder 风格 **图标网格 / 列表双视图**、文件上传、图片点击放大预览、一键复制链接与移入垃圾桶。

![文件图床中心](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/12_files.png)

#### 9.2 垃圾桶 · 全局回收站
- 统一汇聚已软删除的 **文章、工作日志、留言板、文件** 四大模块记录，支持按模块筛选、一键还原、彻底删除 与 清空废纸篓。

![全局回收站](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/13_trash.png)

### 10. 设置中心 · 深度个性化与系统配置
在 Dock 栏右侧固定区新增独立 **「设置」应用（齿轮图标）**，与「文件夹」「垃圾桶」并列，让整个个人工作站真正做到“千人千面、随心定制”，所有配置均实时生效并持久化保存：

#### 10.1 主题皮肤与壁纸氛围
- **双主题一键切换**：除默认的 **Liquid Glass 浅色液态玻璃** 之外，内置一套高对比 **暗黑工作站皮肤（Dark Mode）**，支持顶部状态栏与设置中心随时一键切换，兼顾日间通透与夜间沉浸。
- **壁纸自定义与景深调节**：提供多套精选预设壁纸，同时支持 **上传本地图片作为专属壁纸**；配备 **壁纸模糊度（Blur）** 与 **背景遮罩压暗度（Dim）** 实时滑块，既能保留壁纸氛围感，又能确保前台多窗口文字清晰可读。

#### 10.2 Dock 栏方位与顶部任务栏定制
- **Dock 栏 6 方位自由停靠**：打破底部居中单一形态，支持按屏幕比例与个人习惯自由切换 Dock 停靠位置与对齐方式（上 / 下 / 左 / 右及居左、居中、居右），窗口工作区自动避让不遮挡。
- **顶部任务栏显隐与菜单编排**：支持一键隐藏或显示顶部状态任务栏，并可自由勾选、配置任务栏中展示的快捷菜单项，点击即可直达对应模块。

#### 10.3 桌面小组件开关与右键快捷菜单
- **桌面组件按需显隐**：在设置中心可独立控制背景层 **时钟日历**、**快捷便签** 等桌面小组件的开启与关闭，随时在“信息看板”与“纯净壁纸”之间切换。
- **桌面鼠标右键菜单**：桌面空白处右键即可呼出 macOS 风格快捷菜单，一键触发 **新建文章、新建工作日志、查看数据日志、打开个性化设置** 等高频操作，减少层级点击。

#### 10.4 系统全局参数配置
- **上传策略统一管控**：支持可视化配置全局文件上传大小限制与允许的文件后缀白名单，配置直接作用于文件中心、文章插图与项目资源库上传入口，兼顾便捷与安全。

![个性化设置中心](https://raw.githubusercontent.com/aeiac/RayCake_Admin_Blog/refs/heads/develop/RayCake/14-personalization.png)
