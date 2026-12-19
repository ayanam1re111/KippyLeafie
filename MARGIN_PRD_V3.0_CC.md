# MARGIN PRD V3.0
## 当前定稿前端驱动的产品与后端实现规格

**版本**：V3.0  
**日期**：2026-12-02  
**读者**：Claude Code（CC）及后续维护 Agent  
**目标**：在保留当前定稿前端视觉与 3D 体验的基础上，建立真实、连贯、可持续使用的 MARGIN 产品与后端。

---

## 0. 本文档的决策原则

本 PRD 综合当前 ZIP 前端源码、2026-12-02 前端录屏、《MARGIN 前端全展示》、视觉概念 V3.0 与旧 PRD V2.0。出现冲突时按以下规则裁决：

1. **当前前端决定视觉基线和主要页面结构，不决定所有功能细节。** 现有按钮、图标、占位内容只是原型线索，不能因为已经画出来就必须实现。
2. **视觉概念 V3.0 决定产品理念。** MARGIN 是“阅读的余像”：让用户重新遇见过去的想法，追溯它的来源，并与现在的自己产生新的联系。
3. **旧 PRD 只继承仍然有价值的能力。** 保留数据持久化、阅读记录、Agent/RAG、报告、微信读书只读导入、隐私与 GitHub 交付；不继承与当前品牌方向冲突的旧视觉角色设定、复杂 Collections 或不必要的管理功能。
4. **功能优先服务于体验闭环。** 用户应能自然完成“遇见旧想法 → 看见来源 → 发现关联 → 与 AI 讨论 → 写下新的想法”，不需要先学习复杂的知识管理方法。

CC 应作为自主负责产品落地的 Agent 工作：主动阅读现有代码、完成必要的数据建模与重构、打通真实流程、补齐测试和文档。不要频繁停下来提交阶段计划或索要常规确认；只有涉及真实外部凭据、付费服务、不可逆数据操作或产品方向无法合理推断时才向用户确认。

## 1. 产品定义

### 1.1 核心定位

MARGIN 不是电子书阅读器，也不是以书籍数量、打卡或任务为中心的阅读管理工具。它是一座持续生长的私人思想档案馆：书籍是思想发生的来源坐标，书摘和随记是留下的痕迹，时间让旧内容重新浮现，真实关系让不同年代的想法彼此照亮，MARGIN AI 帮助用户听见这些回声。

**核心表达：The book ends. The thought keeps moving.**

### 1.2 核心对象

- **Book**：思想的来源坐标，不是产品唯一主角。
- **Fragment**：最重要的数据对象。包括书摘、边注、反思和独立想法；它们在 Home、Deck、Book Archive、AI 和 Reports 中始终是同一份真实记录。
- **Connection**：两条思想之间真实、可解释的联系。可以由用户建立，也可以由 AI 提议，但 AI 提议不能冒充用户确认的关系。
- **Time**：让过去的记录重新出现、让同一观点呈现变化的维度。
- **MARGIN AI**：档案接收器和思想检索伙伴，不是虚构人格，不替用户创造经历或观点。

### 1.3 不做什么

- 不提供软件内电子书阅读器。
- 不做连续签到、阅读排行榜、强制阅读计时、每日任务或空白日期惩罚。
- 不强制用户填写心情、标签、页码、阅读时长、书籍关联或长篇总结。
- 不把用户的真实内容改写成 AI 文本后伪装成原始记录。
- 不为了视觉丰富制造虚假书籍、虚假书摘、虚假关联或虚假统计。
- 首版不做社交社区、多 Agent 协作、复杂知识图谱编辑器、复杂自定义书单系统。

## 2. 当前前端审查结论与功能修订

当前前端已经建立了清晰的视觉语言：DRIFT 旋转衣架与悬挂小票、BOOKSHELF 实体书架、双页 Book Archive、票据矩阵、Capture 编辑页和 MARGIN AI 对话页。3D 场景、真实书封、纸张卡片和空间转场应尽量保留。以下是功能层面的真实问题，CC 必须修复，而不是照搬原型状态。

| 当前实现 / 位置 | 问题 | V3.0 决策 |
|---|---|---|
| `data/*.ts`、各页面 `useState` | 书籍、碎片、最近记录、AI 会话和统计均为静态种子数据；没有真实 API、数据库、登录或持久化 | 以服务端数据为唯一事实来源；种子数据仅用于明确标记的 Demo 环境 |
| Home 的 `PRINT BATCH` | 只在前端打乱数组并递增本地数字，不是真正生成新批次 | 改为服务端生成可复现的重逢批次；批次号和出现历史持久化 |
| Fragment Detail 的 Pin / Follow / Hide | Pin、Hide 仅存在组件状态；Follow 只改变 banner 状态，没有真正显示关联记录 | Pin 持久化；Hide 改为可撤销的暂缓出现；Follow 必须展示真实关联或明确标记的 AI 建议 |
| Fragment Detail 五个并列操作 | `Turn the card / Pin / Follow / View source / Hide` 权重相同，操作过多 | 保留翻面、查看来源、发现关联为主要动作；Pin/Hide/Edit/Delete 收入轻量次级菜单 |
| Bookshelf 与 Archive | 书架点击打开 `OpenBookOverlay`，View All 列表却进入另一套 `/book/:slug` 静态详情；两套数据源 `books.ts` 与 `shelfDisplay.ts` 可能不一致；当前打开书籍只截取前 5 条 Fragment | 统一为唯一 Book Archive 数据与详情组件；书架和列表都进入同一书籍档案；代表性记录可预览，但必须能进入完整记录集 / Deck；保留空间转场与返回位置 |
| 书籍统计 | 当前展示 `197 BOOKS`，实际可见种子书籍仅 18 本，统计与列表不是同一数据源 | 所有数量必须由数据库查询得出；无数据时不显示伪造数量 |
| Capture | `SAVE CAPTURE` 只更新本地 recent 列表；Drafts、ISBN、Add Manually、Recent Captures 部分控件无实际行为；工具栏图标只是装饰 | 保存必须真实入库；最近记录可打开；草稿自动保存；未实现的图标和按钮删除，不保留空壳 |
| Capture 的 WeRead | 同一页面出现两处 Import from WeRead，入口重复；当前弹层只填入一条写死的示例文本 | 只保留一个导入入口；连接、预览、选择、导入走真实后端流程 |
| Capture 的表单 | 默认预填示例内容、书籍和标题，容易被误认为真实用户数据；书籍关联也显得必填 | 新建时为空白或轻量提示；正文是唯一必填项；书籍和其他元数据按记录类型选填 |
| `/circulation?seed=...` | Book Archive 传入 seed，但 Circulation 不读取 query，始终展示全部静态 fragments | Deck 必须读取 `focus`、`book`、`thread` 等上下文参数，并聚焦正确记录 |
| Margin AI | 会话列表是静态 seed；点击历史只改变选中态，不加载会话；发送消息会覆盖旧消息；回复是定时器生成的固定文案 | 持久化会话和消息；历史可恢复；消息追加；真实 Agent 流式回答、工具状态与来源引用 |
| MarginNav | Search 是不可点击 SVG；用户菜单中的 Profile、Account、Data & Sync 等没有动作；REPORTS 是无路由按钮 | Search 变为全局搜索；用户菜单只保留有效入口；Reports 建立真实页面与数据服务 |
| Archive 分类按钮 | 分类切换没有过滤行为，列表只展示 `slice(0, 10)` | 分类、搜索、排序和分页必须使用真实查询；不因前端截断而丢失数据 |
| i18n | 当前源码没有语言状态或翻译资源，文案硬编码英文 | 必须实现中英文切换，且偏好可持久化；详见第 8 节 |

### 2.1 需要明确的结构取舍

- 顶部导航保留当前五个主入口：**DRIFT / BOOKSHELF / CAPTURE / MARGIN AI / REPORTS**。
- **Thought Deck 不放入一级导航**。它是一个沉浸式探索空间，应从 Home 的碎片详情、Book Archive 或关联路径进入。这样用户不必理解额外的功能模块。
- 不额外增加独立 Journal 一级入口。当前 Capture 作为统一记录入口；独立想法通过 `thought` 类型保存，并可按时间回顾。避免 Capture 与 Journal 重复记录、重复导航。
- 设置不需要占据一级导航。由右上角用户入口打开，提供语言、隐私、连接、数据管理等必要设置。
- 全局 Search 是一个入口，统一搜索书籍和思想碎片，不为每个页面重复设计搜索功能。
- 旧 PRD 中的 Kippy 品牌角色不再作为 MARGIN AI 的交互主体；以当前 MARGIN AI 的“信号 / 档案接收器”方向为准。

## 3. 核心用户体验与功能规则

### 3.1 DRIFT / Home：与过去的自己重逢

Home 的主要任务不是展示最新内容，而是让用户偶然重新遇见有意义的旧记录。3D 衣架和小票是内容的呈现方式，所有小票必须来自数据库中的真实 Fragment。

**重逢批次**

- 默认展示 8 条 Fragment，与当前 8 个 3D 悬挂位对应；数量可配置，但前端不负责自行拼凑内容。
- `PRINT BATCH N°xx` 保留为品牌化操作，语义是“生成下一批重逢记录”，不是单纯随机洗牌。
- 服务端优先选择较久未出现、具有真实来源、内容完整的记录；尽量分散书籍、记录类型和时间，避免连续批次重复同一组内容。
- 被 Pin 的记录提高再次出现权重，但不应永久挤占全部位置；被 Hide 的记录在暂缓期内不进入 Home，但仍可在搜索和 Deck 中找到。
- 每个批次保存批次号、时间和 Fragment ID 列表。用户刷新页面时，当前批次应保持稳定；点击生成下一批后才切换。
- 数据不足时可以重复呈现，但必须避免短时间机械重复；不得生成虚构内容填满空位。

**碎片详情操作**

- **Turn over**：翻到用户自己的边注、后续理解或补充；原始书摘必须始终保留。
- **View source**：进入对应 Book Archive，并定位当前 Fragment；没有关联书籍时显示其真实来源信息，不伪造书籍。
- **Find echoes / Follow the thread**：展示已确认的 Connection；如果没有已确认关系，可请求 AI 提供候选，并标记“AI suggested”。用户可以查看，但只有明确确认后才建立持久关联。
- **Keep close**：将 Fragment 标记为 Pin，影响后续重逢权重。
- **Hide for now**：默认暂缓 30 天，可撤销；不是删除，也不影响搜索、Deck、报告和 AI 检索。
- 编辑和删除属于管理操作，放在次级菜单；删除需要确认，支持短暂撤销窗口更佳。

详情页不应把五个按钮平铺为同等重要的操作。主要交互围绕“翻面、追溯、发现关联”展开，其余操作收敛到次级菜单。

### 3.2 BOOKSHELF / Book Archive：书籍是思想的来源坐标

- 书籍状态支持 `Want to read / Reading / Finished`；状态修改轻量，不要求每日更新。
- 书架展示真实书籍封面和书籍信息；缺封面时使用克制的文字占位，不生成虚构封面。
- 支持全局搜索、状态筛选、基础排序。首版不实现复杂 Collections；标签可用于轻量筛选。
- `VIEW ALL` 进入完整档案列表，列表数据来自数据库，支持分页或按需加载；分类按钮必须真实生效。
- 点击书籍统一进入唯一 Book Archive。书架和 View All 不允许各自维护一套书籍详情。
- Book Archive 汇总：书籍信息、阅读状态、该书所有 Fragments、时间顺序和页码/章节位置；阅读记录不在书详情页展示。
- Reading Trace 同时保留两个维度：**记录时间**与**阅读位置**。有页码时按页码定位；没有页码时仍按时间呈现，不推算假页码。
- 允许从书籍档案打开该书专属 Deck，或带入当前书籍上下文向 MARGIN AI 提问。
- 不出现 Continue Reading 或电子书阅读器入口。书籍档案是回顾空间，不是阅读器。
- 书籍添加以最少字段为原则：书名必填，作者、封面、ISBN、出版社、总页数、简介均可选。在线搜索/ISBN 查询可辅助补全，但失败时仍可手动保存。

### 3.3 CAPTURE：让记录自然发生

Capture 是唯一的新增入口，只保留 Excerpt / Thought 两种模式（不再提供独立的 Note 模式；边注随 Excerpt 保存，独立想法使用 Thought），并重新定义字段与保存逻辑：

| 模式 | 用途 | 必填 | 可选 |
|---|---|---|---|
| Excerpt | 保存书中原文 | 摘录文本 | 书籍、页码/章节、自己的边注 |
| Thought | 独立想法或生活中的思考 | 正文 | 标题、书籍/Fragment 关联、标签、心情 |

规则：

- 用户只需写下正文即可保存；不强制标题、心情、标签、页码、书籍或日期补录。
- Excerpt 的原文与用户自己的边注分开存储，不能混在同一个字段里；原文不可被 AI 自动改写。
- Thought 可以完全独立于书籍存在，也可以关联一条旧 Fragment 或一本书。
- 输入过程中自动保存草稿；保存失败保留内容并提供重试。成功后给出轻量反馈，不强迫用户填写下一步。
- Recent Captures 必须能重新打开记录；未保存草稿应能恢复。不要显示写死的 Drafts 数量。
- 只保留一个 WeRead 导入入口。Book & Import 区域可提供书籍搜索、手动添加和导入；重复的导入按钮、无功能图标、重复 ISBN 操作应删除或合并。
- 搜索框已支持 title / author / ISBN 时，不再额外放置无明确用途的 Enter ISBN 按钮；搜索无结果时提供 `Add manually`。
- 暂不强制加入 OCR 拍照识别、情绪分析或复杂编辑器。它们不是 MARGIN 核心价值。

### 3.4 THOUGHT DECK / Circulation：让思想在同一张桌面相遇

Deck 是所有 Fragments 的统一探索空间，不复制数据。

- 默认显示全局 Fragments；从 Book Archive 进入时自动限定当前书籍；从 Fragment 进入时以该记录为焦点；从 Thread 进入时只突出该关联路径。
- 保留卡片透视、拖动、翻面和点击聚焦等 3D 体验。
- 卡片默认按时间顺序排列；当前书籍/当前线程由入口上下文自动决定，不提供排序切换或复杂筛选器（仅保留按书籍过滤与「把焦点卡片移回中央 / CENTER THE FOCUS CARD」定位按钮）。
- 两张卡片靠近或选择 Connect 时，先展示双方内容和关联理由，再由用户确认建立 Connection。
- Connect 模式必须常驻分步引导（选起点 → 选终点 → 选关系并确认）、在卡片上标出起点/终点；已连接的两张卡不可重复建立，并给出明确提示。
- Deck 的 URL 必须支持深链：使用 `focus=<fragment_id>`、`book_id=<book_id>`、`thread_id=<fragment_id>` 等上下文参数；关闭后回到来源页面、滚动位置和焦点状态。
- 修复当前 `/circulation?seed=...` 参数未读取的问题；不得再让用户从一本书进入后看到不相关的全局静态卡片。

### 3.5 MARGIN AI：向自己的档案调频

**对话体验**

- 会话、消息、标题、创建时间和最近活动时间必须持久化。
- 点击历史会话必须加载完整消息；New Chat 创建新会话；新消息追加，不得覆盖旧消息。
- 支持流式输出，前端能够显示检索、工具调用、生成和完成状态；失败时保留用户输入并允许重试。
- 从 Fragment / Book Archive / Deck 进入 AI 时，自动携带对应记录、书籍或选中卡片作为上下文，不要求用户重新描述。
- 默认检索范围为用户自己的档案。可以提供紧凑的上下文切换：Across archive / This book / Selected thoughts；从具体页面进入时自动选择合适范围。
- 视觉概念中的 Across books、By theme、Through time、This book 可作为 Agent 的检索视角，但不必做成四个必须手动选择的复杂频道。

**RAG 与引用**

- 检索对象包括用户自己的书摘、边注、反思、独立想法、书籍元数据和阅读记录；日记/私密 Thought 是否参与检索由用户设置控制。
- 使用关键词 + 向量混合检索，结合书籍、标签、时间和来源元数据重排。
- 回答中每个个人档案结论尽可能附上可点击来源：书名、页码/章节、记录时间和 Fragment ID；点击直接打开原始记录。
- 没有检索到可靠记录时明确说明“没有在你的档案中找到”，不得编造书摘、书名、用户观点或引用。
- 只索引用户主动保存的内容，不默认抓取整本电子书全文。

**工具权限**

- 只读工具可直接执行：搜索书籍、查询书籍详情、搜索 Fragments、读取已确认关系、读取阅读统计。
- 写入工具先生成草稿并展示目标和内容，用户确认后保存：创建 Fragment、补充边注、修改阅读进度。
- 删除、账号连接、外部导入不得由 Agent 自行执行；必须由用户主动操作。
- AI 发现的关联只能作为建议；未经用户确认不能写入正式 Connection。

**Memory**

- 会话上下文是短期记忆；用户明确确认的长期偏好可以单独保存。
- AI 从记录中推断出的主题、兴趣和观点必须标为候选，并附来源；不得把一次性情绪或单条观点永久写成用户画像。
- 优先从真实 Fragment 动态检索，不要为了“有 Memory 功能”重复保存大量派生文本。

### 3.6 REPORTS：回看思想如何随时间变化

Reports 是当前导航中已出现但尚未实现的核心页面，必须有真实数据支持。

- 支持月度和年度视角；以时间轨迹、真实书籍、代表性 Fragments、重复出现的主题和阅读节奏为主，不做通用 KPI 卡片墙。
- 客观统计包括：新增/完成书籍、阅读记录数、可核实的阅读时长和 Fragment 数量；不在报告中展示标签分布。
- 未填写阅读时长时显示“未记录”，不得按 0 分钟处理；数据不足时明确说明，不生成虚假趋势。
- AI 洞察与客观统计分开呈现。每条 AI 洞察需有来源 Fragment/Book，可点击回到原始档案。
- Recurring Themes 可从标签与语义聚类中发现，但 AI 归纳必须标记为观察/推测，不冒充用户确认的主题。
- 报告可生成快照，避免历史报告因后续数据变化而无提示地改变；重新生成时保留版本时间。
- 分享卡片与图片导出可后续增强，不阻塞报告核心能力。

### 3.7 全局搜索与设置

**全局搜索**：右上角搜索图标必须成为可用入口，统一搜索 Book 与 Fragment 的标题、正文、作者、标签和来源；结果分组展示，点击进入对应档案并定位记录。不另建重复搜索页面。

**用户菜单 / Settings**：收敛为有效项目：Language、Account、Privacy & AI、WeRead connection、Data export/delete、Sign out。不要保留无实际功能的菜单项。

## 4. 数据模型与事实来源

采用统一数据模型，所有用户私有数据均有 `user_id`。ID 使用 UUID；时间统一存 UTC，前端按用户 locale 显示。

| 实体 | 核心字段 / 规则 |
|---|---|
| `User` | `id, email, display_name, locale, created_at`；`locale` 支持 `en`、`zh-CN` |
| `Book` | `id, user_id, title, author, cover_url, isbn, publisher, description, language, total_pages, status, started_at, finished_at, source, external_id, created_at, updated_at`；用户手动修改字段与外部导入字段分开保存 |
| `Fragment` | `id, user_id, kind, title, excerpt_text, content_text, book_id?, page?, chapter?, tags, mood?, source_type, external_id?, include_in_ai, is_pinned, snoozed_until, last_surfaced_at, created_at, updated_at, deleted_at` |
| `ReadingLog` | `id, user_id, book_id, date, progress_page?, progress_percent?, duration_minutes?, note?`；页数未知时可只存百分比；所有记录字段可选 |
| `Connection` | `id, user_id, from_fragment_id, to_fragment_id, relation_type, explanation, origin(manual/ai), status(suggested/confirmed/dismissed), created_at`；同一对记录不能重复建边 |
| `HomeBatch` | `id, user_id, batch_no, fragment_ids, created_at`；保存每次重逢的真实内容与顺序 |
| `Conversation / Message` | 会话、消息顺序、角色、正文、上下文来源、工具调用摘要、引用来源、时间和状态 |
| `UserMemory` | 仅存用户明确确认的长期偏好/事实；记录来源、确认时间和可删除状态 |
| `EmbeddingChunk` | `user_id, source_type, source_id, chunk_text, embedding, metadata`；仅为派生索引，源记录删除后必须同步删除 |
| `ReportSnapshot` | `user_id, period_type, period_key, metrics_json, insights, source_refs, generated_at, version` |
| `Integration / ImportJob` | 外部连接状态、加密凭据引用、导入批次、进度、成功/失败摘要和重试信息 |
| `ExternalRecordMap` | `user_id, provider, external_id, local_type, local_id, imported_at, last_seen_at`；用于幂等导入和来源追溯 |

### 4.1 Fragment 的统一规则

`Fragment` 是全站统一的“思想票据”对象，不再把 BookNote、JournalEntry、Reflection 分散成互不相通的数据孤岛。用 `kind` 区分：

- `highlight`：原文摘录；`excerpt_text` 必填，`content_text` 可保存用户边注。
- `note`：用户边注或记录；`content_text` 必填，可关联书籍或另一条 Fragment。
- `reflection`：对某段阅读或经历的反思；`content_text` 必填，可选 `excerpt_text` 和来源。
- `thought`：独立想法；`content_text` 必填，允许完全不关联书籍。

至少 `excerpt_text` 或 `content_text` 有一项非空。卡片正面优先显示原文摘录，否则显示用户正文；背面显示用户边注/后续理解。原文和用户文本必须分字段保存。`mood`、`tags`、`page`、`book_id` 均非必填。

独立 Journal 不单独建一套重复数据表；它是按日期浏览的 `thought` / `reflection` Fragment。若未来确实需要复杂日记附件，再扩展媒体字段，不提前引入复杂日记系统。

### 4.2 数据一致性

- 所有页面、Home 批次、Deck、AI 引用和 Reports 必须读取同一份 Book / Fragment 数据。
- 数据库只保存业务事实和稳定 ID；3D 坐标、相机、动画、票据配色和 `variant` 等表现细节默认由前端根据数据映射，不把视觉参数混入核心业务表。
- 书籍外部元数据与用户编辑内容分开保存；WeRead 同步不能覆盖用户手动修改。
- 删除 Fragment 时同步删除向量索引、关联边、相关缓存和引用入口；删除 Book 时先说明关联 Fragments 的处理方式，默认优先保留用户记录并解除书籍关联，而不是级联误删。
- 所有列表、统计、批次号和报告数字必须由真实数据计算，不使用静态常量。
- Demo 数据必须明确标注，不得混入真实用户数据或公开仓库演示。

## 5. 后端架构与 API

### 5.1 技术原则

采用**模块化单体（Modular Monolith）**，不提前拆微服务。

- 后端：Python + FastAPI。
- 数据库：PostgreSQL；向量检索使用 pgvector，不额外引入独立向量数据库。
- ORM / 迁移 / 校验：SQLAlchemy 2、Alembic、Pydantic。
- Agent：单 Agent + 工具注册 + 明确状态流；先用轻量编排，只有确实需要持久化复杂多步状态时再引入 LangGraph。
- 模型：LLM、Embedding 使用 Provider Adapter，模型供应商可替换；密钥仅在服务端环境变量/Secret 中。
- WeRead：服务端 MCP Client 封装成 Connector，前端不直接连接 MCP。
- 对话：使用 SSE 流式返回，带 message、tool status、citation 等结构化事件。
- 前端离线草稿：IndexedDB；服务端 PostgreSQL 是登录后的主数据源。首版只实现必要的草稿恢复和失败重试，不先做复杂离线协同。
- 图片：开发环境本地存储；部署后可换 S3 兼容存储。
- 测试：Pytest + Playwright。不要引入 Redis、Kafka、微服务或多 Agent，除非真实负载证明必要。

### 5.2 后端模块

`auth / users`、`books`、`fragments`、`connections`、`resurfacing`、`deck`、`search`、`agent`、`reports`、`integrations/weread`、`sync`、`media`。模块内部清晰分层：API → service/domain → repository/model；Agent 工具只能调用 service 层，不允许绕过权限直接拼 SQL。

### 5.3 API 资源建议

统一前缀 `/api/v1`，使用 REST；Agent 消息接口支持 SSE。

| 资源 | 关键接口 | 职责 |
|---|---|---|
| Me / Settings | `GET/PATCH /me` | 用户资料、语言、隐私和 AI 检索偏好 |
| Books | `GET/POST /books`、`GET/PATCH/DELETE /books/{id}`、`GET /books/{id}/archive` | 书籍 CRUD、搜索筛选、档案聚合 |
| Reading | `GET/POST /books/{id}/reading-logs`、`PATCH/DELETE /reading-logs/{id}` | 阅读进度与可选阅读记录 |
| Fragments | `GET/POST /fragments`、`GET/PATCH/DELETE /fragments/{id}` | 统一思想记录 CRUD |
| Connections | `GET /fragments/{id}/connections`、`POST /connections`、`PATCH /connections/{id}` | 查询、建立、确认或忽略关联 |
| Resurfacing | `POST /home/batches/next`、`POST /fragments/{id}/pin`、`POST /fragments/{id}/snooze` | 重逢批次、Pin、暂缓出现 |
| Deck | `GET /deck?scope=&focus=&book_id=&thread_id=&sort=` | 全局或上下文卡片集合 |
| Search | `GET /search?q=&types=` | 全局搜索书籍和思想碎片 |
| Agent | `GET/POST /agent/conversations`、`GET /agent/conversations/{id}`、`POST /agent/conversations/{id}/messages` | 会话、消息和流式回答 |
| Agent Actions | `POST /agent/actions/{id}/confirm`、`POST /agent/actions/{id}/reject` | 用户确认写入类工具操作 |
| Reports | `GET /reports?period=&date=`、`POST /reports/generate` | 月度/年度报告与快照 |
| WeRead | `/integrations/weread/status`、`/connect`、`/preview`、`/import` | 连接、预览、只读导入 |
| Import Jobs | `GET /import-jobs/{id}`、`POST /import-jobs/{id}/retry` | 导入进度、失败明细与重试 |
| Sync | `/sync/changes`、`/sync/push` | 必要的本地待同步数据和幂等写入 |

所有接口使用统一错误结构（`code / message_key / details / request_id`）。后端返回稳定错误码，前端按当前语言翻译，不要在后端硬编码只适用于某种语言的 UI 文案。

### 5.4 核心关系

`User 1:N Book / Fragment / ReadingLog / Conversation / ReportSnapshot / Integration`；`Book 1:N Fragment / ReadingLog`；`Fragment M:N Fragment` 通过 `Connection`；`Conversation 1:N Message`；`Fragment 1:N EmbeddingChunk`；`HomeBatch M:N Fragment`。所有关联必须在当前用户范围内校验。

## 6. 中英文切换（必须保留）

- 支持 `English` 与 `简体中文（zh-CN）` 两种完整界面语言。
- 首次访问可参考浏览器语言初始化；用户主动选择后，以用户选择为准。
- 语言切换放在右上角用户菜单或 Settings 内，显示清晰的 `EN / 中文` 选项；切换即时生效，不要求重新登录或刷新页面。
- 登录后保存到 `User.locale`；未登录阶段保存在本地，登录后合并到用户偏好。
- 所有界面文本必须走 i18n 字典：导航、按钮、表单标签、空状态、提示、校验、错误、加载状态、导入状态、Agent 工具状态和报告标签。禁止在业务组件中继续散落硬编码 UI 文案。
- 日期、时间、数字按 locale 格式化；书名、作者、原文摘录和用户自己写下的内容保持原样，不自动翻译。
- MARGIN、DRIFT、BOOKSHELF、CAPTURE 等品牌/空间名称可以保留英文标识，但说明性文案必须随语言切换。
- MARGIN AI 默认用用户选择的语言回答；若用户在问题中明确要求另一种语言，遵从该次要求，但不擅自更改界面语言。

## 7. 微信读书导入

保留当前 Capture 中的 WeRead 入口，但将其作为可选外部数据连接，不让 MARGIN 的核心功能依赖它。

1. 用户主动发起连接并提供/授权自己的 MCP 连接方式；服务端安全保存凭据。
2. 服务端验证 MCP 初始化、工具列表和必要的读取能力。
3. 先预览可导入的书籍、进度、划线、书摘和个人笔记；用户选择全量或部分导入。
4. 通过 `provider + external_id` 幂等匹配；没有稳定 ID 时只给出重复候选，不自动错误合并。
5. 导入方向为 WeRead → MARGIN，只读；不向微信读书写回，不默认后台定时抓取。
6. 单条失败不影响整批任务；记录失败原因并允许重试。
7. 导入记录标记来源，进入书架、Fragment、Deck 和 RAG；AI 回答能够识别其来源。
8. 若 API Key、MCP Server 或上游接口不可用，手动添加和手动记录仍然完整可用。

API Key、Cookie、MCP URL 均属于敏感凭据，不得出现在前端源码、日志、截图、README 或 Git 历史。优先使用官方支持的授权路径；社区 MCP Server 的能力和条款必须在接入时重新核验，不把旧 PRD 的预研结论当作当前可用性保证。

## 8. 隐私、安全与同步

- 默认私有；书籍、Fragments、会话、报告、连接和导入任务均按 `user_id` 隔离。
- 后端每次请求从认证上下文获取用户身份，Repository 查询强制附加用户范围；不能依赖前端隐藏按钮。
- 使用成熟认证方案，不自行实现密码加密；Cookie / Session 使用安全配置。
- API Key、MCP 凭据加密保存；前端永远不接触模型供应商密钥。
- 日记类 Thought 默认可设置为不参与 AI 检索；设置关闭后不得进入 RAG 索引和 Agent 上下文。
- Agent 不能越权访问其他用户内容；写入需用户确认，删除不得由 Agent 自动执行。
- 日志只记录 request_id、错误码、耗时、模型/token 费用摘要和工具执行摘要，不记录完整私密正文、API Key、Cookie 或 MCP URL。
- 草稿自动保存；断网时不丢输入。网络恢复后可重试待提交操作；写入使用 UUID/幂等键避免重复。
- 提供个人数据导出和删除。删除操作需说明影响范围，并同步清理向量索引、媒体引用、缓存和报告派生数据。

## 9. 优先级与完成标准

### P0：必须形成真实可用闭环

- 账号与用户数据隔离；PostgreSQL 持久化。
- Book / Fragment / ReadingLog 的基础增删改查。
- Home 重逢批次、Pin、Hide、真实来源和关联路径。
- Bookshelf、View All、Book Archive 统一数据和导航。
- Capture 两种模式（Excerpt / Thought）、自动草稿、真实保存和最近记录回看。
- Thought Deck 的上下文进入、聚焦、翻面和关系展示。
- MARGIN AI 会话持久化、个人资料检索、可点击来源和写入确认。
- 中英文完整切换与偏好持久化。
- Reports 月度/年度基础数据和真实洞察来源。
- 全局搜索与有效的用户设置入口。

### P1：核心闭环稳定后接入

- WeRead MCP 连接、导入预览、只读导入和失败重试。
- 更完整的离线同步与多端冲突处理。
- AI 关联建议、主题聚类与更细的阅读轨迹。
- 分享卡片、图片附件和更丰富的书籍元数据补全。

### 暂缓

- 书籍封面 OCR、复杂 Collections、复杂标签体系、多 Agent、社交、自动定时 WeRead 同步、完整移动端 App。除非用户明确提出，不要主动扩张范围。

### 必须通过的真实用户流程

1. **重逢流程**：Home 生成批次 → 打开一条 Fragment → 翻面看到自己的边注 → View source 进入正确 Book Archive → 返回时恢复原位置。
2. **思想连接流程**：Fragment → Follow thread → 显示真实关联 → 打开另一条记录 → 可进入 Deck 或向 AI 提问。
3. **新增流程**：Capture 只写一段文字即可保存 → 刷新页面仍存在 → 在 Recent Captures、Home 或 Deck 中找到同一条记录。
4. **书籍流程**：新增一本书 → 书架显示真实书封/占位 → 点击进入唯一 Book Archive → 看到该书关联 Fragments → 从该书上下文打开 Deck / AI。
5. **Agent 流程**：新建会话 → 多轮对话不丢失 → AI 检索真实个人记录 → 回答附可点击来源 → 用户点击来源回到原记录。
6. **报告流程**：生成月/年报告 → 统计与数据库聚合一致 → AI 洞察标记为 AI 观察并附来源；数据不足时明确说明。
7. **语言流程**：切换 EN / 中文 → 全站文案即时切换 → 刷新和重新登录后仍保留偏好；用户自己的原文不被翻译。
8. **导入流程**：WeRead 导入同一批数据两次不重复创建；单条失败可重试；用户手动修改的字段不被外部同步覆盖。

质量底线：零跨用户数据访问；无死按钮；无静态假统计；无伪造引用；无丢失用户输入；核心操作在桌面和移动端均可完成。3D 性能不足或 WebGL 不可用时应降级为可用的轻量视图，但数据、搜索、保存和导航不能失效。

## 10. CC 执行与 GitHub 存档要求

### 10.1 执行方式

- 先完整阅读当前仓库与本 PRD，再开始实现；不要重建一个与当前前端脱节的新项目。
- 以真实数据模型为中心连接现有页面；允许为消除死按钮、重复入口和错误流程而调整功能键及少量交互，不要为了“保持原样”保留缺陷。
- 优先完成端到端真实闭环，再补充边缘增强；不要把工作拆成大量需要人工验收的微阶段。
- 采用合理默认值自主推进。只有外部账号授权、真实密钥、付费 API、不可逆迁移或明显影响用户数据的决定才停下来确认。
- 每个核心模块实现时同步写测试；完成后实际运行测试和构建。未运行的测试不能声称通过。
- 不得将 Mock 数据伪装为真实数据；保留 Demo 模式时必须明确标记。

### 10.2 Git / GitHub 存档节点

**节点 A｜动工前基线存档**

- 对当前可运行前端做一次完整 Git commit，标签：`frontend-baseline-2026-12-02`。
- 推送到 GitHub，作为视觉与前端回退基线；后续后端接入在此基础上迭代，不覆盖原始基线。

**节点 B｜核心产品闭环存档**

- 当 Auth、数据库、Book/Fragment CRUD、Home、Bookshelf/Book Archive、Capture、Deck 和中英文切换已连接真实数据，关键流程测试通过后，统一 commit 并 push。
- 建议提交信息：`feat: connect MARGIN core archive backend`。

**节点 C｜完整产品版本存档**

- Agent/RAG/引用、Reports、设置与隐私、WeRead（若外部条件允许）、关键 E2E 测试和部署文档完成后，统一 commit、push，并打版本标签 `v1.0.0`。
- WeRead 若因上游凭据或服务不可用，不得伪造成功；保留可运行的 Connector 接口、状态说明和手动录入降级路径，不阻塞发布。

**Git 安全规则**

- `.env`、真实 API Key、MCP URL、Cookie、数据库文件、真实阅读记录、个人日记、私人截图和备份不得上传。
- 仓库只提交 `.env.example`、结构化 Demo 数据和不含个人隐私的截图。
- 在确认资源授权和个人数据脱敏前，GitHub 仓库先保持 Private；准备公开时再检查依赖许可证、素材来源和历史提交。
- 不需要每个小改动都 push；按上述三个可运行节点存档即可。

---

## 参考材料与取舍依据

- 《MARGIN 视觉概念与交互系统 V3.0》：产品理念与页面状态（第 2–6 页）、页面与交互规则（第 9–17 页），尤其是 Home 重逢、Book Archive、Thought Deck、MARGIN AI、Reports 和完整体验路径。
- 《MARGIN PRD V2.0》：核心数据、阅读记录、Agent/RAG、WeRead MCP、隐私、安全、技术架构和 GitHub 交付要求；其中与当前产品定位或前端结构冲突的部分已按 V3.0 重新裁决。
- 《MARGIN 前端全展示》与 2026-12-02 屏幕录制：当前首页、书架、打开的书籍、票据矩阵、Capture 与 MARGIN AI 的实际视觉和交互基线。
- `MARGIN_full_latest.zip`：当前 React / TypeScript / Three.js 前端源码；页面与数据结构以仓库现状为审查对象，不将静态 Mock 视为已实现的后端能力。
