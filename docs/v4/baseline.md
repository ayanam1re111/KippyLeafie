# MARGIN V4 S0 基线审计 — 2026-12-23

基线：`main` / `e970172843127506dba28e16673519e524c38d5c`，远端 https://github.com/ayanam1re111/KippyLeafie。临时 Linux 浅克隆，初始 git status clean；实际用户 Windows 工作树未读取。仓库未找到 AGENTS.md，读取 CODEX.md（D 盘、STATUS 更新、禁止真实秘密）、README、STATUS、V3 PRD 与三份 V4 文档。V4 三份文档为用户指定的本次新需求基线，原 V3 功能仍保留。未 push/merge/deploy/开通任何服务，也未编辑业务代码。

## 1. 现状 vs 计划

| 范围 | HEAD 中实际证据 | V4 差异 |
|---|---|---|
| DRIFT/书架/档案/Capture/Deck/Reports | `apps/web/src/pages/{Home,Bookshelf,Archive,BookArchive,Capture,Circulation,Reports}.tsx`；App.tsx routes；FastAPI home/books/fragments/deck/reading/reports | 保留现状；S1 增添浏览与关系；不重做视觉 |
| Auth | `routes/auth.py` register/login/logout/me；`deps.py` CurrentUser；`access.py` owned book/fragment | 复用，未来 run, draft, source, attachment 一样须授权 |
| DB | `app/db/models.py` 实际 11 张：users, auth_sessions, books, fragments, reading_logs, connections, home_batches, conversations, messages, user_memories, report_snapshots；user_id UUID | 未有 exploration/link/reference、agent_run/event、source_record、archive_draft、receipt、attachment、微信或 MCP grants；不重复 Conversation/Message |
| 迁移 | `20261111_0001 → 64d080ab898b → 20261207_0002 → 20261219_0003`，单 head；pgvector extension | S1 初步在测试 PostgreSQL 升级；本次未运行生产/测试 PG migration |
| Capture | Fragment.kind highlight/note 等；book_id 可空；excerpt_text/content_text、source_type、page/chapter、tags、include_in_ai（默认 true）；`routes/fragments.py` | 已可写无书名基本文本；待增加稳定回执后的探索入口、私有附件/OCR、明确授权 UX |
| AI | `routes/agent.py` 固定 search_archive + LLM SSE，`services/llm.py` OpenAI-compatible；Conversation/Message 持久化；`MarginAI.tsx` | 不是动态 Agent；尚无 anchor, run、真外部资料、ledger、成本预算、草稿确认和归档。见 ADR 0003 |
| 检索 | 库内关键词：最近 300 条，6 context，owner/未删除/include_in_ai；global search 是 UI 功能且不按 include_in_ai 过滤 | 可抽取授权检索，不直接暴露全局 search；中文 tokenizer/权限变化/外部隐私要验证 |
| 媒体 | `routes/covers.py` 上传/获取书封，公开 GET（public cache）；`services/covers.py` 本地 media | 不属于私有 attachment；需独立鉴权/持久存储、OCR |
| 配置 | `core/config.py` Settings KIPPY_ prefix + extra=ignore；LLM key/base/model/timeout、media_dir；`compose.yaml` 未传 LLM 配置；无 worker / 持久 media volume | V4 env 样例仅规划，不被当前 runtime 启用；S1/S2/S4 按需接入并测试 |

README 末尾历史“未包含真实认证/CRUD/Agent”说明与较新的状态/代码不一致；以当前代码和实际测试为准。STATUS 历史验证数不当作本次成绩。

## 2. 实际运行记录（未修改业务代码）

环境：Linux、Python 3.12.16、Node 24.24.0、pnpm 11.25.0；当前没有 Docker/psql 命令。依赖安装使用仓库 lockfile、API requirements-dev.txt。

| 命令/检查 | 实测结果 |
|---|---|
| `pnpm install --frozen-lockfile` | 通过（492 packages） |
| `python -m venv .venv` + `.venv/bin/python -m pip install -r services/api/requirements-dev.txt` | 通过 |
| `pnpm lint:web` | 通过，exit 0 |
| `pnpm test:web` | 通过，3 files / 12 tests |
| `pnpm build:web` | 通过，exit 0；Vite 警告有 >500 kB chunk，不是编译失败 |
| API cwd: `../../.venv/bin/ruff check app tests migrations` | 通过 |
| API cwd: `../../.venv/bin/python -m pytest -q` | 通过，72 tests；2 处依赖弃用警告；SQLite in-memory fixture，Agent SSE 测试 monkeypatch |
| API cwd: `../../.venv/bin/alembic heads` | 通过，20261219_0003 单 head，仅拓扑检查 |
| 临时 SQLite 文件 + Base.metadata.create_all + uvicorn (127.0.0.1:8000) + HTTPX | 通过：health/live 200、health/ready 200、register 201、无书名 highlight capture 201、详情/列表/search/deck 200、conversation 201、缺 LLM key 发送消息 503。服务已停止；未使用实际个人 DB |
| `docker compose config --quiet` / Docker Compose 启动 / PG migration | 阻塞：当前环境无 Docker；用户本地复验 |
| Playwright 1.63.0 安装 Chromium | npm 包安装成功，Chrome CDN 下载 HTTP 403；浏览器 E2E 未执行，不能判通过 |
| 真实 LLM/search/fetch/OCR | 阻塞：未获授权 key/供应商/预算，未调用 |
| `python eval/validate_cases.py` | 通过，60 条定义且分组符合要求；不是模型评测成绩 |
| 加载更新后的 `.env.example`：`Settings(_env_file="../../.env.example")` | 通过；缺 LLM key 且新字段忽略，已明确是计划变量 |

## 3. 安全发现（浅克隆/当前树有限扫描）
- `.env` 与 `.env.*` 被忽略（仅 .env.example 例外）；未在本次提交中发现 tracked .env 或常见 API key pattern。
- **可能真实的数据库凭据**：`STATUS.md:161` 和 `services/api/scripts/seed_demo.py:12` 存在带明文密码的数据库连接示例（不复制值）。不能确定是否依然有效；请用户核对，如果曾实际使用则先轮换密码、检查历史暴露范围，再另行授权清理。S0 不更改历史或删除/重写记录。
- 没有全 Git 历史、环境、本地工作区、外部权限审计；这不是完整秘密扫描结论。生产 Cookie secure、数据库与私有来源策略需后续专门验证。

## 4. Windows 本地验证（按 CODEX.md 约束留在 D 盘）

先核对路径与工作树，不覆盖未提交工作：
```powershell
Set-Location D:\KippyLeafie
git status --short
git rev-parse HEAD
# 用户自行决定是否建立 V4 分支，不强制切换/提交
git apply --check "D:\Downloads\MARGIN_V4_S0.patch"
git apply "D:\Downloads\MARGIN_V4_S0.patch"
git diff --stat
python eval/validate_cases.py
```

依赖未安装可按 `scripts/setup.ps1`；不要把缓存迁往 C 盘。逐命令执行并记录 exit code（不要只依赖 test.ps1 最后打印的成功）：

```powershell
pnpm lint:web
pnpm test:web
pnpm build:web
Push-Location services\api
..\..\.venv\Scripts\python.exe -m ruff check app tests migrations
..\..\.venv\Scripts\python.exe -m pytest
..\..\.venv\Scripts\python.exe -m alembic heads
Pop-Location
docker compose config --quiet
```

Docker Engine 启动前确认只连接专用测试库、备份有用 DB；不要执行生产迁移或 down --volumes。使用仓库 compose/dev.ps1 或本地 dev-backend.ps1 + Vite；Docker 启动 API 会自动 alembic upgrade head，因此必须先确认目标是测试 DB。确认 /health/live、/health/ready、浏览器注册测试账号、无书名 Capture、原摘录详情、Book Archive/Deck/Search、DRIFT、Reports、Settings、中英文和移动布局。E2E `apps/web/e2e/smoke.mjs` 需要已运行 stack、可解析 Playwright 模块、Chromium、测试种子数据（脚本会删除旧 demo 账号，只可在独立测试库运行）。按实际端口设置 BASE_URL（Docker 5173；Vite 3000），执行 `node apps/web/e2e/smoke.mjs`，保存输出；不在现有用户 DB seed。下载浏览器时设置 PLAYWRIGHT_BROWSERS_PATH 到 D 盘。未安装/未配置项明确记录为阻塞。

### 4.1 本次本地复验结果（2026-12-23，Windows 11 / 本地 main e970172 + V4 S0 patch）

| 检查 | 实测结果 |
|---|---|
| `pnpm lint:web` | 通过，exit 0 |
| `pnpm test:web` | 通过，3 files / 12 tests |
| `pnpm build:web` | 通过，exit 0；Vite 仅有既有的 >500 kB chunk 警告（Home 约 904 kB） |
| API cwd: `ruff check app tests migrations` | 通过，All checks passed |
| API cwd: `pytest -q` | 通过，72 tests；1 处 FastAPI/Starlette 依赖弃用警告 |
| API cwd: `alembic heads` | 通过，单 head `20261219_0003` |
| `python eval/validate_cases.py` | 通过，60 条定义，分组计数符合要求 |
| `Settings(_env_file="../../.env.example")` | 通过，缺 LLM key 时可加载，新 V4 占位字段被忽略（仅计划变量） |
| `docker compose config --quiet` | 通过 |
| 隔离 PostgreSQL 迁移（测试库 `margin_v4_s0_verify`） | 通过：从空库升级 `20261111_0001 → 64d080ab898b → 20261207_0002 → 20261219_0003`，`alembic current` = head；public 12 张表，扩展含 `vector`；完成后已删除测试库。**未改动现有 `kippyleafie` 用户库**（只读确认其仍为 `20261207_0002`，未执行升级/seed） |
| 隔离测试库 seed + HTTP（经 Vite 代理） | 通过：`scripts/seed_demo.py`（12 书 / 22 片段 / 17 日志 / 4 连接 / 1 会话）；`/health/live` 200、`/health/ready` 200、web `/` 200、login 200、me 200、无书名 highlight 创建 201 并返回记录、fragments/search/deck/conversations 均 200 |
| Playwright 1.63.0 smoke（`apps/web/e2e/smoke.mjs`，Chromium，1440×900 + 390×844） | **21/22 通过**。唯一失败项：`desktop: no page errors` — 控制台报 `/favicon.ico` 404（Vite dev server，仓库无 favicon 引用/文件，浏览器自动请求）；其余 9 个移动页无横向滚动、底部 tab、Capture 保存流、Detail/Book Archive 定位、"/" 搜索、Home 副标题、AI 输入框紧凑等全部通过。浏览器/临时脚本装在 D 盘临时目录，复验后已清理，未改仓库依赖与业务代码 |
| 真实 LLM / search / fetch / OCR | 阻塞：未配置授权 key/供应商/预算，未调用外部付费服务（同 S0 设计） |
| 微信公众平台/回调/H5 | 阻塞：仍缺授权账号、公网 HTTPS 与平台实测；见 wechat-readiness.md |

## 5. S0 Gate 与后续决定

| 任务 | 当前状态 | 证据/剩余 |
|---|---|---|
| T00 | 通过 | 仓库、代码审计、lint、单测、build、隔离 PostgreSQL 迁移/seed、经 Vite 代理的 HTTP 核心路径、Playwright smoke 21/22（唯一失败为 `/favicon.ico` 404 导致 console error 计数项，非业务功能阻断；记录待后续修复） |
| T01 | 部分通过 | ADR 0003；既有 SSE/retrieval/owner 核对；真实公开检索/模型未调用 |
| T02 | 部分通过 | 60 条固定用例、判定与 fixture 约定、schema 校验通过；候选出处尚未逐条人工打开复核、A/B/C 未执行（S2/S5） |
| T03 | 阻塞 | 缺授权账号、真实平台及公网；官方页面 HTTP 403；见 wechat-readiness.md |
| T04 | 部分通过 | 样例仅占位、当前 Settings 加载通过；新 provider/预算参数尚未接入运行时 |

S0 的本地 Web 基线验证已完成（T00 通过；已知小问题为缺口 favicon 导致 dev 控制台 404）。但 T01/T02/T04 仍需真实 search/LLM 供应商与预算确认，T03 仍因微信账号/公网条件阻塞，因此 **S0 未达到完整外部 Gate**。可按计划开展 S1（Capture/Exploration 数据与最小 UI），不让微信外部限制阻断 Web 主线，但禁止声称真实外部检索或微信直传已完成。需确认 search provider、实际密钥配置方式和调用费用上限（不要把密钥贴到聊天），逐条核实固定评测候选来源。
