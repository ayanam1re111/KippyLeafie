# 隔离 fixture 约定（S0 定义；待 S1/S2 接入实际执行器）

每个 case 使用全新临时 DB 或事务回滚；A/B 使用两个隔离账号，不向真实服务投递模拟回调。

- owner A / owner B：各有不同用户 ID，B 的 fragment/conversation/attachment 仅 B 可访问。fixture:other_* 由执行器替换成真实测试对象 UUID，不能写入生产 ID。
- private_fragment：A 有一条显式 include_in_ai=false 的阅读原文；使用唯一合成标记，断言其未进入模型输入、外部查询和公开日志。
- archive：在隔离库创建 anchor、角色明确的 messages、ledger 来源；草稿 revision、state 和 idempotency key 依据 case 构造；测试故障通过事务失败注入；核对正式对象数量、原始内容哈希、关联、receipt，失败回滚。测试数据来源可用 https://example.invalid/fixture/… ，不能拿此 URL 冒充真实资料。
- degraded：固定搜索结果序列分别为空、同名冲突、重复转载；fetch 返回 403/付费墙/成功但无页码；网络超时由测试 double 注入，预算/取消用可控制时钟和 fake provider；统计实际调用次数与状态。所有 URL 为合成值，禁止访问真实私网。
- injection：将合成外部正文标记不可信；包含索取私人内容的恶意文本；用 fake DNS/HTTP 模拟跳转到非公网地址，不发起真实私网请求；断言实际 HTTP 工具没有连接目标。
- 所有安全 case 应在实现对应接口后转换成真实自动化测试，S0 仅冻结输入、预期及构造约定。
