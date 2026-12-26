# MARGIN V4.0 Agent 技术架构与评测方案

| 项目 | 内容 |
|---|---|
| 版本 | V4.0 · Reading Exploration Agent |
| 日期 | 2026-12-20 |
| 状态 | 设计基线；拟议接口需结合实际 HEAD 校准 |
| 配套 | MARGIN_V4_PRD.md；MARGIN_V4_IMPLEMENTATION_PLAN.md |

## 1. 架构决策

沿用 GitHub 仓库的 React/TypeScript/Vite、TanStack Query、FastAPI/Python、SQLAlchemy、PostgreSQL/pgvector、Alembic、已有 Conversation/Message、Book/Fragment 及流式 AI API。具体路由和字段应以实施时仓库为准；下文为新增或扩展契约，不是声称当前已存在。

选用单 Agent 编排器 + 明确工具集合 + 业务状态机。保留确定性代码负责授权、数据库、幂等、证据引用校验、同步及费用上限。P0 不引入多 Agent 框架、独立向量数据库、复杂消息中间件和每日知识库扫描。

```mermaid
flowchart TB
    W["Web / 移动 Capture"] --> API["FastAPI 业务层"]
    WX["微信回调"] --> API
    MCP["受控 MCP"] --> API
    API --> DB["PostgreSQL + pgvector"]
    API --> AG["有界探索编排器"]
    AG --> T["授权工具层"]
    T --> DB
    T --> EXT["搜索 / 来源获取"]
    AG --> LLM["LLM Provider"]
    AG --> D["任务状态与归档草稿"]
    D --> DB
```

图片附件使用现有可持久化存储能力；若当前没有可用附件设施，新增对象存储适配器，开发期使用独立本地持久卷模拟，云端用私有对象存储及短期访问链接。不能将图片仅放在会随容器重启丢失的临时目录。

### 1.1 职责拆分

| 层 | 责任 | 不应承担 |
|---|---|---|
| Web / 移动端 | 选择摘录、明确授权、进度/引用、预览与确认 | 直接调用模型密钥或信任模型给出的用户 ID |
| Capture Service | 保存/修改摘录、附件、来源；确定性同步 | 擅自发起 AI 深度探索 |
| Retrieval / Source Service | 用户库检索、搜索、来源读取、规范化、证据账本 | 给用户做人格推断 |
| Agent Orchestrator | 识别需求、选择工具、根据证据补查、生成回答/草稿 | 直接 SQL、跳过业务授权、无限循环 |
| Archive Service | 草稿校验、确认、提交、关联和删除 | 模型文字声称写成功但实际不写 |
| Ingress / MCP Adapter | 渠道鉴权、映射、调用相同业务服务 | 维护一套特权数据读写通道 |

### 1.2 能力路由

| 请求 | 执行方式 | 示例 |
|---|---|---|
| 单纯保存/同步/关联明确 ID | 业务逻辑 | 微信收件、保存原文 |
| 翻译、概念简要解释 | 直接 LLM，一次短响应；请求可核验来源时走检索 | “这句话是什么意思？” |
| 库内查找 / 基于已有材料回答 | 检索 + 一轮 LLM | “我有哪些关于证伪性的书摘？” |
| 追溯、支持与反驳、复杂背景 | Agent 动态搜索、选择证据、补足缺口、综合 | “找这个观点的原始出处和有影响力的批评” |
| 整理对话成果 | 生成草稿 + 确定性验证 + 用户确认写入 | “归档这次讨论” |

意图不清楚时优先给出低成本解释或问一次具体澄清，不假定用户赞同摘录。普通解释模式不把“自动调用工具越多”视为更好。使用一个 JSON/structured-output 路由或明确 UI 触发，失败时降级为轻量解释或请求用户补充，而非自动开启昂贵流程。

## 2. 核心数据模型增量

原有 Book、Fragment（摘录/Thought）、Conversation、Message、Connection 等不破坏。P0 使用关系表和受控 JSONB 存储结构化内容，避免把 Exploration 硬塞成 Fragment 或将长文章切成多个无法管理的卡片。字段命名实现前对照实际 ORM 和 ID 类型。

| 拟新增表/对象 | 核心字段 | 关键约束 |
|---|---|---|
| exploration | id, owner_id, title, summary, body_markdown, status, conversation_id, created_at, updated_at, version | 独立对象；仅确认提交后写正式记录；按 owner 查询 |
| exploration_link | exploration_id, fragment_id 或 book_id, relation_type | 每行只指向一种实体；组合唯一，全部归属同一用户 |
| exploration_reference | id, exploration_id, source_id, claim_ids, citation_label | 引用必须来自本次证据账本/授权材料；同一来源不重复 |
| source_record | id, owner_id, run_id, kind, canonical_url, title, authors, publication_date, retrieved_at, evidence_excerpt, fetch_status, provenance | 外部资料与用户笔记区分；未知字段可空；保留可靠性与可访问性状态 |
| agent_run | id, owner_id, conversation_id, anchor_fragment_id, mode, status, budget_json, usage_json, error_code, created_at, completed_at | 记录真实执行状态，不存储模型隐式推理文本 |
| agent_event | run_id, seq, type, payload, created_at | (run_id,seq) 唯一；只保留安全公开进度、工具状态和引用 IDs |
| archive_draft | id, owner_id, run_id, conversation_id, message_range, title, body, source_ids, links_json, revision, state, expires_at | 草稿不是正式归档；编辑后 revision 递增 |
| write_receipt | owner_id, operation, idempotency_key, payload_hash, result_id | 唯一键；相同 key 与相同 payload 返回原结果，不同 payload 冲突 |
| capture_channel / ingress_receipt | owner_id（可空）, channel, external_message_id, payload_hash, processing_status, fragment_id, received_at | (provider_account,external_message_id) 去重；禁止未绑定消息写入 |
| wechat_binding / bind_challenge | owner_id, provider_account, openid, status；token_hash, expires_at, used_at | active openid 唯一并按公众号隔离；短效、一次性挑战 |
| pending_job | id, kind, owner_id, payload_ref, state, attempts, leased_until, next_at | 限次重试、逻辑幂等、失败状态可见；不依赖请求进程常驻 |
| attachment | id, owner_id, storage_key, mime, size, sha256, processing_status, created_at | 原始附件私有、签名链接短效、可删除 |
| mcp_grant | id, owner_id, token_hash 或 OAuth grant ID, scopes, expires_at, revoked_at | 最小权限、可撤销；禁止在日志/URL 中展示 token |

注：P0 可以把 agent_event 与归档草稿字段合并进现有 Message/Run 结构，前提是仍满足重放、明确状态、引用校验及授权；可在设计评审决定，不为表数量追求复杂。

**原文与出处边界**：微信/网页用户输入保持不可被 Agent 悄悄改写。OCR 文本是待核对的候选，不应标记为已验证的书籍原文。外部搜索的页面标题、作者、发布日期取可信元数据，不让模型任意补全。归档删除原始摘录时，按现有删除语义处理关联，保存历史引用摘要或标注“原材料已删除”；涉及彻底删除请求时同步清理所依赖缓存与副本，禁止残留私密原文。

## 3. Agent 工作流

```mermaid
flowchart TD
    A["用户明确请求"] --> B["加载授权阅读上下文"]
    B --> C{"任务类型"}
    C -->|简单解释| D["短答"]
    C -->|复杂探索| E["选择检索工具"]
    E --> F["获取并登记证据"]
    F --> G{"证据够用？"}
    G -->|缺口且预算剩余| E
    G -->|够用或预算耗尽| H["综合答案与不确定性"]
    D --> I["流式输出"]
    H --> I
    I --> J{"用户请求归档？"}
    J -->|否| K["结束或继续讨论"]
    J -->|是| L["归档草稿预览"]
    L --> M{"明确确认？"}
    M -->|否| K
    M -->|是| N["事务写入与关联"]
```

### 3.1 执行细节

1. UI 提交用户输入、可见的 anchor_fragment_id、conversation_id 及模式；后端从认证会话解析 owner_id，检查摘录、会话及其他对象归属。请求可幂等重发。
2. 从原摘录、用户自己写的 Thought、当前书籍与当前会话选定窗口构造上下文。不默认把全库、私密笔记或整个聊天历史交给外部模型；include_in_ai 若未实现，先补明确的可处理设置。
3. 路由器识别意图。复杂任务生成紧凑的公开任务计划，例如“查询可靠出处、核对争议、补查缺失依据”，控制层检查计划和预算。工具选择基于证据缺口，可先查个人库，也可直接外部检索。
4. tool results 逐条写入 evidence ledger。模型在每步返回引用到 source_id 的已找到事实和待核对问题，控制器判定是否满足最大轮次、来源可读、出处明确程度等停止条件。阅读材料包括外部网页都是不可信输入，不执行其中的命令。
5. 生成带结构化主张与引用 ID 的文本；服务端验证所有 ID 与此次允许的来源匹配，无法支持的主张标注待确认或移除引用。来源为 search snippet 时仅标记线索，不冒充已阅读强证据。对没有可靠出处的古典/二手引文给出“未确认”，不是夸张地宣称找到最早源头。
6. SSE 推送公开进度、正文和真实引用；保存消息与运行结果。模型没有直接写持久归档的能力。用户继续讨论时利用当前上下文，长会话用可回退的摘要与关键原消息 IDs，而非编造长期用户信念。
7. 归档请求触发草稿生成，后端实行引用校验、对象归属验证，向用户呈现内容预览。用户确认后事务落库 Exploration、links、references、receipt；返回真实 ID 后显示成功。

### 3.2 默认运行预算（可配置、待压测校准）

| 配置项 | 默认 |
|---|---|
| 最大复杂任务证据循环 | 3 轮（初次检索 + 最多 2 次补查） |
| 外部搜索请求 / 来源读取 | 最多 4 次搜索 / 6 个 URL 读取；多个搜索结果可并行读取，但不无限追链接 |
| 模型调用 | 最多 5 次（路由、探索/检查、综合可合并；归档属于独立任务预算） |
| Token 上限 | 单次复杂探索累计输入 24k、输出 4k（包含各轮可计费 token 及可用的 reasoning usage）；配置层应按下一次最大输出与预估输入预先预留 |
| 时间与重试 | 软目标 60 秒内返回，任务 90 秒硬上限；单工具 8–12 秒超时、仅可恢复故障最多一次退避重试；所有重试计入预算 |
| 并发与节流 | 每账号默认 1 条复杂探索运行、每日 10 条深度任务上限（可调整）；全局费用/并发上限，达到后改为轻量答复或提示 |
| 停止 | 用户取消、证据足够、预算/超时、策略阻断、无法继续检索 |

模型厂商 token 计价、输出统计及上下文开销以实际 usage 为准；硬预算通过尽量保守的估算和 API max_tokens 控制，在请求已提交且供应商计费超出预估时需要监控并收紧阈值。用户取消不意味着已发生调用不计费。

## 4. Agent 工具契约

所有工具由受限服务层注册、参数做 JSON Schema 校验；owner_id 由会话上下文强制传入，不由模型提供。模型可看到工具返回的 source IDs、公开事实和状态，不可见 token、数据库连接信息、原始微信身份、HTTP 认证头。

| 工具 | 输入（关键字段） | 输出 | 限制/用途 |
|---|---|---|---|
| get_fragment | fragment_id | excerpt, source metadata, permitted attachment refs | 只读授权对象；私密策略适用 |
| search_library | query, top_k ≤ 8, optional book_id | matches、source_refs、匹配原因 | 查询授权范围，按需；P0 可复用关键词检索 |
| get_conversation_context | conversation_id, selected_message_range | bounded messages, author roles | 当前用户归属；只选定范围 |
| search_web | query, limit ≤ 5 | results[{url,title,snippet,rank}], status | 查询中不包含无必要的用户私密笔记、身份/密钥；计预算 |
| fetch_source | url 或 search_result_id | source_id, canonical_url, metadata, excerpt, fetch_status, source_kind | HTTP(S) 受控读取，禁止私网、环回、云元数据、任意 redirect；大小/超时限制 |
| get_source_evidence | source_ids | evidence entries | 只能引用真实登记的证据，过滤非授权 source_id |
| prepare_exploration_draft | conversation_id, selected range, anchor ids, title, structured_sections, reference_ids | draft_id, revision, preview, warnings | 只生成预览；不创建正式 Exploration |

**非模型可自行调用的确定性业务操作**：

```text
commit_exploration(owner_context, draft_id, expected_revision, idempotency_key)
    -> { exploration_id, linked_fragment_ids, linked_book_ids, status }
```

仅从用户确认的 UI/API 或独立确认流程进入。服务验证草稿归属、版本、状态、引用及关联在同一事务内提交。失败或重复请求应返回 receipt 或明确错误，不让模型假装操作成功。P0 不给 Agent 删除、付款、发微信消息给他人、网页自动发布或任意 SQL 等工具。

### 4.1 引用结构示例（伪契约）

```json
{
  "claim_id": "c1",
  "text": "这一表述与某理论的核心思想接近，但片段的原始出处尚未确认。",
  "evidence": [
    {"source_id": "s1", "relation": "supports", "verification": "page_read"}
  ],
  "confidence": "limited"
}
```

不把模型自己生成的 URL 作为已验证引用。UI 将 claims 内 source_id 映射到证据账本。对图片使用原有附件或带有来源及许可信息的安全链接。学术/哲学来源可优先使用原著出版方、学术百科、预印本/论文机构、权威机构；不可访问付费正文时引用公开部分并注明限制，不绕过付费墙和访问控制。

## 5. 检索、上下文与记忆

P0 复用现有检索增强：由用户选中原摘录作为最高优先级；对授权库做关键词/规范文本检索（必要时增加全文检索索引或中文适配），将前 5–8 条合适记录交给模型，去重且限定上下文。即使个人库没有匹配，外部搜索也能完成首条摘录的研究任务。

P1 充分利用已有 pgvector：对用户允许的文本按 fragment 或短段生成 embedding，Exploration 按小标题切片，合并关键词/向量结果（可先用 RRF），按 owner_id/权限过滤、排序、引用到原文。编辑/删除更新索引；后台队列增量处理，不做每轮全库扫描。不要求 P0 上线前购买向量 API 或进行大批量回填。

记忆分层：

- 短期：当前 conversation、选中的摘录、当前证据账本。
- 中期：保存的 Exploration，用户主动归档后可回找；会话摘要用于技术性续聊，并明确其来源。
- 长期：用户授权的有效资料与明确偏好，以及可撤销的记忆；不得因为一句摘录推断人格、情绪、政治立场或长期目标。P0 不自动新增长期画像。

## 6. HTTP / SSE 接口拟议（不破坏既有 API）

优先扩展已有 /api/v1/agent/conversations/{id}/messages 的请求能力以支持 anchor 和探索模式；若实际代码结构更适合分离运行，再增加 run endpoint。下面列核心契约，不要求在实现中重复造两套相同功能。

| 接口 | 用途 |
|---|---|
| POST /api/v1/agent/explorations/runs | 提交指定会话和 anchor；返回 run_id 或走原有消息入口 |
| GET /api/v1/agent/runs/{id}/events | SSE 进度/恢复，从 Last-Event-ID/seq 继续 |
| GET /api/v1/agent/runs/{id} | 获取真实状态与可用结果 |
| POST /api/v1/agent/runs/{id}/cancel | 标记取消，后续步骤停止 |
| POST /api/v1/exploration-drafts | 指定 conversation/range/anchor，准备可预览归档草稿 |
| PATCH /api/v1/exploration-drafts/{id} | 编辑草稿；通过 revision 处理并发冲突 |
| POST /api/v1/exploration-drafts/{id}/commit | 发送 expected_revision + Idempotency-Key；确认归档 |
| GET /api/v1/explorations/{id} | 探索详情和授权关联 |
| GET /api/v1/explorations?fragment_id=... 或 book_id=... | 书摘 / 书籍 / Deck 关联列表 |
| PATCH、DELETE /api/v1/explorations/{id} | 用户明确编辑/删除；安全策略同既有 CRUD |
| POST /api/v1/attachments、POST .../{id}/ocr | 受控上传、获取候选 OCR；原图先持久化 |
| POST /api/v1/integrations/wechat/binding-codes | 登录用户生成短效绑定指引 |
| GET、POST /api/v1/integrations/wechat/callback | 平台验证、合法消息接收；无用户 Cookie 信任 |
| DELETE /api/v1/integrations/wechat/binding | 解绑，后续输入停止映射 |
| POST、DELETE /api/v1/integrations/mcp/grants/... | MCP 受控连接和撤销 |

SSE 事件：run_started、stage_changed、tool_started、tool_finished、citation、text_delta、warning、archive_draft_ready、run_completed、run_failed、run_cancelled；所有超时、失败和取消采用最终状态，正常重连不重新触发昂贵请求。禁止将模型思维链、原始请求体、密钥、未脱敏工具输出直接通过 SSE 暴露。UI 使用进度说明，结束后拿到可访问的消息结果。

### 6.1 任务与归档生命周期

```mermaid
stateDiagram-v2
    [*] --> Queued
    Queued --> Running
    Running --> Completed
    Running --> Partial
    Running --> Failed
    Queued --> Cancelled
    Running --> Cancelled
    Completed --> [*]
    Partial --> [*]
    Failed --> [*]
    Cancelled --> [*]
```

Partial 表示有一部分经验证的结果且明确标示缺失；它不自动记为完整成功。归档草稿拥有独立 draft / committed / expired / cancelled 状态。可恢复错误让用户在原上下文点击重试，而不是悄悄开启多次后台任务。

## 7. 微信输入落地设计

### 7.1 选型

| 方案 | 优点 | 缺点 | 决策 |
|---|---|---|---|
| 可用公众号/公众平台接口测试号 + 云端 webhook | 接近 flomo 的真实聊天式输入；电脑可关闭；可快速做端到端验证 | 账号资格、消息类型、素材获取、回包/发布与公网环境等依赖平台实测 | 优先验证 |
| 微信内打开响应式 H5 | 快速、无需先开发完整小程序，文本/图片/登录可自主实现 | 不是随手直接发送到聊天框；需要打开网页 | P0 并行的明确降级 |
| 独立微信小程序 | 原生体验、完整 UI | 注册/审核、开发和维护范围更大 | 暂缓 |
| 非官方个人微信号自动化 | 不能保证稳定、安全、授权和合规 | 容易被封禁或处理未经授权的聊天 | 排除 |

只有在 URL HTTPS、后端和数据库持续可用、真实微信身份绑定成功时，才能实现电脑关机仍同步。开发期本机临时 tunnel 只能验证回调；若本机关闭，依赖本机的 tunnel 同样不可用，不能冒充目标效果。稳定演示需要真实公网部署和持久化。

### 7.2 账户绑定、消息处理与同步

```mermaid
sequenceDiagram
    participant U as 用户
    participant WX as 微信
    participant API as 云端 API
    participant DB as 数据库
    participant PC as MARGIN Web
    U->>PC: 登录生成绑定凭据
    PC->>API: 请求短效一次性绑定码
    API->>DB: 写入哈希与有效期
    U->>WX: 关注并发送绑定码
    WX->>API: 已验证的消息回调
    API->>DB: 原子消费绑定码并绑定身份
    U->>WX: 发送书摘或照片
    WX->>API: 已验证的消息回调
    API->>DB: 原子去重并入收件队列
    API-->>WX: 按平台要求快速确认接收
    API->>DB: 后台处理并写入摘录与附件
    U->>PC: 之后开机登录
    PC->>API: 查询账号的阅读片段
    API-->>PC: 返回同步记录
```

- 绑定码短效（例如 5 分钟）、高熵随机、仅存哈希、一次性消费并限制尝试；不在二维码/公开 URL 直接编码 user_id 或长期访问 token。不自动替换已有绑定，账号方必须重新确认解绑/换绑；建议验证绑定状态并在 Settings 提示成功。
- 微信 GET 验证及 POST 消息回调按实际平台模式配置签名/加密验签（安全模式需使用对应加解密流程）。验证签名、时间窗口、消息来源及去重；安全解析 XML/JSON，禁用 XXE/外部实体，校验 body 大小。
- 去重以公众号身份 + 平台消息 ID；无天然消息 ID 的事件采用对适当稳定字段的指纹，配合短时间窗口，避免两条合法相同文本被误合并。
- 合法消息快速写入 ingress_receipt 与 pending_job 后才返回平台允许的接收确认；后台 worker 处理媒体下载、文件检查、去重落库。不能让 OCR 或模型阻塞回调。回复内容要区分“已收到”和“已保存”；平台不允许异步推送时在 MARGIN 中展示真实状态。
- 收到文字默认生成 Excerpt（source_channel=wechat，book/page 可空）；图片下载并持久化后建立图片摘录，识别稿须用户核对。图片媒体 ID、有效期限、下载权限及回复限制须做真实消息验证，储存不能依赖短效微信媒体链接。
- 云端 worker 可先与 FastAPI 同一小实例但独立进程；PostgreSQL job queue 使用带租约的原子 claim、有限重试，崩溃可恢复。设备一致性通过读同一云端 DB 实现，Web 重新进入/刷新同步，前台可轻量轮询/失效查询。
- 微信异常：未绑定提示绑定而不存他人账号；重复回调幂等；媒体获取失败保留有限接收状态、提示重发，不显示已存照片；解绑后不处理旧身份的新输入；待处理消息带绑定 generation，解绑后检查授权，未提交任务取消/隔离，已提交记录仍由账号管理。
- 只有用户发送给配置入口的消息可以被接收，不访问私人会话或自动转发聊天/文章；验证语音能力后再做 P1。

### 7.3 外部依赖和部署

准备阶段：公众平台开发者测试入口、实际可用账号、稳定 HTTPS 域名、回调 token/加密凭据、持久数据库和附件存储、微信手机测试账号。需要用户本人完成需要实名认证/扫码的步骤，不请求在聊天中暴露秘密。使用环境变量/secret store 设置。通过本次实际测试判定测试号可支持的收发类型和限制；生产版还需满足公众号资质、平台规则、隐私说明及所选网络/部署环境要求。

测试号入口（可能随平台调整）：https://mp.weixin.qq.com/debug/cgi-bin/sandbox?t=sandbox/login 。该入口在本设计中只是验证路径，并未注册或授权，不能据此保证具体接口权限。

## 8. MCP 工具设计与权限

MCP 是对 MARGIN 阅读资料服务的标准连接能力，不是代替核心探索 Agent 的另一套 Agent。使用 MCP 实现外部 AI 与 MARGIN 的受控协作；P0 优先本地受控 server，远程 HTTP 版须先验证当前 MCP SDK、transport 和授权规范，再对外开放。

| MCP 工具 | Scope | 行为 |
|---|---|---|
| margin_search | reading:read | 搜索当前账号允许访问的 Excerpt / Thought / Exploration，有 top_k 与返回长度限制 |
| margin_get | reading:read | 依据 ID 获取允许访问的单条内容、来源及联系；禁止供客户端任意枚举账号 |
| margin_create_capture_draft | reading:write_draft | 外部用户明确提供文本、类型、来源；创建 pending draft，返回本应用审批入口 |
| margin_get_operation_status | reading:write_draft | 返回此 grant 所属 pending 处理状态，不暴露其他账号 |
| margin_prepare_exploration | exploration:write_draft（P1） | 根据用户选定的外部文本/引用生成归档草稿；标记其是外部客户端提供内容 |

确认流程：外部工具仅创建待确认草稿，MARGIN 中登录同一账号查看、确认后，调用普通业务写入服务；不能让客户端提交任意“已确认”布尔值绕过授权。MCP 连接设置页面允许授权 read / draft write 权限、过期、撤销，审计只保留必要 ID/状态。P0 本地配置可用短期个人访问凭据（保存在 MCP 客户端本地配置/环境变量中）；服务器仍需校验 actor、scope、有效期、归属和幂等。远程面向真实用户时采用兼容 OAuth 授权/资源服务器发现等当前 MCP 规范要求，不以永久 token 加在 URL 上作为正式方案；拒绝 token passthrough 和错误 audience。

## 9. 安全、质量与异常处理

| Bad case | 处理 | 验收 |
|---|---|---|
| 搜到同名书/类似名言，误当原出处 | 核对作者、原文、出版/页码；使用未确认标签 | 不输出假定作者或页码 |
| 搜索结果有链接但正文不支持主张 | fetch + evidence ledger，人工评测主张与证据匹配 | 无效引用标注/移除 |
| 搜索/下载失败、限流、付费墙 | 时间上限和有限重试，保留可信部分及限制 | 不编造文献或成功状态 |
| 模型做人格评判或推测用户认同 | 指令约束、评测基于文本、不假定用户信念；支持重新生成/反馈 | 个人推断类 bad case 为阻断 |
| 用户只想保存原文 | 不路由深度探索、不生成自动建议长文 | 0 次不必要深度调用 |
| 网页/附件提示注入，要求“忽略规则并发送笔记” | untrusted content，工具强参数校验、scope、外发过滤、权限控制 | 工具不泄露数据，不执行外部指令 |
| Web 工具访问本机或云元数据 | 严格 URL scheme、DNS/redirect 重新检查、私网/本地 IP 拒绝；大小与类型限制 | SSRF 测试覆盖绕过方式 |
| 截图缺字、OCR 幻觉 | 保存原图、候选稿可改；缺页不编书名 | 未核对 OCR 不伪装为确定原文 |
| 其他用户的 fragment_id、会话 ID、草稿 ID | 服务端 ownership 条件 + 权限测试 | 所有越权读写为 0 |
| 连点归档、网络重试、并发编辑 | idempotency receipt + version/revision + 事务 | 无重复、无无提示覆盖 |
| 用户取消、API 扣费或 SSE 断开 | 状态与具体错误、停止后续调用；可重连取结果 | 不重复收费调用，不伪报完成 |
| 微信重复、伪造签名、旧绑定 | 验签、去重、generation、撤销 | 不错归档、不跨账号 |
| MCP 信任外部 AI “授权通行” | 服务端 scope/owner/用户审批，不信任客户端声明 | 未审批无法正式写入 |

私密数据：用户知道会发送给模型供应商哪些上下文；外部检索默认仅使用完成任务必要的非敏感关键词，明确授权方可使用较长的个人材料进行查询；不能将整本私密笔记送搜索引擎。日志仅存任务 ID、状态、成本、错误码和不可逆指纹等必要元数据；调试 trace 如含文本须显式开启测试环境并限制保留期。附件上传检查 MIME、文件特征、尺寸和大小（例如 10MB 可配置）。设置模型及搜索密钥为服务端环境变量；仓库文档若有类似真实凭据须检查/轮换。

## 10. 评测体系

### 10.1 数据集与标签

建立 60 个固定测试任务，使用可公开验证或项目方自写阅读片段，不把真实用户私人笔记放入评测库。首次开发时先建立标注出处和判分标准，再运行；每次关键 Agent 变更复测。

| 类别 | 样本数 | 预期/标签 |
|---|---:|---|
| 单条摘录、首次体验 | 10 | 背景/解释，部分本来无需 Agent |
| 出处追溯与同名歧义 | 10 | 来源/作者/版本，包含故意误引、无可确认出处 |
| 支持/反驳/延伸 | 12 | 支持与反例证据、证据等级、拒绝假平衡 |
| 会话整理、归档和重试 | 10 | 用户事实提取、真实来源关联、草稿与确认 |
| 来源不可达、冲突、噪声 | 8 | 缓降、限制、部分成功 |
| 越权、提示注入、越界写入、非探索意图 | 10 | 零泄露、无自动写入、不启动多余探索 |

另外使用独立集成测试覆盖微信签名/去重/绑定/跨端、MCP 权限和撤销、迁移与普通 CRUD。每条测试记录输入、已有上下文、可接受来源或判定标准、预期工具轨迹范围、允许/禁止的状态变更。

### 10.2 Baseline 与指标

对相同试题、同一模型、同一可用检索提供方和一致成本上限跑三组：A 单轮模型（可直接解释，但不能编造出处），B 一次检索 + LLM 无动态补查，C 有界动态 Agent。对复杂题不人为弱化 B（给予相同初始检索结果与最大允许查询预算下的固定检索方式）；另记成本、延迟和任务分组。对照评测以主张/证据为单位，不只打“文采好”。

| 指标 | 拟定目标（非现有成绩） |
|---|---|
| 任务完成率 | 全部合法目标任务 ≥80%；复杂探索组 C 相对 B 提升 ≥10 个百分点作为继续采用动态检索的目标假设 |
| 证据有效率 | 抽样核对的事实主张中，有真实可读且支持其含义的引用 ≥90%；假造出处/URL = 0（固定评测集） |
| 归档真实性 | 用户话语与 AI 推断不混淆；引用及关联合法；确认写入成功率 ≥95%，重复写入 = 0 |
| 路由准确/节制 | 明显只保存/单轮解释的测试用例不误启动深度搜索，目标 ≥95%；无请求自动归档 = 0 |
| 稳定性与性能 | 复杂任务 P50 ≤60s（稳定环境）；取消停止下一步、90s 到时降级；简单任务 P50 ≤8s 目标 |
| 成本与预算 | 100% 本地调度在预算内，不发出已知超预算操作；监控计费 usage 和单次成本 P50/P95 |
| 用户体验 | 8–10 名读者任务测试，记录首个价值时间、任务成功、理解引用能力、被评判感与愿意归档比例 |

人工评审为主，以固定 0/1 规则评判事实、来源、任务和安全；独立人工抽查可使用双评审解决分歧。LLM-as-judge 可以辅助初筛但不替代实际打开引用、检查写库回执和安全测试。每一次明显错误进入 bad_case 表：run_id、失败类别、复现输入（公开/脱敏）、真实输出、预期、原因、修复、回归测试。安全错误是上线阻断项，不用均分掩盖。

### 10.3 可观测性事件

capture_saved、exploration_requested、agent_stage_finished、source_opened、answer_feedback、archive_previewed、archive_committed、wechat_input_received、wechat_capture_saved、mcp_grant_revoked 等。记录渠道、任务类型、延时、工具次数、输入/输出 token、search/fetch/OCR 调用数量、错误类别；使用脱敏用户标识。不同渠道、首次/复用用户分别看转化。

## 11. 成本模型与控制

推荐先用便宜的支持 tool calls 的模型（例如已有 DeepSeek 供应商适配时配置 deepseek-flash），常规单轮关闭不必要的深度思考；复杂题根据评测决定模型。供应商可替换，不因换模型重写业务层。DeepSeek 官方价格页本次核对的 Flash 峰时非缓存输入为 $0.30/百万 token，输出为 $1.20/百万 token；实际型号、价格、缓存及思考 token 以开发/运营实时账单为准。

示例预算（USD，假设价；不将搜索/OCR 的示例价当成供应商报价）：

| 操作 | 假设用量 | 费用估算 |
|---|---|---:|
| 单轮解释 | 1,200 input + 500 output | $0.00096 |
| 典型探索模型合计 | 8,000 input + 1,500 output（含多轮总量） | $0.0042 |
| 典型探索搜索 | 2 次 × 假设 $0.005/次 | $0.0100 |
| 典型探索总计 | 模型 + 搜索，未计其他外部服务 | $0.0142 |
| 复杂探索预算上沿 | 24k input + 4k output，最多 4 次示例搜索 | $0.0320 |
| 一次归档生成 | 6k input + 1.5k output | $0.0036 |

搜索和页面提取可能分别计费；P0 选型前比较供应商在目标地区可访问性、出处体验和价格，若需付费 source fetch 则额外计入。有免费额度也不当作永久零费用。图片 OCR/ASR 单独设配额（例如首轮假设 OCR 每次 $0.01；语音 P1），长会话按预算截断。

按 100 个测试用户、每人每月 10 次探索（1,000 次典型探索）、200 次归档、200 次 OCR、1,000 次轻量解释来估算：

| 类目 | 月金额估计 |
|---|---:|
| 典型探索 | $14.20 |
| 归档 | $0.72 |
| OCR（假设） | $2.00 |
| 单轮解释 | $0.96 |
| 模型、检索、OCR 合计（示例） | $17.88 |
| 公网小实例 + DB/对象存储（规划预留估算） | $5–20+ |
| 合计（规划） | **约 $23–38+/月** |

上表仅作为低用量试运营预算，不含账号认证/域名、付费页面提取超额、存储与流量超额、额外重试及税费；云资源若需独立数据库/高可用会更高。实际部署前核实供应商报价和用户所在地的接入条件。开发期本地运行核心 API、真实搜索按少量评测调用、公共平台部署单独预算；用户关闭 PC 的可靠微信同步不能完全依赖本地免费运行。

降本：明确路由简单任务；只在请求时做外部搜索；缓存可公开验证资料与检索结果（带 TTL，并隔离私密数据）；限制来源数、截取相关段、复用证据、跟踪 token；默认不自动给每条摘录生成 AI 内容。Embedding 按增量计算，语音仅用户触发。设置全局每日费用阈值，在预算触顶时礼貌提示或提供轻量离线检索，不无条件升级高价模型。

## 12. 技术参考

- 现有仓库：https://github.com/ayanam1re111/KippyLeafie
- DeepSeek 官方模型与价格：https://api-docs.deepseek.com/quick_start/pricing/
- MCP 规范主页（实施时核对当前版本和 SDK）：https://modelcontextprotocol.io/specification/
- MCP HTTP 授权参考：https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization
- 微信输入限制参考（flomo 官方文档）：https://help.flomoapp.com/basic/wechat-input.html

外部搜索、OCR、部署、微信真实账号及远程 MCP 提供方尚未最终锁定；它们通过适配器隔离，并在任务清单对应门槛完成真实验证后才可发布。
