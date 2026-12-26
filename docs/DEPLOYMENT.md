# MARGIN 个人部署指南（大陆节点 · 低成本）

> 目标：个人使用，不对外公开；当前版本先上线，后续按版本迭代。
> 技术形态：单台轻量云服务器 + Docker Compose + Caddy 自动 HTTPS + 本地持久卷。

## 0. 文件说明

已准备好的文件：

- `compose.prod.yaml`：生产用 Compose（Postgres / API / Web / Caddy，只暴露 80/443）
- `Caddyfile`：Caddy 自动 HTTPS 反代到 `web:80`
- `.env.production.example`：生产环境变量模板
- `apps/web/nginx.conf`：已补充上传大小限制、SSE 流式代理关闭缓冲

不要用 `compose.yaml` 上线（它会暴露数据库 5432 和 API 8000）；生产始终使用 `-f compose.prod.yaml`。

## 1. 需要你人工完成的事（一次性）

1. **买云服务器**：腾讯云轻量应用服务器 / 阿里云轻量应用服务器，最低配 2C2G 即可，系统选 Ubuntu 24.04，地域选大陆节点。购买时记下公网 IP。
2. **买域名**：在国内云厂商注册域名，完成域名实名认证。选能正常备案的后缀（如 `.com` / `.cn`）。
3. **域名 ICP 备案**：通过云厂商备案系统提交，需要你的身份证信息和人脸核验。备案通常需要数个工作日到数周，**这是最长的等待项，建议第一天就提交**。备案通过前，域名指向大陆服务器的 80/443 访问可能被阻断。
4. **DNS 解析**：在域名控制台添加 A 记录，把 `margin.example.com` 指向服务器公网 IP。
5. **服务器防火墙/安全组**：放行 22（SSH，最好限制你自己的 IP）、80、443；不要放行其他非必要端口。
6. **GitHub 部署授权**：在服务器生成 SSH deploy key，把公钥添加到 GitHub 仓库 `Settings → Deploy keys`（只读即可），用于 `git clone` 私有仓库。
7. **填写服务器上的 `.env`**：服务器上复制模板并填写数据库密码、域名、DeepSeek API Key（密钥只放在服务器文件里，不要发聊天、不要提交 Git）。
8. **注册个人账号**：部署完成后访问你的域名，注册自己的账号并把重要内容录入或导入。

## 2. 服务器初始化（Ubuntu 24.04）

在服务器上执行（或把下面内容发给云厂商控制台/VNC 里的终端）：

```bash
sudo apt update && sudo apt upgrade -y
# 安装 Docker；如果大陆网络访问 get.docker.com 慢，用云厂商的 Docker 镜像源或“一键安装 Docker”方案
curl -fsSL https://get.docker.com | sudo sh
sudo systemctl enable --now docker
docker --version
docker compose version
```

如果公共 Docker 源不可达，改用当前云厂商提供的内网镜像/镜像市场安装 Docker Engine 和 compose plugin；安装后确认两个命令可用即可。

## 3. 部署目录与代码

```bash
sudo mkdir -p /opt/margin && sudo chown "$USER":"$USER" /opt/margin
cd /opt/margin
# 把仓库克隆下来（用 deploy key；不要使用会写回 GitHub 的令牌）
git clone <你的仓库 SSH 地址> .
git status --short
```

如果当前本地有尚未推送的改动，先由你在本地确认并推送到 `main`，服务器再 `git clone` 或 `git pull`。

## 4. 配置服务器 `.env`

```bash
cd /opt/margin
cp .env.production.example .env
# 生成一个 URL 安全的随机数据库密码
openssl rand -base64 24 | tr -d '/+=' | head -c 32; echo
```

编辑 `.env`：

- `MARGIN_DOMAIN` → 你的实际域名
- `POSTGRES_PASSWORD` 与 `KIPPY_DATABASE_URL` 中的密码必须一致，且只包含字母数字（避免 URL 编码问题）
- `KIPPY_CORS_ORIGINS` → `https://你的域名`
- 保持 `KIPPY_ENVIRONMENT=production`、`KIPPY_API_DOCS_ENABLED=false`、`KIPPY_COOKIE_SECURE=true`
- 填 `KIPPY_LLM_API_KEY` 为你的 DeepSeek API Key（不需要 AI 时可留空，界面会显示未配置）
- 不要把 `.env` 加入 Git

## 5. 启动

在域名解析生效、80/443 可从公网访问后执行：

```bash
cd /opt/margin
docker compose -f compose.prod.yaml up -d --build
docker compose -f compose.prod.yaml ps
docker compose -f compose.prod.yaml logs -f api
```

说明：
- API 容器启动命令会先执行 `alembic upgrade head`，迁移会自动完成
- 首次启动 Caddy 会自动向 Let's Encrypt 申请 HTTPS 证书
- 首次打开 `https://你的域名` 后注册个人账号
- 如果无法申请证书，先检查：域名 A 记录是否生效、80/443 是否放行、ICP 备案是否完成

## 6. 日常更新与回滚

更新前先备份（见下节），然后：

```bash
cd /opt/margin
git pull
docker compose -f compose.prod.yaml up -d --build
```

回滚：
1. 记录当前可用提交/镜像版本（例如打 tag 或记下 `git rev-parse --short HEAD`）
2. 出问题时 `git checkout <上一个提交>` 后重新 `docker compose -f compose.prod.yaml up -d --build`
3. 如涉及数据库结构变更，同时用最近一天备份恢复数据库

## 7. 备份（强烈建议）

创建备份目录：

```bash
mkdir -p /opt/margin/backups
```

每天备份数据库和封面/媒体卷（可写入 crontab）：

```bash
cd /opt/margin
docker compose -f compose.prod.yaml exec -T postgres \
  pg_dump -U "$(grep '^POSTGRES_USER=' .env | cut -d= -f2)" \
  -d "$(grep '^POSTGRES_DB=' .env | cut -d= -f2)" \
  | gzip > backups/db-$(date +%F).sql.gz

docker run --rm \
  -v margin_media-data:/data \
  -v /opt/margin/backups:/backup \
  alpine tar czf /backup/media-$(date +%F).tgz -C /data .
```

定期把 `backups/` 同步到你的电脑或其他安全位置；个人使用也至少保留最近 7 天备份。

## 8. 安全注意事项

- 只部署 `compose.prod.yaml`，确认服务器没有对外暴露 5432 / 8000
- 修改 `.env` 中所有默认密码与占位值；不要截图密钥发到聊天
- 个人使用也建议使用强密码，不要公开注册链接
- 定期更新服务器系统与 Docker 镜像；保留备份
- V4 的微信回调地址以后是 `https://你的域名/api/v1/...`（等对应接口实现后再配置测试号）

## 9. 关于 DeepSeek API Key

准备和部署配置阶段**不需要** Key；只有登录后真正使用 MARGIN AI 对话时才需要。
需要时：
1. 到 DeepSeek 开放平台创建 API Key；
2. 直接填写到服务器 `/opt/margin/.env` 的 `KIPPY_LLM_API_KEY=`；
3. 重启 API：`docker compose -f compose.prod.yaml up -d api`；
4. 不要把 Key 贴在聊天框或提交到 Git。

## 10. 当前已部署实例记录（2026-12-26 · 临时 HTTP/IP 模式）

- 服务器：`43.143.38.59`（腾讯云轻量上海，Ubuntu 24.04 LTS，用户 `ubuntu`），目录 `/opt/margin`，已装 Docker CE 29.10.2 + Compose v5.8.1。
- 域名与备案尚未完成，当前先不上 Caddy：服务器上的 `compose.prod.yaml` 暂时去掉 Caddy 服务、`web` 直接映射 `80:80`；`.env` 中 `KIPPY_CORS_ORIGINS=http://43.143.38.59`、`KIPPY_COOKIE_SECURE=false`。可访问 `http://43.143.38.59`。
- 服务器上已有必要修补：`services/api/requirements.txt` 增加 `httpx==0.28.1`；`services/api/Dockerfile` pip 使用腾讯 PyPI 镜像；Docker 配置了 `mirror.ccs.tencentyun.com` 镜像加速。
- 切换到正式 HTTPS 的步骤：域名 A 记录生效且 ICP 备案通过后，用仓库中的正式 `compose.prod.yaml`（含 Caddy）覆盖服务器版本，把 `MARGIN_DOMAIN`、`KIPPY_CORS_ORIGINS=https://域名`、`KIPPY_COOKIE_SECURE=true` 写入 `.env`，再执行 `docker compose -f compose.prod.yaml up -d --build`。
- 备份命令中的卷名已按实际 Compose name `margin` 调整（`margin_media-data`、`margin_postgres-data`）。
