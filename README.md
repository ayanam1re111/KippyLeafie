# KippyLeafie

KippyLeafie 是一个以阅读为入口、以个人思考积累为核心、以 Kippy Agent 为智能交互层的个人阅读与随记空间。

当前仓库已完成 **M1 视觉基线与主要页面结构**。首页、书架、随记、Kippy AI、阅读报告与设置均可响应式浏览；业务数据仍为明确标记的演示内容，尚未接入真实持久化。项目进度见 [`STATUS.md`](STATUS.md)。

## 当前技术栈

- Web：React、TypeScript、Vite、TanStack Query。
- API：Python 3.12、FastAPI、Pydantic Settings、SQLAlchemy。
- 数据库：PostgreSQL 17、pgvector、Alembic。
- 工程：pnpm workspace、Docker Compose、Pytest、Vitest、GitHub Actions。

## 快速启动

### 前置条件

- Docker Desktop，且 Docker Engine 正在运行。
- PowerShell 7 或 Windows PowerShell。

### 一条命令启动

```powershell
.\scripts\dev.ps1
```

脚本会在首次运行时从 `.env.example` 复制一份本地 `.env`，随后构建并启动 PostgreSQL、API 和 Web。

启动完成后访问：

- Web：<http://localhost:5173>
- API 文档：<http://localhost:8000/docs>
- API 存活检查：<http://localhost:8000/api/v1/health/live>
- API 就绪检查：<http://localhost:8000/api/v1/health/ready>

停止服务：

```powershell
docker compose down
```

删除本地数据库卷需要显式执行 `docker compose down --volumes`。该命令会清除本地数据库，请不要在保存了重要数据后随意使用。

## 本地开发

如果需要脱离 Docker 分别调试前后端，可先安装本地依赖：

```powershell
.\scripts\setup.ps1
```

前端：

```powershell
pnpm dev:web
```

后端：

```powershell
Set-Location services\api
..\..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

此时仍需通过 Docker 或本机 PostgreSQL 提供数据库。

## 运行检查与测试

不安装项目依赖的静态检查：

```powershell
.\scripts\check.ps1
```

安装依赖后的完整测试：

```powershell
.\scripts\test.ps1
```

完整测试包括：

- TypeScript 构建；
- ESLint；
- Vitest；
- Ruff；
- Pytest；
- Docker Compose 配置校验。

## 目录结构

```text
KippyLeafie/
├─ apps/web/              React Web
├─ services/api/          FastAPI 模块化单体
├─ docs/                  架构、ADR、信息架构与视觉规范
├─ visualcharacter/       Kippy 原创母版和仅供参考的风格素材
├─ scripts/               Windows 开发脚本
├─ compose.yaml           本地容器编排
├─ STATUS.md              当前进度和验证记录
└─ KippyLeafie_PRD.docx   产品需求基线
```

后端后续按照以下方向组织：

```text
Router -> Application Service -> Domain Rule -> Repository -> PostgreSQL
                                   -> Provider Adapter -> External Service
```

这与常见 Java 后端概念的关系是：Router 类似 Controller，Application Service 类似 Service，Repository + SQLAlchemy 类似 Repository + JPA，Alembic 类似 Flyway 或 Liquibase。

## 环境变量与安全

- `.env` 已被 Git 忽略，禁止提交真实密钥。
- 仓库只提交 `.env.example`。
- 当前环境变量中为 Agent、Embedding 和 WeRead MCP 预留的字段默认均为空。
- 不要把真实 API Key、Cookie、MCP URL 或个人阅读数据写入 README、日志或测试样例。
- `.env.example` 的数据库密码仅适用于本地开发，部署前必须替换。

## 已完成里程碑

M0 包含工程骨架、数据库、容器、健康检查、基础测试与 CI。

M1 包含：

- Kippy 原创素材分级与 Character Bible v0.1；
- 设计 Token、页面信息架构与响应式 AppShell；
- 首页和可交互的演示书架；
- 随记、Kippy AI、阅读报告和设置的可浏览结构；
- 桌面端与 390px 手机端布局验证。

当前仍不包含真实认证、书籍 CRUD 持久化、Agent、RAG、OCR 或微信读书真实接入。

## 架构资料

- [`docs/architecture.md`](docs/architecture.md)
- [`docs/adr/0001-modular-monolith.md`](docs/adr/0001-modular-monolith.md)
- [`docs/adr/0002-auth-and-sync-baseline.md`](docs/adr/0002-auth-and-sync-baseline.md)
- [`docs/reference-design.md`](docs/reference-design.md)
- [`docs/m1-information-architecture.md`](docs/m1-information-architecture.md)
- [`docs/m1-design-system.md`](docs/m1-design-system.md)
- [`docs/kippy-character-bible.md`](docs/kippy-character-bible.md)

