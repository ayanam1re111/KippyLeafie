# S0 / T03 微信及云端验证记录（2026-12-23）

**状态：阻塞真实公众号验证；Web 主线可独立准备。** 未注册、扫码、绑定、部署或触发回调。现有仓库没有微信回调、绑定、收件去重、worker 或私有附件 API；WeRead MCP 占位不是微信聊天收件。已有本地 Compose 使用 postgres volume，但无公网、独立持久媒体挂载或回调入口证明。

| 验证事项 | S0 本次结果 | 下一步实际证据 |
|---|---|---|
| 公众平台测试号入口 / 账号 | 访问返回 HTTP 403；无可用授权账号 | 用户自行登录测试号或指定有权限公众号，记录账号可见能力（不记录 app secret、openid 等） |
| 官方接入/消息文档 | 当前环境请求均返回 HTTP 403，未能核验实时政策 | 从本地网络核实接入指南、消息签名/加密模式、图片下载权限、回包限制 |
| HTTPS 回调 | 未部署、未注册 URL | 公网独立服务 + 合法证书；微信后台验证通过、有效 GET/POST 真请求 |
| DB/附件与持续运行 | 本地 compose PostgreSQL volume 静态存在；未启动 Docker；无独立媒体持久证明 | 云端持久 DB、私有附件/备份、worker；服务重启后校验记录 |
| 手机文字/图片消息 | 未验证 | 实际分别发送、合法验签、映射绑定、去重；用户 PC 关机后另端核对 |
| 不支持的消息与失败 | 未验证 | 单测 + 真平台按类型记录；非法签名、重放、解绑、媒体失败、过期绑定均有证据 |

需用户准备：公众平台测试号/已授权账号、可自行扫码的手机、独立运行公网 HTTPS 服务、持久 PostgreSQL/私有附件空间。只将 secret/token 写入本地 env 或服务端 secret store，不分享聊天截图中的密钥。不使用个人号外挂；生产资质及具体平台权限需以实测为准。

参考核查入口（均为本次尝试地址，不代表已读到页面内容）：
- https://mp.weixin.qq.com/debug/cgi-bin/sandbox?t=sandbox/login
- https://developers.weixin.qq.com/doc/offiaccount/Basic_Information/Access_Overview.html
- https://developers.weixin.qq.com/doc/offiaccount/Message_Management/Receiving_standard_messages.html

## H5 fallback
若账号/平台权限受阻，S4 交付微信内响应式 H5 Capture：打开 HTTPS 网页 → 使用已有 Auth 登录（不把 URL 当凭据）→ 录入文本/照片 → 返回真实保存回执 → 同账号 PC 登录后查询。H5 仍需要独立公网 API 与 DB，PC 开机/tunnel 不能证明关机关联。明确标记“微信内网页录入”；不是微信聊天直传或自动转发；目前只是设计，没有上线。
