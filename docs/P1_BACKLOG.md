# MARGIN 待办与 P1 Backlog

最后更新：2026-12-19（V3.7）

> 用途：记录已锁定决策、以及**阶段性延后但不可遗忘**的优化项。每次实现 P1 或改变决策时更新本文件。

## 已锁定决策

| 项 | 决策 |
|---|---|
| 对话模型 | `deepseek-flash`（DeepSeek-V4.1-Flash），OpenAI 兼容，Base `https://api.deepseek.com`；Key 仅放服务端 env（`KIPPY_LLM_API_KEY`），不入库、不入 git、不进日志 |
| 嵌入模型 | 方案 B：OpenAI `text-embedding-3-small`（$0.02/1M tokens，1536 维，Batch 半价）。DeepSeek 官方**无** embeddings 接口 |
| 嵌入备选 | 阿里百炼 / 智谱 / 硅基流动（bge-m3）；接入前核实当前价格与 OpenAI 兼容性 |
| 认证（P0） | 邮箱**或**手机号 + 密码；Argon2 哈希；服务端会话 Cookie；所有查询强制 `user_id` 隔离 |
| 数据源 | PostgreSQL + pgvector 为唯一事实来源；Demo 种子必须显式标记 |
| 视觉 | 以 `apps/web` 现有代码为唯一基准，不擅自改动；确需改先向 K 提出 |

## P1 / 后续优化（不要忘记）

- [ ] **账号验证**：手机号短信验证码、邮箱验证链接。需短信服务商/SMTP，属外部凭据。当前仅"号码+密码"，无法证明归属，代码需标注该限制。
- [ ] **多用户 AI 成本策略**：按用户限额 / 用户自带 Key（BYOK）/ 平台兜底。当前为平台 Key + 服务端 env（`KIPPY_LLM_API_KEY`）；正式开放注册前必须和 K 定。
- [ ] **WeRead MCP 只读导入**：**本轮跳过（K 决策 2026-12-05）**。手动录入已完整可用，不伪造导入成功。后续如需接入：连接、预览、选择导入、`provider+external_id` 幂等、单条失败重试、不覆盖用户修改。
- [ ] **国内嵌入供应商替换**：接入前核实价格/兼容性，作为 OpenAI 备选。
- [ ] **前端性能**：Home chunk ≈912KB，做代码分割 / three.js 按需加载 / 资源压缩。
- [x] **清理**：2 个未使用 `eslint-disable` 已随阶段4–7 重写移除，ESLint 0 warning。
- [x] **无障碍（部分）**：V3.7 已加 `prefers-reduced-motion` 全局降级与键盘焦点环（本轮 K 明确要求视觉优化）。待补：弹层之外的屏幕阅读器通读、3D 场景的纯文本替代。
- [ ] **图片存储**：部署后换 S3 兼容对象存储（开发期本地）。
- [ ] **E2E**：已有 `apps/web/e2e/smoke.mjs`（22 项：移动端无横向滚动、Capture 保存流、View source 定位流等，需手动起全栈运行）。待补：PRD §9 八条完整用户流程、接入 CI、部署文档。
- [ ] **Reports 增强**：分享卡片、图片导出（不阻塞核心报告）。
- [ ] **离线同步**：多端冲突处理、幂等写入（P1）。
- [x] **用户菜单落地**：Settings / Data & Export / Sign Out 已接真实页面与登出；语言切换位于 Settings。WeRead connection 本轮跳过。
- [ ] **日期与类型标签本地化**：书架/片段日期月份缩写与 `FragmentType`（Highlight / Margin note / Reflection）仍为英文；后者还烘焙进 3D 卡面纹理（README RECEIPT / ORDER / SUBTOTAL / TOTAL 等小票文案亦为英文装饰），切换语言需同步处理，暂保留。中文书名/书摘的**断行**已在 `three/cardTexture.ts` 修复（CJK 逐字断行），字号也已放大。
- [x] **书籍创建 UI**：书架头部「＋ ADD BOOK」双栏弹层（标题/作者/ISBN/页数/语言/状态/简介 + 封面抓取/上传），走 `booksApi.create`；开卷详情已支持删除书籍。待补：编辑已有书籍其他字段、封面上传后的媒体对象存储。
- [ ] **书架/档案加载更多**：当前书架只渲染前 18 本（档案已改为全量列表滚动），`booksApi.list` 一次拉 100 条；超过后需分页/懒加载。
- [x] **封面策略（混合）**：ISBN→**豆瓣优先、当当兜底**（国内可达，均需浏览器 UA，豆瓣图需 `Referer`）+ 上传 + 占位回退；同源 `/api/v1/covers/{uuid}` 提供，详情页可替换。已移除被墙的 Google Books/OpenLibrary 源（2026-12-07）。剩余 P1：Pillow 降采样/重编码（当前原样存，6MB 上限）、豆瓣/当当需限频+超时+失败回退（反爬可能随时失效）、媒体目录换 S3 兼容对象存储。
- [x] **Circulation Deck**：已接 `/deck`（scope/sort/focus/thread/book），匿名回退 `previewFragments`。
- [ ] **草稿存储**：Capture 草稿用 `localStorage`（`margin.capture.draft.v1`），PRD 原为 IndexedDB；后续若需多草稿/大文本再迁移。
- [x] **片段删除入口**：Capture 最近捕获详情与 Circulation 票据详情均已接入删除（软删除 `deleted_at`，二次确认；首页 3D 小票不加，未登录预览不显示）。剩余 Capture 交互增强：片段编辑、标签与心情录入、AI 纳入开关（`include_in_ai`）尚未在界面暴露；API 已支持。
- [x] **阅读记录 / 连接**：reading-log API 与 Fragment–Connection 已实现；Archive 统计与首页线索重排已使用。
- [x] **首页重逢**：Home 已接重逢批次与 pin/snooze/unsnooze；浮出策略使用 `last_surfaced_at`/`snoozed_until`。
- [x] **i18n**：已实现 EN / zh-CN 全站即时切换（`lib/i18n.tsx`），登录后持久化到 `/me`；品牌名保留英文。
- [x] **虚拟排版书封**：`lib/virtualCover.ts` 生成 data-URI SVG（按书名/作者、自适应字号、中文逐字断行、三套纸色），经 `toShelfBook` 全站生效，替代固定 `cover-XX.jpg` 回退；真实书封仍走 ISBN 抓取/上传。
- [x] **Thought Deck 重设计**：全量池 + 1:1/1:N 连线 + 关系/备注 + `#2E4C8C` 线程 SVGs，保留 3D 倾斜；修复拖动跟随鼠标 bug。
- [x] **全站配色基蓝**：克莱因蓝移除，统一 YINMIN BLUE `#2E4C8C`（`home.css` token 改定）。
- [x] **配色主题系统（可切换）**：Settings「配色方案」可选 4 套预设（sandstone/macaron/dusk/neon）+ 原味默认（margin）+ 自定义 4 色；规则=3 纸色 + 最深作连线/强调色，卡纸文字按对比度自动取色（<4.5 回退近黑/近白）。`lib/color.ts` + `lib/theme.tsx`（`ThemeProvider/useTheme`，localStorage `margin.theme`，`PATCH /me` 跨设备同步，写 `<html>` 的 `--thread/--cobalt/--cyan/--mint/--cyan-bright`）。已接入首页 3D 小票、Thought Deck 卡牌、虚拟书封三处。后端 `User.theme` JSON + 迁移 `20261207_0002`。
- [x] **界面默认英文**：`margin.locale.v2`，去掉按账号 locale 自动切换；数据保持库内中文。
- [ ] **自定义配色对比度提示**：当前自定义 4 色若全部偏亮/相近，自动取墨会回退近黑/近白但纸色之间区分度可能不足；后续可在 Settings 对低于阈值的组合给出提示（非阻塞）。
- [x] **中文示例数据**：`seed_demo.py` 全中文（书籍/片段/连线/会话），demo 用户 `locale=zh-CN`，已重跑落库。
- [ ] **Circulation 关系类型统一**：前端芯片为 `related/extends/contrast/cause`，后端 `Connection.relation_type` 为自由字符串；历史/外部数据可能有旧值（如 `same_theme`），如需展示标签需前后端对齐词表。
- [ ] **首页换一批分页**：`homeApi.next` 目前循环当前池；库内片段量大后应结合 `last_surfaced_at` 真正轮播未看过的片段（后端策略已有，前端无需改）。
- [ ] **新书自动抓封面耗时**：`AddBookOverlay` 提交时若无手动封面会同步抓取（ISBN→书名，每源 8s 超时），离线/全部未命中时可能让「提交」等待 10–20s。后续可缩短超时、并行探测或改为后台异步补封面（非阻塞）。
- [x] **V3.6 质量 / 可玩性 / 视觉增强（2026-12-19）**：后端 LIKE 转义与字段校验、删书不再毁片段/阅读记录（迁移 `20261219_0003`）、archive 全量片段与确认连接统计、首页隐藏片段恢复；前端统一 `useDialog` 弹层、详情关联线索、Capture 笔记模式与草稿修复、Archive 搜索/筛选/排序、BookArchive 状态切换/统计/封面管理（阅读记录展示随后按 K 要求移除）、Thought Deck 深链（focus/seed/thread_id/book_id）/视图控制/焦点定位/空态/自适应平移（排序切换随后按 K 反馈移除，默认时间顺序）、Search/Reports/Settings/MarginNav 修复；测试后端 72 项、前端 tsc/ESLint/Vitest/build 全绿。回滚基线：`D:\KippyLeafie-baseline-20261219.tar.gz`。
- [ ] **V3.6 浏览器实机走查 / E2E**：本轮仅完成静态检查、单元测试与生产构建，未启动本地服务做实机交互走查（尤其 Thought Deck 焦点投影定位、3D 小票纹理、移动端布局）；待 K 启动环境验收，后续用 Playwright 固化关键流程。
- [ ] **未使用的旧场景组件**：`apps/web/src/components/archive/ArchiveScene.tsx`、`apps/web/src/components/archive/ReceiptWall.tsx`、`apps/web/src/components/bookshelf/BookshelfScene.tsx`、`apps/web/src/components/DriftField.tsx` 当前未被任何页面 import（不参与打包）。是否删除需先征得 K 同意。
- [ ] **Thought Deck focus 深链与 limit=100**：全量池载入时 `focus` 仅本地高亮/定位；当片段总数超过 100 条时焦点片段可能不在首批结果中（后续可请求时后端把 focus 置顶或局部加载邻域）。
- [ ] **阅读记录入口**：按 K 要求（2026-12-19）BookArchive 已移除阅读记录列表与统计展示；`/books/{id}/reading-logs` 等接口保留，录入/编辑 UI 尚未暴露。

## 立即修正（非 P1，随阶段1 处理）

- [x] **Demo 数据种子**：`services/api/scripts/seed_demo.py`（幂等）写入 12 书/22 片段/17 阅读记录/4 关联/1 会话；已对 Docker Postgres 验证（2026-12-05）；2026-12-07 起改为**全中文**（书籍/片段/连线/会话 + `locale=zh-CN`），已重跑落库。
- [x] 后端 CORS 增加 `http://localhost:3000`（已完成）。
- [x] 本地 Vite `/api` 代理指向 `http://localhost:8000`（已完成）；Nginx `/api/` 反代 `api:8000` 使 Cookie 同源（已完成）。
- [ ] EmbeddingChunk / Integration / ImportJob / ExternalRecordMap 表：随阶段5/7 引入。
- [x] 登录/注册 UI：已完成，复用现有杂志语法（`/auth`，MarginNav 用户菜单接入真实登录/登出）。
- [ ] Alembic `64d080ab898b` 迁移在真实 Postgres 实跑验证（Docker daemon 启动后）。

## Git 存档节点（由 K 本人执行，我不运行 git 写操作）

- **节点 A**：前端基线 commit + 标签 `frontend-baseline-2026-12-02`。
- **节点 B**：核心闭环 commit `feat: connect MARGIN core archive backend`。
- **节点 C**：完整版本 commit + 标签 `v1.0.0`。
- 禁止上传：`.env`、真实 Key、MCP URL、Cookie、数据库文件、真实个人记录。
