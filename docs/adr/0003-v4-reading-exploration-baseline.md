# ADR 0003 — V4 探索能力增量边界（S0）

- 状态：提议，待 S1/S2 复核；适用 main e970172843127506dba28e16673519e524c38d5c
- 不修改当前路由、ORM、前端、生产配置；本 ADR 不是实现。

## 现有可复用
- `app/api/v1/routes/agent.py`：会话 CRUD、归属检查、SSE tool/citations/message/done/error、持久化 Message，现有 UI `MarginAI.tsx` + `lib/api.ts` 消费事件。继续保留普通聊天契约；S2 评审扩展消息入口还是独立 run。
- `app/services/llm.py`：OpenAI-compatible HTTPX adapter、server-side key/base/model、60s timeout；目前只有文本 delta、complete_chat，不返回 tool calls 或实际 usage，扩展时需兼容旧调用者。没有 configured key 时 503。
- `_retrieve_fragments`：owner、未删除、include_in_ai 过滤；最近 300 条、最多 10 个 terms、返回 6 条，历史 12 条，片段 400 字。可提取为授权 RetrievalService；中文连续文字分词、上下文上限和首条 anchor 需要 S2 改进。普通 `routes/search.py` 是用户自己查库，不过滤 include_in_ai，禁止直接作为模型工具复用。
- `access.py` 与 fragments/books routes 是已有按 user_id 查找模式；未来对象都使用 UUID、从认证会话取 owner。现有公开 cover URL，不适用于私密附件。保留 existing `source_type`；S1 再决定新来源字段/关联，不重写旧数据。
- 现有 PG/pgvector migration 是基础，不意味着已使用向量检索；P0 关键词，P1 混合。

## 新增契约（候选）
SearchProvider.search(query, limit, timeout) -> {status, results[{url,title,snippet,rank}], provider_request_id?, usage?}
FetchProvider.fetch(url, timeout) -> {status, canonical_url, metadata, excerpt, verification, usage?}
配置统一由后端选 provider，通过服务接口注入；缺少配置应禁用外部能力并清楚反馈，不能自动花钱或假造。候选先选一个可授权的搜索 API（例如 Tavily 或 Brave Search，待用户决定地域、账户、实际报价与访问性）；fetch 优先受控 HTTPX 读取合法公开页面，必要时独立 extraction provider。不得把 covers 的外部下载实现未经安全审查直接作为通用 fetch。

来源分为搜索线索和已读取页面，只有真实 ledger 中 source_id 可引用；受限网络/付费墙只记录可读部分；外部查询最小化、不能发送私密全库。Fetch 每次 DNS 解析与重定向需重新校验公网 IP、连接目标、协议、类型和大小，防 DNS rebinding/SSRF；拒绝未授权来源，控制重试/超时。模型不获得 key、owner 或任意 SQL 权限。

## S2 预备风险、核对项
- 当前引用是检索结果列表，不是逐主张支持证明；历史消息可能携带已撤销 AI 权限的旧摘录，权限变更后的续聊策略/历史过滤必须明确。
- 当前 archive text 被拼进 system prompt，仍是不可信材料，需要隔离和注入防护。
- 当前 SSE 若上游流中止/无 delta 未必有可重放错误状态；无 run/event、持久重连、取消、请求幂等、token/cost accounting。所有复杂任务预算进入服务端确定性控制，不能依赖模型遵守。
- 当前 compose 未转发 KIPPY_LLM_*、未挂载持久 media volume；S1/S2/S4 按实际阶段小步修，不在 S0 偷改业务部署。
- 真实调用验收（待授权 key）：在隔离账户用公开测试短句进行一次低 token LLM、一次搜索、一次可公开读取页面；记录日期/供应商/模型/HTTP 状态/usage/计费（不记录 key）；以打开真实 URL、核对正文和 OSS 安全用例复验。费用上限需先确认；没有 key 或明确预算不发付费请求。

决定：S0 仅记录设计与依赖。未进行付费请求，未确认供应商可用性，不允许将测试 double 当真实调用。
