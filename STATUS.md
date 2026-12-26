# MARGIN 项目状态

最后更新：2026-12-26

## 2026-12-26 · 已提交并推送 GitHub（b5c7405）

- 本地 `main` 提交 `b5c7405 feat: refine capture typography, titles, nav and open-book layout`（12 文件，含打开书环绕/字号、记录页中英文分工字体与批注/感悟白框、记录页标题「记录」、导航 AGENT + 中文加粗、报告/书架/记录标题精简、漂流页示例卡片、最近添加去句号等），已推送 `origin/main`（`d69c90d..b5c7405`）。
- 服务器需在腾讯云控制台执行 `bash /opt/margin/update.sh` 才会更新线上（线上当前仍为旧版本）。

## 2026-12-26 · 打开书字号再放大 + 记录页字体统一/白框输入 + 导航中文加粗

- 打开的书简介与右页笔记正文 15px → 17px（字重 400 不变），空态仍 14px。
- 记录（Capture）页字体统一：新增规则 `.capture-editor-main, .capture-editor-main *` 强制 `'IBM Plex Mono'（Bricolage Grotesque）→ PingFang SC / Microsoft YaHei / Noto Sans SC`，英文统一为书架 TOTAL n BOOKS 同款字体，中文统一为「写下拾取」的无衬线字体；层级靠原有字重/字号（标题 700→ExtraBold、标签 500）。
- 记录页「批注」（原「边注」）与「感悟」输入区包进 `.capture-note-box`，与摘录 `.capture-quote-box` 同款浅白圆角框；`capture.margin_note_label` 中文「边注」→「批注」；去掉摘录/批注/感悟的灰色 placeholder 并删除未用 key `capture.excerpt_ph` / `capture.note_ph` / `capture.excerpt_note_ph`（页码占位 42 保留）。
- 「最近添加」末尾句号删除（en `Recently Added` / zh `最近添加`）。
- 中文导航栏字体由 400 → 700 加粗（`html[lang="zh-CN"] .spec-nav-link`）。
- 记录页字体按 K 后续要求调整：强制统一规则仅作用于英文版（`html:not([lang="zh-CN"])`，西文 Bricolage + 中文宋体回退）；中文版改回打开的书（open book）的字体搭配——正文/标签/输入框宋体（`--spec-mono`，西文 Bricolage、中文 Songti），页头标题「记录 / 书籍与导入 / 最近添加 / 最近的拾取 / 保存拾取」与 kicker「摘录 / 感悟」改用 Bodoni Moda / Cormorant Garamond + 宋体斜体。中文版面板标题 `capture.write_note`「写下拾取」→「记录」。
- 英文版记录页底部「最近的拾取」卡片（日期 / 书名 / 片段文字）字重 500 → 400，避免 Bricolage Medium 显得比旁边中文宋体粗（`html:not([lang="zh-CN"]) .capture-editor-main .capture-recent-card time/span/strong`）。
- 改动：`apps/web/src/styles/spec.css`、`apps/web/src/pages/Capture.tsx`、`apps/web/src/lib/i18n.tsx`。验证：`tsc -b`、`eslint --max-warnings=0`、`vitest run`（12 通过）通过。未 commit/push。

## 2026-12-26 · 打开的书简介环绕 + 字号/字体统一 + 页面标题精简 + 导航 AGENT + 漂流页示例卡片

- 打开的书：简介移到独立滚动区并撑满整页（宽 100%），小书封改为 `float: right` 四周型环绕；简介与右页笔记正文放大到 15px / 字重 400（IBM Plex Mono）；空态 14px。
- 字体统一：`spec.css` 新增 `--spec-cjk-serif`（Songti SC / SimSun / Noto Serif SC）与 `--spec-cjk-sans`，并入 `--spec-serif` / `--spec-mono` / `--mono`；所有硬编码 `Cormorant Garamond, serif`、`Bodoni Moda, Georgia, serif`、IBM Plex Mono 栈补中文回退，使英文界面下中文与中文界面同字体。
- 中文版书架右上角工具保持英文：TOTAL n BOOKS / VIEW ALL → / ＋ ADD BOOK；书架、记录、报告页去掉左上角大标题；记录页立像上移放大填满左栏，报告页标题区改单行（kicker + 控件）并缩小页面留白（padding 88px 4.5%）。
- 导航 MARGIN AI → AGENT（en/zh，含手机短标签）；中文导航链接用统一系统衬线 400，避免仅拉丁项被 Playfair Bold 加粗。
- 记录页中文「念头」→「感悟」（kicker / 模式 / 标签 / 独立存在 / 独立卡片）；`capture.book_import` 去掉结尾句号（en/zh）。
- 漂流页：已登录但牌组为空（且未选 book/thread）时改为展示 `previewFragments` 示例卡片；此时禁用连线模式与删除，避免用假 ID 调接口。
- 改动：`apps/web/src/styles/spec.css`、`styles/home.css`、`styles/reports.css`、`styles/tool-pages.css`、`pages/Circulation.tsx`、`pages/Capture.tsx`、`pages/Reports.tsx`、`pages/Bookshelf.tsx`、`components/bookshelf/OpenBookOverlay.tsx`、`lib/i18n.tsx`。验证：`tsc -b`、`eslint --max-warnings=0`、`vitest run`（12 通过）通过。未 commit/push。

## 2026-12-26 · 页面标题去句号 / 中文首页标题加粗 / 打开的书右页精简与字体

- 中文版首页左上角大标题（`html[lang="zh-CN"] .hero-title-text`）改为 700 加粗，与其他页标题一致；书架、档案、记录、思想漂流、报告、Margin AI、搜索、设置的中英文页面标题去掉结尾句号（Auth 登录页标题未动）。
- 书架「打开的书」右页：删除「编年 / 念头的次序」栏头；空态只留一行「等待第一条笔记 / Waiting for the first note」；右下角始终显示笔记数（`0 条笔记` / `0 NOTES`），去掉「出处锁定」和「等待中」；删除对应未用 i18n key（chronology / of_thoughts / no_fragments / empty_msg / source_lock / waiting）。
- 打开的书字体：简介与笔记正文改用「查看全部」的 IBM Plex Mono 500（13px，左页简介 60% 宽、1.7 行高）；DATE ADDED / FRAGMENTS 灰色标签改用「＋ 添加书籍」的 Be Vietnam Pro 700 大写（11px，.16em）；空态提示用 mono 13px。
- 改动：`apps/web/src/lib/i18n.tsx`、`apps/web/src/components/bookshelf/OpenBookOverlay.tsx`、`apps/web/src/styles/spec.css`。验证：`tsc -b`、`eslint --max-warnings=0`、`vitest run`（12 通过）通过。未 commit/push。

## 2026-12-26 · 首页新用户空态纯架子 + 打开书简介排版

- 首页新用户（无任何片段且无隐藏）不再显示任何空态文案（去掉 "THE FIELD IS QUIET" / 标题 / CTA），只留旋转架子与空白热敏票；全部隐藏片段时仍显示安静提示 + 恢复按钮。
- 书架「打开的书」左页简介：字号 `clamp(14px, 1.1vw, 18px)`、行高 1.3、宽度 52%→60%（仍不压右侧小书封，小书封左缘在 71%）；`.ob-left` 改 flex 纵向，简介区自适应填充并在底部为页脚留 46px，超长内容在简介区内滚动，不再压到 DELETE BOOK 页脚。
- 改动：`apps/web/src/pages/Home.tsx`、`apps/web/src/lib/i18n.tsx`（删除未用 key `home.capture_cta`）、`apps/web/src/styles/spec.css:3965`。验证：`tsc -b` 通过。未 commit/push。

## 2026-12-26 · 首页空态去掉 "Nothing to resurface yet."

- 首页空态（无片段且无隐藏）不再显示大标题 `home.empty_title`，只保留 eyebrow "THE FIELD IS QUIET" 与 "CAPTURE A FRAGMENT →" 按钮；隐藏全部片段时的 "Every fragment is resting." 保留。
- 改动：`apps/web/src/pages/Home.tsx`、`apps/web/src/lib/i18n.tsx`（删除 en/zh 未用 key `home.empty_title`）。未 commit/push。

## 2026-12-26 · 已提交并推送 GitHub

- 本地 `main` 提交 `d69c90d feat: fix cover fetching, book cover colours, nav rename and capture typography`（17 文件），已推送 `origin/main`（`0b21bbb..d69c90d`）。
- 服务器仍为 `0b21bbb`，需在腾讯云控制台执行 `bash /opt/margin/update.sh` 才会更新线上。

## 2026-12-26 · 添加书籍：换书名清空旧自动信息 + 封面按钮字号

- 添加书籍面板换书名时清空上一个书名自动补全的信息：新书名查资料失败（404）→ 清空自动填入的作者/简介，再弹手动补全框（框内预填已清空）；新书名查到了但缺作者或简介 → 对应旧自动值也清空；用户手填的内容不清。
- 封面下方操作按钮（抓取封面 / 使用默认封面 / 上传 / 清除）字号由 15px 降到 11px（内边距 9×12、最小高度 34px、字距 .12em）。
- 改动：`apps/web/src/components/bookshelf/AddBookOverlay.tsx`、`apps/web/src/styles/home.css`。验证：`tsc -b`、`eslint --max-warnings=0`、`vitest run`（12 通过）通过。未 commit/push。

## 2026-12-26 · 记录页字体降粗 + 标题级改无衬线加粗
## 2026-12-26 · 记录页字体降粗 + 标题级改无衬线加粗

- 按 K 要求，记录（Capture）页改用书架工具区同款搭配（+ ADD BOOK 式无衬线加粗 + TOTAL 12 BOOKS 式等宽常规），顶部大标题 `Collect what lingers.`（Playfair）保持不变。
- 标题级（无衬线 Be Vietnam Pro 700 大写、字距 .16em）：`WRITE IT DOWN`（移除原 Bodoni Moda 斜体覆盖）、`Book & Import.`、`Recently Added.`、`RECENT CAPTURES`、`SAVE CAPTURE`。
- 其余等宽文字不再加粗：选中书名 / 最近书籍名 / 最近卡片片段文字 600 → 500；字段标签、作者、状态、卡片日期保持 400/500。
- 改动：`apps/web/src/styles/spec.css`。验证：`tsc -b`、`eslint --max-warnings=0`、`vitest run`（12 通过）通过（CSS 改动经已运行的 Vite 热更新生效）。未 commit/push。

## 2026-12-26 · 导航栏改名 + 新增「思想漂流」
## 2026-12-26 · 导航栏改名 + 新增「思想漂流」

- 按 K 要求调整全局导航（桌面顶部 + 手机底栏共用 `NAV_ITEMS`）：`漂流 → 首页`（`/`）、`拾取 → 记录`（`/capture`）、新增 `思想漂流 → /circulation`（卡牌页），并把 `/circulation` 的高亮匹配从「记录」移到新项；顺序为 首页 · 记录 · 思想漂流 · 书架 · MARGIN AI · 报告。
- 英文文案：`HOME / RECORDS / MIND DRIFT`（手机短标签 `HOME / RECORDS / DRIFT / SHELF / AI / REPORTS`）。新增新标签页图标（叠放卡片）。
- 手机底栏从 5 项改 6 项（`polish.css` 网格 `repeat(6, 1fr)`）；e2e smoke 相应改为 6 项断言。
- 改动：`apps/web/src/components/MarginNav.tsx`、`apps/web/src/lib/i18n.tsx`、`apps/web/src/styles/polish.css`、`apps/web/e2e/smoke.mjs`。
- 验证：`tsc -b`、`eslint src --max-warnings=0`、`vitest run`（12 通过）全部通过；E2E 未复跑。未 commit/push。

## 2026-12-26 · 添加书籍封面抓取修复与选色体验（未提交）
## 2026-12-26 · 添加书籍封面抓取修复与选色体验（未提交）

- **抓取率根因（已实测）**：
  1. 豆瓣 suggest 用「书名 + 作者」合并查询时大量返回空数组（实测《活着 余华》《人类简史 赫拉利》《白夜行 东野圭吾》等均为 0 条，而单独书名全部命中）；前端书名自动补全作者后默认带上作者，导致主渠道失效。
  2. 豆瓣图片分片 `img9.doubanio.com` 会返回 200 的 JS 反爬校验 HTML（非图片），既影响书名搜索的 `pic`，也让 ISBN 页 `og:image`（同为 img9）抓取失败；`img1/img2/img3` 带 Referer 可正常返回 JPEG。
  3. 当当部分书名（实测「小王子」）直接返回“搜索无结果页”；且书名+作者查询同样不稳定。
- **后端优化**（`services/api/app/services/covers.py`）：豆瓣 suggest 改为先单独书名、再回退「书名 作者」；候选优先标题匹配项；`pic` 小图自动升级 `/l/` 大图；图片下载增加 `img1/img2/img3` 分片回退并逐个校验图片魔数；ISBN 路径同样走分片回退；当当改为先书名后「书名 作者」。新增 `services/api/tests/test_covers.py` 4 项单测（查询顺序、回退、ISBN 失败转书名、分片改写）。
- **前端**（`apps/web/src/components/bookshelf/AddBookOverlay.tsx`、`apps/web/src/lib/virtualCover.ts`、`apps/web/src/lib/color.ts`、`apps/web/src/styles/home.css`、`apps/web/src/lib/i18n.tsx`）：书名停顿后自动抓取封面（每个书名只自动尝试一次，不覆盖用户已选封面）；抓取失败（自动或手动）弹出提示框并自动切为默认虚拟封面；虚拟封面下方“随机（跟随主题）”保留，新增完整色盘（24 色 + 原生取色器完整色彩）分别设置 **书封颜色** 与 **标题颜色**，只选书封色时标题自动取高对比色；自定义颜色提交时栅格化上传持久化，随机仍交给书架按主题生成。
- **验证**：本地实测豆瓣书名抓取 15 本命中 14 本（修复前带作者查询多处 0 结果）、ISBN 9787506365437 恢复成功；服务器 curl 确认 `book.douban.com/j/subject_suggest` 与 `img1.doubanio.com` 均 200。`ruff`、`pytest`（76 通过）、`tsc -b`、`eslint --max-warnings=0`、`vitest run`（12 通过）、`vite build` 全部通过。未 commit/push，服务器仍为 `0b21bbb`，待 K 提交后运行控制台更新命令。

## 2026-12-26 · 首页/书架/字体体验修正（未提交）

- 首页 DRIFT：3D 衣架 8 个槽位始终挂满热敏票；无真实片段的槽位显示占位票（书摘位置显示“待录入...” / “To be recorded...”），占位票不可点击打开详情。改动：`apps/web/src/components/RackCarousel.tsx`、`apps/web/src/pages/Home.tsx`、`apps/web/src/lib/i18n.tsx`。
- 书架空状态：无书/未登录/出错时保留金属架（立柱 + 三块隔板），空状态文案浮在架子上方，不再整块替换掉架子。改动：`apps/web/src/pages/Bookshelf.tsx`、`apps/web/src/styles/spec.css`（`.library-empty-stage` z-index）。
- 字体统一：Bookshelf / Archive / Book detail / Capture / MARGIN AI / Thought Deck / Reports / Search & Settings 左上角大标题统一为首页同款 Playfair Display 正体粗体（去掉斜体）；Capture 页大标题以外的文字（标签、书名、输入框/文本框、导入面板、最近录入卡片）统一为 IBM Plex Mono。改动：`apps/web/src/styles/spec.css`、`apps/web/src/styles/reports.css`、`apps/web/src/styles/tool-pages.css`。
- 验证：`tsc -b`、`eslint src --max-warnings=0`、`vitest run`（3 文件 12 通过）、`vite build` 全部通过。未 commit/push，未部署服务器。

## 2026-12-26 · 一键更新脚本就绪，服务器已对齐 GitHub `0b21bbb`

- 已把 `0b21bbb firstdeploy` 部署上线（K 已 commit+push 的部署配置、V4 文档、eval 等）。服务器 `/opt/margin` 更新方式改为 **GitHub API + codeload 压缩包**（实测服务器 `git fetch` 访问 github.com 会卡住，`api.github.com`/`codeload.github.com` 可用），服务器上移除 `.git`，已部署版本记录在 `/opt/margin/.deploy_commit`。
- 服务器保留不进更新的文件：`.env`（含 `MARGIN_DOMAIN=43.143.38.59`）、`compose.http.yaml`（临时 IP+HTTP 覆盖：禁用 caddy profile、web 映射 80 端口）、`update.sh`、`backups/`；域名备案后删除 `compose.http.yaml` 并把 `.env` 的 `MARGIN_DOMAIN`/CORS 换成真实域名即切回 Caddy HTTPS。
- `/opt/margin/update.sh` 六步：查询 GitHub 最新 commit → 备份数据库（`pg_dump` 到 `backups/`，保留最近 10 份）→ 用 compare API 列出变化文件 → 下载压缩包替换代码（保留上述文件）→ 仅重建 api / 仅重建 web / 整体 `up -d --build --wait`（仅文档变化不重建）→ 健康检查；每次自动补齐 `services/api/Dockerfile` 的腾讯 pip 镜像。
- 实测（后台任务 `otmcp-b8cc75991448`）：成功从 e970172 更新到 0b21bbb；api、web 重建，postgres 未重建；三容器 healthy；`/healthz`、`/api/v1/health/ready` 200；本机访问 `http://43.143.38.59/` 首页 200、ready 200；再次运行 update.sh 返回“代码已是最新”。服务器 TAT agent active，之后可在腾讯云控制台「执行命令」保存并运行 `bash /opt/margin/update.sh` 做图形化更新。
- 本地本次仅更新 `STATUS.md`，未 commit/push，等 K 确认。

## 2026-12-26 · 腾讯云轻量服务器首次上线（IP 直连 HTTP）

- 服务器：腾讯云轻量 2核2G3M 上海，Ubuntu 24.04.4 LTS，公网 IP `43.143.38.59`，用户 `ubuntu`（已带 2G swap）。通过 OrcaTerm skill 远程操作；Docker CE 29.10.2 + Compose v5.8.1 已安装，配置了 `mirror.ccs.tencentyun.com` 镜像加速。
- `/opt/margin` 由 GitHub main `e970172` 克隆，并在服务器上补齐本地未提交的部署文件（`compose.prod.yaml` 暂不含 Caddy、web 直接映射 80 端口；修改后的 `apps/web/nginx.conf`；生成的 `.env` 含随机 DB 密码；LLM 配置留空、AI 显示未配置）。
- 服务器侧必要修补：`services/api/requirements.txt` 补 `httpx==0.28.1`（原遗漏导致生产镜像启动失败，本地已同步修改）；`services/api/Dockerfile` pip 改用腾讯 PyPI 镜像（国内直连 pythonhosted 超时）。构建与 3 个容器（postgres/api/web）均 healthy。
- 验证：`http://43.143.38.59/` 200、`/healthz` 200、`/api/v1/health/ready` 200；首页 HTML 正常返回。当前为 **HTTP 明文 + IP 访问**，`KIPPY_COOKIE_SECURE=false`，仅适合个人测试；注册首个账号由 K 在浏览器完成。
- 待办（K）：浏览器打开 `http://43.143.38.59` 注册账号验证登录；需要 AI 时在服务器 `/opt/margin/.env` 填 `KIPPY_LLM_PROVIDER=deepseek`、`KIPPY_LLM_API_KEY` 后重启 api；域名+ICP 备案完成后切换回 Caddy HTTPS（`KIPPY_COOKIE_SECURE=true`、`KIPPY_CORS_ORIGINS=https://域名`），并替换 `http://43.143.38.59` CORS。本地新增/修改文件（部署配置、`requirements.txt`、V4 S0 文档等）尚未 commit/push，由 K 决定何时提交。
- 已确认服务器 TAT agent（控制台「执行命令」）为 active，可作为图形化更新入口；但全自动更新脚本 `/opt/margin/update.sh` 尚未创建，需先由 K 提交并推送本地改动（并把服务器 Dockerfile 的腾讯 pip 镜像同步提交），再整理服务器差异（临时 IP 版 compose 改为不跟踪的 override）后建立脚本。

## 2026-12-24 · 评测候选出处清单（人工核对前）

- 新增 `eval/candidate_sources.md`：为 `PROVENANCE` 10 条与 `COMPARISON` 12 条逐条列出候选来源、DOI/链接、来源类型、核对要点和未核对状态；其余 38 条不需要外部出处（fixture/自写材料）。全部条目标记“待人工核对”，没有把搜索线索当作已验证事实。
- `eval/README.md` 已链接该清单。未修改 `cases.jsonl` 与业务代码，未执行 git 写操作。

## 2026-12-24 · 个人生产部署配置准备

- 按 K 决定（个人使用、无现成服务器/域名、大陆节点）新增生产部署配置：`compose.prod.yaml`（仅暴露 80/443，Postgres/API 不对外，增加持久化 `media-data` 卷、通过 `env_file` 传入 LLM 等配置、Caddy 自动 HTTPS）、`Caddyfile`、`.env.production.example`、`docs/DEPLOYMENT.md`（含云服务器/域名/ICP 备案/安全组/备份/更新回滚/Key 放置说明）。
- `apps/web/nginx.conf`：补充 `client_max_body_size 12m`、`proxy_http_version 1.1`、关闭 `/api/` 代理缓冲并延长读取超时，避免封面上传失败与 SSE 流式被缓冲。
- `.gitignore`：放行 `.env.production.example` 模板，真实 `.env` 仍被忽略。
- 校验：`docker compose -f compose.prod.yaml --env-file .env.production.example config --quiet` 通过。未改动业务代码，未启动服务，未执行 git 写操作；需 K 人工完成云服务器/域名购买、ICP 备案、DNS、安全组与服务器 `.env` 填写，步骤见 `docs/DEPLOYMENT.md`。

## 2026-12-23 · V4 S0 基线审计（本地 Web 基线已复验，外部依赖待授权）

- 在 main e970172 上应用 `MARGIN_V4_S0.patch` 到本地工作树：加入 V4 文档、基线、ADR、微信外部依赖记录、配置占位和固定 60 条评测任务；未修改业务代码/迁移，未 commit/push/deploy。
- 静态检查通过：Web lint / 12 Vitest / build；API Ruff / 72 pytest / Alembic 单 head `20261219_0003`；`eval/validate_cases.py` 60 条通过；`docker compose config --quiet` 通过；`.env.example` 可被 Settings 加载。
- 本地隔离 PostgreSQL 测试库 `margin_v4_s0_verify` 从空库迁移到 head 通过（12 张表 + vector 扩展），seed demo 成功；经 Vite 代理的 /health/live、/health/ready、login、me、无书名 capture、fragments/search/deck/conversations 均通过；测试库与临时进程已清理。现有 `kippyleafie` 用户库未改动（只读确认版本 `20261207_0002`）。
- Playwright 1.63.0 smoke 本地结果 21/22：唯一失败为 `desktop: no page errors` 受 `/favicon.ico` 404 影响（仓库无 favicon，非业务功能阻断，记录为小问题）。
- 真实 LLM/search/fetch/OCR 与微信回调仍阻塞（缺授权账号/供应商/预算）；S0 本地 Web 基线通过，但整体 Gate 待外部依赖，不得宣称外部能力已完成。详见 [基线审计与本地复验](docs/v4/baseline.md)、[ADR 0003](docs/adr/0003-v4-reading-exploration-baseline.md)、[微信能力记录](docs/v4/wechat-readiness.md)、[评测说明](eval/README.md)。
- 安全提醒：基线文档和种子脚本中有疑似数据库密码示例，需核对及必要时轮换；本补丁不复制密码、不重写历史。

## 当前阶段（最新）

阶段4–7 完成并经历多轮增强：核心归档闭环（书籍/书摘/笔记/阅读记录/连接/重逢批次）、MARGIN AI 持久化会话与 SSE 流式+引用、Reports/Search/Settings、全站 EN/中文即时切换均已打通；后续完成真实书封抓取（豆瓣→当当→上传→虚拟封面回退）、配色主题系统（4 预设 + 自定义 4 色）、V3.5 视觉改版（YINMIN BLUE + 虚拟书封 + Thought Deck）、笔记/书摘删除入口，以及全部书摘替换为可核实的真实原文。2026-12-19 完成 **V3.6 质量/可玩性/视觉增强**（后端正确性与测试、详情弹层可访问性与关联线索、Capture 笔记模式与草稿修复、书架/档案/书详情闭环、Thought Deck 深链/视图/定位/空态、Search/Reports/Settings/Nav 修复与细节打磨），并按 K 反馈完成删减与体验修正（参考图删除、Archive 搜索栏避让标题、书详情移除阅读记录、Reports 移除标签、Capture 仅留 Excerpt/Thought、Thought Deck Connect 点击修复与分步引导、移除排序切换并明确焦点定位按钮文案）。AI 对话需在服务端配置 `KIPPY_LLM_API_KEY` 才能回答（未配置时界面明确提示、不伪造回复）。AI 嵌入全局方案已给出、尚未实施（pgvector 语义检索 → 全局上下文助手 → 功能级 AI）。WeRead 本轮按 K 决策跳过，手动录入仍完整可用。**回滚基线**：V3.6 开始前的完整目录已打包为 `D:\KippyLeafie-baseline-20261219.tar.gz`，且 git 暂存区保留了前一版可展示文件；本轮未执行任何 git 写操作。本地开发环境当前已关闭（Vite / uvicorn / Postgres 容器均已停止）。

## 2026-12-20 · 文档去 Kippy 化清理

- 按 K 要求将产品名统一为 **MARGIN**，从所有说明文档中移除旧品牌与角色形象叙事：README、CODEX、PRD、STATUS、architecture、ADR、m1 设计/信息架构、reference-design、测试报告、V3.7 notes 及 visualcharacter 说明均已清理；删除 `docs/kippy-character-bible.md` 及 `visualcharacter/` 旧角色素材目录。
- 保留的旧字符串仅限实际代码/运行所需的技术标识：项目路径 `D:\KippyLeafie`、env `KIPPY_*`、数据库用户/库名 `kippy`/`kippyleafie`、容器名 `kippyleafie-*`、包名 `@kippyleafie/web`、Git 远端 URL、回滚基线文件名；如需连带改名需单独做代码级重构。

## 2026-12-19 · V3.7 体验与视觉优化（分支 `claude/v3.7-experience-polish`，`main` 未改动）

> 范围：只做产品体验、视觉与小功能缺陷修复；**不含任何 AI 功能改动**（MARGIN AI 页仅修布局）。PRD 作为需求基线未修改；以下新增项均为 PRD 之外的增量，等待 K 确认是否保留（见「待 K 确认」）。

- **移动端（最大缺口）**：此前手机上顶栏溢出（MARGIN AI/REPORTS 被截断）、Capture 与 Book/Archive 是被整体缩小的桌面画布、首页标题压住 3D 场景且 Shuffle 被截断。现新增底部 5 项 Tab Bar（带图标，含 iPhone 安全区），顶栏仅留品牌/搜索/头像；Capture 改为单列可滚动表单；Archive/Book 改为正常滚动页；书架改为 3 列封面网格；首页 3D 相机按屏幕宽高比自适应取景（`RackCarousel` 的 `ResponsiveFraming`）。
- **片段详情（对齐 PRD §3.1）**：主操作收敛为 Turn over / View source / Follow the thread，Pin、Hide、Delete 收入「More」次级行（原来 6 个同级按钮）。**View source 现在真正进入 Book Archive 并定位、高亮该片段**（`/book/:id?fragment=:id`，原来只是展开一行文字）；返回链接回到刚才的位置。无书的独立想法仍展开说明。新增「时间胶囊」行：*你 N 天/周/月/年前写下的*（`lib/time.ts`，纯真实时间戳）。
- **首页**：标题下新增真实数据副标题（「架上挂着 N 条想法 · 最早的一条写于 X 前」）；标题与副标题同块布局，不再重叠。
- **Capture**：保存后保留当前模式（Excerpt/Thought）与已选书，仅清空文字（原来每次保存都跳回 Excerpt 并丢书）；`Ctrl/Cmd+Enter` 保存；保存后弹出「小票」式 FILED 确认（含内容摘要、日期、跳转 Deck）；搜书无结果时给出「手动添加」入口（`/bookshelf?add=1` 直接打开添加表单）。
- **MARGIN AI 页（仅布局）**：参考布局无 header，旧 3 行网格把整块剩余高度给了输入框（桌面输入框占半屏、手机不可用）；改为消息区弹性、输入区贴底；手机单列。未改任何对话/流式/引用逻辑。
- **Thought Deck**：桌面顶栏加纸色渐变底，导航文字不再压在卡片文字上；连接计数加底；手机上工具栏收紧并隐藏提示行。
- **全局**：`/` 快捷键跳转搜索；键盘焦点环；`prefers-reduced-motion` 全局降级；选区配色；`viewport-fit=cover`。
- **字体自托管**：Be Vietnam Pro / Caveat / IBM Plex Mono（400、600）改为本地 woff2（`public/fonts/vendor`，OFL，含许可证文件，约 284KB），移除 `index.html` 里对 Google Fonts / cdnfonts 的运行时依赖（国内网络下慢或被墙，会导致字体回退）。
- **小缺陷**：详情卡日期行在无页码时多出结尾「 /」「 ·」；新增文案均补齐 EN/中文。
- **测试**：新增 `lib/time.ts` 单测（修复了「恰好满 2 年算成 1 年」的整年算法错误）、`i18n` 中英词条/占位符一致性测试；新增 `apps/web/e2e/smoke.mjs`（Playwright，22 项检查，含 9 个页面手机端无横向滚动、Capture 保存流、View source 定位流）。

**验证结果（本轮）**：`tsc -b` 通过、ESLint 0 问题、Vitest 12 项通过（原 3 项）、`vite build` 通过；后端 `pytest` 72 项通过、`ruff` 通过（后端未改动）；E2E smoke 22/22 通过（Chromium headless，390×844 与 1440×900）。

**本地应用复核（2026-12-20）**：补丁在本地分支 `claude/v3.7-experience-polish` 上 `git am` 干净应用（提交 `d99b340`），`git apply --check` 预先通过；本地复跑 `tsc -b`、ESLint（0 问题）、Vitest 12 项、`vite build` 均通过；后端 Ruff 通过、pytest 72 项通过；本地服务未启动，E2E smoke 本轮未在本地复跑（沿用上游 22/22 结果）。`main` 仍停在 `bfb1578`。

**待 K 确认（均为 PRD 之外的增量）**：① 手机底部 Tab Bar；② `/` 搜索快捷键；③ Capture 保存后「FILED 小票」确认与保留模式/书；④ 首页真实数据副标题与详情「时间胶囊」行；⑤ 字体自托管（`'IBM Plex Mono'` 与 `'Bodoni Moda'` 在仓库里实际映射到 Bricolage / Playfair 文件的历史命名未动，仅补充了真实的 IBM Plex Mono 400/600）。

**未做 / 已知**：MARGIN 不使用拟人吉祥物或角色 IP，「可玩性」通过交互与文案体现；Home chunk 仍约 912KB（性能项见 P1）；桌面端首页/各页桌面布局基本保持原样；中文界面的手机端未逐页截图复核。

**回滚**：所有改动都在分支 `claude/v3.7-experience-polish`，`main` 未改动；回滚 = 不合并该分支，或 `git revert` 其合并提交。

## 2026-12-19 · V3.6 质量 / 可玩性 / 视觉增强

- **后端正确性与测试**：
  - 搜索类 LIKE 输入统一经 `like_pattern()` 转义 `% _ \`；`PATCH` 禁止把 `title/status/source` 等核心字段置空（422 `INVALID_FIELD`）。
  - 删除书籍不再级联毁掉用户片段与阅读记录：先将 `Fragment.book_id`、`ReadingLog.book_id` 置空（新增迁移 `20261219_0003_reading_logs_book_nullable`）。
  - `GET /books/{id}/archive` 不再截断 20 条片段；连接统计只计确认且两端存活的连接；首页批次对 SQLite 朴素时间做 UTC 归一、批次号冲突重试、`/home/snoozed` 返回已隐藏片段；Deck/连接/报告/搜索等路由补齐归属与软删除过滤。
  - 后端测试从 59 增至 **72 项**（books/fragments/connections/deck/search/home/reading/reports 增补回归用例）。
- **共享前端地基**：新增 `lib/useDialog.ts`（焦点陷阱、Esc、滚动锁、焦点归还）并接入所有详情/弹层；`useLibraryBooks`/`useBookArchive` 与 `ShelfDisplayBook` 增补真实状态与时间戳；`toFragmentRecord` 修正「书摘优先」展示；i18n 增补大量空态/错误/视图文案。
- **首页 / 重逢**：恢复已隐藏片段入口（`/home/snoozed`）、真实关联线索跳转、拖拽与可访问性/降级回退补强，3D 小票纹理排版继续打磨（含中英混排）。
- **详情弹层（Home / Capture / Deck）**：统一可访问弹层与可滚动布局；FragmentDetail 拉取真实已确认连接并展示「相关片段」可继续跳转，背面无批注时有明确空态；删除入口与错误提示保持原位。
- **Capture**：重新支持 **Note / Excerpt / Thought** 三模式；草稿读写健壮化（损坏数据忽略、清空即删、懒初始化避免覆盖）；最近捕获只渲染真实前 3 条并带错误/空态；表单标签与 id 完整关联。
- **书架 / 档案 / 书详情**：路由改用稳定 id（兼容旧 slug）；Archive 新增搜索、状态筛选、排序与计数/无匹配态；BookArchive 新增阅读状态切换（乐观更新）、统计卡、片段列表跳转 Deck、阅读记录列表、封面替换/清除回退与状态刷新；OpenBookOverlay 增补加载/错误/重试与类型本地化。
- **Thought Deck（Circulation）**：
  - URL 深链真正生效：`focus`/`seed`、`thread_id`、`book_id`、`sort` 驱动 `/deck` 请求（book/thread/all）；新增排序切换（时间/关联，后按 K 反馈移除）、按书籍过滤、定位焦点按钮，并同步回 URL（可分享/前进后退）。
  - 载入或定位时按 3D 平面投影自动把焦点卡片平移至视口；平移边界改为随版面尺寸自适应（不再固定 ±820/±460）。
  - 新增加载/错误重试/空状态（引导去 Capture）；连线提示 toast 4 秒自动消失；拖动逻辑隔离详情弹层；焦点/标记描边改用主题 token。
- **Search / Reports / Settings / Nav**：
  - Search：URL `q` 双向同步、错误可重试、书籍链接改稳定 id、片段类型本地化、空摘录回退正文。
  - Reports：生成失败不再覆盖整个报告（独立错误提示）、生成结果防串周期、时间线 aria、类型本地化、书籍出处可跳转。
  - Settings：加载态、`#export` 直达滚动、导出错误独立展示、blob URL 延迟释放、语言按钮 aria-pressed。
  - MarginNav：用户菜单增补 `aria-haspopup/controls`、打开聚焦首项、↑↓/Home/End 循环、Esc 关闭并归还焦点。
- **验证**：前端 `tsc -b` 0、ESLint 0 warning、Vitest 3 项通过、`pnpm build` 通过（Home chunk 体积告警为既有非阻塞项）；后端 Ruff 全绿、pytest 72 项通过。本地服务未启动，未做浏览器实机走查（列入 P1）。未执行任何 git 写操作。

## 2026-12-19 · 按 K 反馈的删减与体验修正

- **参考图**：删除 `docs/visual-reference/ancient-jp-web/` 下 7 张参考 PNG，同步修正 STATUS 历史记录说明。
- **书详情（BookArchive）**：整块移除 Reading Logs 列表与「READING LOGS」统计卡，统计改为「片段 / 关联」两列；清理 `readingApi` 调用、`.book-detail-logs*` / `.book-detail-inline-retry` CSS 与相关 i18n 键（后端 reading-log 接口与数据保留）。
- **Reports**：移除 Tags 分布区块（JSX、`.reports-tags` 样式、`reports.tags` i18n），时间线与类型分布保留。
- **Capture**：移除 Note 模式，仅保留 Excerpt / Thought；旧草稿中的 `note` 模式自动映射为 `thought` 并保留已输入文字；kicker、面板标题与 aria 文案同步调整，相关 i18n 键清理。
- **Archive**：`.archive-toolbar` 由 `top: 10.4%` 上移至 `3.4%`，与「返回书架」同处顶栏，不再与 “The books that stayed.” 大标题重叠（仅位置调整，搜索/筛选/排序功能不变）。
- **Thought Deck / Connect**：
  - 卡片内部（含 WebGL 反光层）统一 `pointer-events: none`，点击/悬停始终落在 `.matrix-ticket-shell` 按钮本体；触屏指针不再触发反光层 DOM 替换导致点击丢失。
  - 切换 Connect 时自动关闭浏览详情；从 `focus`/`seed` 进入时自动将焦点卡设为起点；Esc 逐级关闭详情 / 清空选择 / 退出 Connect。
  - Connect 面板常驻「第 n / 3 步」引导（选起点 → 选终点 → 选关系并确认），无起点时仅显示引导与退出；卡片显示 `FROM`/`TO` 角色徽标；已连接的两张卡点击时给出提示、不再重复提交；选择目标后才展开关系/理由输入；部分失败保留选择便于重试。
- **文档**：`MARGIN_PRD_V3.0_CC.md` 同步删除 Note 模式、书详情阅读记录、Reports 标签分布，补充 Connect 引导与深链参数（`book_id`/`thread_id`）；`docs/P1_BACKLOG.md` 更新阅读记录入口说明。
- **验证**：前端 `tsc -b` 0、ESLint 0 warning、Vitest 3 项通过、`pnpm build` 通过（Home chunk 903KB 体积告警为既有非阻塞项）；后端 Ruff 全绿、pytest 72 项通过。未执行任何 git 写操作；已按 K 要求将改动 `git add -A` 加入暂存区（未 commit）。

## 2026-12-19 · Thought Deck 工具栏精简（按 K 最新反馈）

- **移除排序切换**：删除工具栏 `SORT / Chronological / Connected` 一组控件（与顶部 Connect 模式混淆）；前端请求不再携带 `sort`，`/deck` 默认时间顺序；清理 `changeSort`、`.circ-toolbar-group*` 样式与 `circulation.sort_*` i18n 键（`lib/api.ts` 与后端 `sort` 能力保留，未破坏 API）。
- **明确焦点定位按钮**：`circulation.locate_focus` 文案改为 EN `CENTER THE FOCUS CARD ⌖` / 中文 `把焦点卡片移回中央 ⌖`，点击仍把焦点卡平移回视口中央。
- **文档**：`MARGIN_PRD_V3.0_CC.md` §3.4 改为默认时间顺序、不提供排序切换（仅保留按书籍过滤与定位按钮）。
- **验证**：前端 `tsc -b` 0、ESLint 0 warning、Vitest 3 项通过、`pnpm build` 通过（Home chunk 903KB 既有告警）；后端本轮未改动。未执行任何 git 写操作；改动已 `git add -A` 加入暂存区（未 commit）。



## 2026-12-07 · 书封抓取增强（ISBN → 书名 → 虚拟封面）+ 种子 ISBN

- **需求（K）**：两条增强同时加——优先 ISBN；用户没填 ISBN 就用书名；都没找到则回退预设虚拟封面。
- **后端统一解析**：`app/services/covers.py` 新增 `resolve_cover(isbn?, title?, author?)`：先试 ISBN（非法/无结果则继续），再试书名搜索，最后返回 `None`（前端回退虚拟封面）。新增豆瓣书名搜索 `_douban_search_cover`，走 `book.douban.com/j/subject_suggest` 取首个 `pic`（原 mobile `rexxar` 搜索接口实测返回 `traversal_error`，已弃用）；当当改为通用 `_dangdang_search(key)`，书名路径复用为兜底。`POST /covers/fetch` 入参改为 `{isbn?, title?, author?}`（至少提供其一，否则 422；未命中 404）。
- **前端自动抓取**：`coversApi.fetch(params)`；`AddBookOverlay` 手动「抓取」支持 ISBN 或书名；**提交时若既没上传也没手动抓取，则自动解析封面**（ISBN 优先→书名），未命中则 `cover_url=null` 交给虚拟封面。`BookArchive` 详情「替换封面」在输入框为空时先回退使用已存 `book.isbn`，再回退书名/作者（`ShelfDisplayBook` 增可选 `isbn`）。
- **种子 ISBN（真实、豆瓣可解析）**：为 12 本书中 11 本补 `isbn`（列表见 `seed_demo.py` BOOKS）；《酸面团》暂无豆瓣可解析版本，留空→书名检索/虚拟封面。经典英文原版书用原版 ISBN（如 The Creative Act `9780593652886`）。
- **实测（宿主 venv）**：`resolve_cover(isbn=9787544722278)` → `/api/v1/covers/*.jpg`；`title=皮拉内西` → 真封面（书名路径命中）；`title=酸面团` → `None`（回退虚拟）。豆瓣 `book.douban.com/isbn/{isbn}/` 对 11 个 ISBN 均 301→书目页。
- **验证**：前端 `tsc -b` 0、ESLint 0、Vitest 3、`pnpm build` 通过；后端 Ruff 全绿、pytest 55 通过。
- **启用**：现有 demo 库需重跑 `seed_demo.py`（幂等，先删 demo 用户再建）才会写入 ISBN；随后在书架/书详情点「抓取」即可看到真实封面。

## 2026-12-07 · 配色主题系统 + 默认英文 + 卡牌桌修复

- **卡牌桌空白修复**：`Circulation` 的 `/deck` 请求 `limit:120` 超过后端上限（`le=100`）→ 422 → 卡片池为空、只剩顶部浏览/连线。改为 `limit:100`，卡片恢复正常。
- **首页换一批**：按钮文字色由橙 `#FF4D00` 改为黑 `#101114`（`.hero-shuffle`），仍显示批次号。
- **界面默认英文**：`i18n` 的 `STORAGE_KEY` 升为 `margin.locale.v2`，并移除「按账号 locale 自动切换」逻辑，首次进入恒为英文；数据（书名/书摘）保持库内中文。中文标题去句号（hero2 / quiet_title / empty_title）。
- **配色主题系统（4 套 + 原味默认 + 自定义 4 色）**：
  - 规则：4 色中 3 色作卡纸、最深一色作连接线与全站强调色；卡纸文字色按 WCAG 对比度从 4 色自动取，<4.5 回退近黑/近白（双色参考图风格）。
  - `lib/color.ts`（纯函数：亮度/对比度/`makePalette`）、`lib/theme.tsx`（`ThemeProvider`/`useTheme`、预设 margin/sandstone/macaron/dusk/neon、localStorage `margin.theme`、`PATCH /me` 跨设备同步、写入 `<html>` 内联 `--thread/--cobalt/--cyan/--mint/--cyan-bright`）。
  - 三处表面接入：首页 3D 小票（`cardTexture` + `RackCarousel` 传 `palette`）、Thought Deck 卡牌（`Circulation` 的纸/墨/连线 + `ReflectiveCard` 明暗）、虚拟书封（`virtualCover` + `toShelfBook`）。
  - 入口：仅 Settings「配色方案」区（预设色卡 + 4 个取色器），切换即时生效并同步。
  - 后端：`User.theme` JSON 可空列 + `ThemeSettings{preset, colors[4]}` 校验（仅 `#RRGGBB`）+ 迁移 `20261207_0002`（已 upgrade head）。
- **卡牌桌拖动交互修复**：`endDrag` 之前不清除拖动、`moveDrag` 无按键也平移 → 单击后整块版面永久跟随鼠标、`moved` 标志持续吞掉点击（导致无法切换连线/点卡片）。改为：拖动带 `active` 按下态，`moveDrag` 仅在按住（`buttons!==0`）时平移，松开/取消即结束；按下卡片或工具栏时清空残留拖动，保证点击（含「浏览/连线」切换与卡片选择）正常。
- 验证：前端 `tsc -b` 0、ESLint 0、Vitest 3 通过、`pnpm build` 通过；后端 Ruff 全绿、pytest 55 通过；`alembic current` = `20261207_0002 (head)`。

## 2026-12-07 · 片段详情卡区分「想法 / 书摘+思考」

- **右上角标签**：不再恒显片段类型（`REFLECTION`）。改为按来源区分：纯想法 → `THOUGHT`；书摘且写了想法 → `EXCERPT + THOUGHT`；书摘但未写想法 → `EXCERPT`（中文本地化「想法 / 书摘 / 书摘 + 想法」）。
- **翻面逻辑**：通过 thought 添加（无摘录）的片段**不再翻面**，隐藏翻面按钮（单面呈现想法本体）；通过 excerpt 添加的片段保留翻面：正面=书摘、反面=想法；若未写想法，反面空白（不再是「还没有批注」占位）。
- **数据信号**：`FragmentRecord` 增可选 `origin: 'excerpt' | 'thought'`；`toCaptureRecord` 以「是否有 `excerpt_text`」判定（excerpt 录入必有摘录、thought 录入必无），避免误判；预览数据无该字段时回退 `excerpt`（保持原预览可翻面）。
- **落地组件**：`FragmentDetail`（Capture / Home）与 `ArchiveFragmentDetail`（Circulation Deck）同步此逻辑；后者的 eyebrow 对想法不再显示「摘自书页」，并在切换片段时重置翻面。
- 验证：`tsc -b` 0、ESLint 0、Vitest 3 通过、`pnpm build` 通过。

## 2026-12-07 · 切换器修复 + Thought Deck 浮空发光线索 + 移除首页 Follow the thread

- **「浏览 / 连线」切换无法点击（根因修复）**：`.spec-header` 固定导航栏（透明但 `pointer-events:auto`）横跨顶部 54px，压住了位于 `top:18px` 的切换器并吞掉点击。改为 `.spec-header { pointer-events:none }`、仅 `.spec-nav` / `.spec-header-tools` 恢复 `auto`；同时切换器 `top → 72px`、按钮放大（字号 13、内边距 10×26、容器 5、hover 底色）。
- **卡片墙连线不可见（根因修复）**：原 `.matrix-threads` `z-index:0` 在卡面之下、且 `viewBox` 未计入矩阵 `padding:58px` 导致端点错位。改为 `top/left:58px` + `width/height: calc(100% - 116px)` 与网格 1:1 对齐，`z-index:6` 且 `transform: translateZ(30px)` 真正浮在卡墙之上。
- **浮空发光线索交互**：默认不显示连线；悬停某卡时只渲染与它相连的线（`thread-group` 渐入），**相连卡浮起**（`translateZ 38px` + 生长 + 淡描边）、**无关卡压暗后退**（`opacity .5` + `brightness .82` + `translateZ -10px`），移出复原。线为三层：发光晕 + 主描边（`--thread`）+ 沿路径流动的高光脉冲，端点光点；距离自适应上拱。连线模式选中源卡后常显其连线，悬停其它卡额外画一条虚线预览。
- **首页移除 Follow the thread**：删除 `threadId/threadRelated` 状态、相关重排、底部线索横幅、`onFollowThread` 按钮与 `fragmentsApi.connections` 调用；`FragmentDetail` 同步去掉 `onFollowThread` 属性与按钮，背面提示文案改为中性描述（`detail.follow_hint`）。
- 验证：`tsc -b` 0、ESLint 0、Vitest 3 通过、`pnpm build` 通过（Home chunk 901KB 告警仍为既有非阻塞项）。

## 2026-12-07 · V3.5 视觉/交互改版（8 项）

- **配色/字体地基**：全站移除克莱因蓝，主蓝统一为 YINMIN BLUE `#2E4C8C`（`home.css` 的 `--cobalt/--cyan/--mint/--thread` 等 token 一次改定，各处 `var()` 自动跟随）；新增 `--cyan-bright #8AA0C8` 供深色底（`.detail-sheet-back`）可读；思想连线统一 `--thread #2E4C8C`。字体补系统中文栈：标题 `Songti SC/SimSun/Noto Serif SC`，正文 `PingFang SC/Microsoft YaHei/Noto Sans SC`，未自托管子集。
- **Archive**：顶部新增「← 返回书架」入口（`.archive-back`，跳 `/bookshelf`）。
- **OpenBookOverlay**：右页改为可滚动时间线并同时展示「书摘（excerpt）+ 想法（thought）」，左页保持原样。
- **Capture**：移除 `note` 模式与 `title` 输入字段；Recent Captures 直接显示片段内容并单行截断。
- **虚拟书封**：新增 `lib/virtualCover.ts`，按书名/作者生成排版式 SVG（data-URI，三套纸色/自适应字号/中文按字断行），经 `toShelfBook` 全站生效，替代固定 `cover-XX.jpg` 回退。
- **首页**：新增显式「换一批 ↻」按钮（`hero-shuffle`，调用 `homeApi.next`，含批次号），替代原隐蔽的打印按钮；`three/cardTexture.ts` 的 `wrapText` 改为 CJK 逐字断行、拉丁按词断行，书名/书摘字号放大以撑满小票；补小屏（≤768px）下按钮与标题适配。
- **Thought Deck（Circulation）重设计**：全量池铺开（`/deck scope=all`），支持 1:1 与 1:N 建立连接、选择关系类型并写「为什么相连」备注；连接以 SVG 曲线 + `#2E4C8C` 线程绘制在 3D 倾斜平面内；修复「点卡片后页面跟鼠标动」的平移 bug（仅空白处可拖动）；保留 3D 倾斜版面。
- **中文示例数据**：`seed_demo.py` 改为全中文书籍/作者/简介、22 条中文片段、4 条中文说明连线、1 个中文 MARGIN AI 会话；demo 用户 `locale=zh-CN`、显示名「林深」；已对本地 Postgres 重跑成功（books=12、fragments=22、logs=17、links=4、conversation=1）。
- 验证：前端 `tsc -b` 0 错误、ESLint 0、Vitest 3 项通过；后端 Ruff `All checks passed`、pytest 55 通过；seed 实跑成功，库内中文与 `zh-CN` 落库确认。
- 说明：中文书目未写 ISBN（豆瓣搜索页为加密数据，不猜以免张冠李戴）；真实封面仍在「＋ ADD BOOK」或书详情填 ISBN 抓取，中国网络下豆瓣命中最佳。

## 2026-12-07 · 本地环境重启 + 演示数据复跑 + 书封网络诊断

- 环境：Docker 引擎重新启动（29.4.2）；仅用 `postgres` 容器（`localhost:5432`）。数据库迁移已在 head `64d080ab898b`，12 张核心表齐全，无需重跑。
- 重跑 `services/api/scripts/seed_demo.py`（幂等：先删旧 demo 用户再建）。确认库内：users=1、books=12、fragments=22、reading_logs=17、connections=4、conversations=1、messages=2；中文书名/作者存储正常（UTF-8）。
- 运行方式：API 用宿主 venv（`KIPPY_DATABASE_URL=...@localhost:5432`，uvicorn :8000），前端 `pnpm dev`（:3000）。均验证 200。
- 验证：`/auth/login` 200、`/auth/me` 200、`/books` total=12、`/home/batches/current` 返回 8 条、经 Vite 代理 `POST /api/v1/auth/login` 200。
- demo 账号：`demo@margin.local` / `margin1234`。
- **书封网络诊断**：本机能出网（`https://www.baidu.com` 200），但 `www.googleapis.com`、`openlibrary.org` 均连接超时（000，被墙）。现有 `POST /covers/fetch`（先 Google Books 再 OpenLibrary）在本网络下必然抓取失败 → 只能回退占位封面；手动上传（`POST /covers/upload`）与本地占位回退不受影响。
- **豆瓣可行性已实测（2026-12-07）**：`book.douban.com/isbn/{ISBN}/` + 浏览器 UA → 200 跳书目页并含 `og:image`；封面图需带 `UA + Referer: https://book.douban.com/` 才 200（裸请求 418），实测取到 341×499 真 JPEG。百度无可用书籍封面接口，不采用。
- **K 决策（2026-12-07）：豆瓣优先，回退换成国内可达站（不用 OpenLibrary）。** 已实现：
  - `covers.py`：`fetch_cover_for_isbn()` 顺序改为 `豆瓣 → 当当`；移除被墙的 Google Books/OpenLibrary。豆瓣按 `book.douban.com/isbn/{isbn}/` 取 `og:image`，附图需 `Referer`；当当按 `search.dangdang.com?key={isbn}` 取首个商品封面（`ddimg.cn`，实测 `/.../{id}-1_b_*.jpg`）。均加浏览器 UA、8s 超时、图片域名白名单、6MB 上限、魔数校验。
  - `config.py` 删除已不用的 `google_books_key`。
  - 实测：`POST /covers/fetch {"isbn":"9780593652886"}` → 200，返回同源 `/api/v1/covers/{uuid}.jpg`（豆瓣真封面 341×499），后端与 Vite 代理均 200 `image/jpeg`；已 PATCH 挂到《The Creative Act》。
  - 回归：Ruff 全绿、pytest 55 通过。
  - 说明：中文书目种子未含 ISBN（豆瓣搜索页为加密 `__DATA__`，不猜 ISBN 以免张冠李戴）；真实使用时在「＋ ADD BOOK」或书详情填 ISBN 即可抓取，中国网络下豆瓣命中中文书最佳。反爬/ToS 风险见 P1。

## 2026-12-05 · Demo 数据种子 + 本地全栈联调

- 新增 `services/api/scripts/seed_demo.py`（幂等：重跑先删 demo 用户再建）。写入：demo 用户、12 本书（finished/reading/want 与 EN/中文混排）、22 条片段（highlight/note/reflection/thought，含 tags/page/chapter/mood，3 条 pinned）、17 条阅读记录、4 条 Fragment–Connection、1 个 MARGIN AI 会话（用户+助手消息与 citations）。片段/阅读记录日期分布于 2026 全年，当月（2026-12）留量，Reports 月/年视图均有数据。
- 书籍 `cover_url` 一律留空 → 前端按索引回退到 `/covers/cover-01..18.jpg`，书架即呈现完整封面墙（验证回退逻辑）。
- 迁移：对 Docker Postgres 执行 `alembic upgrade head`，从基线 `20261111_0001` 升到 `64d080ab898b`（core archive schema）；确认 11 张核心表存在。
- 本轮运行方式（Docker api/web 镜像为 3 周前旧码且 PyPI 拉取超时，改用宿主当前代码）：
  - 仅 Postgres 用 Docker（已 `up`，`localhost:5432`）。
  - API：`services/api` 下 `KIPPY_DATABASE_URL=postgresql+psycopg://kippy:651324@localhost:5432/kippyleafie .venv/Scripts/python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000`。
  - 前端：根目录 `pnpm dev:web` → `http://localhost:3000`（`/api` 代理到 8000）。
- 验证：`/api/v1/health/ready` 200；demo 登录 OK；`/books` total=12；`/home/batches/current` 返回 8 条批次；`/reports?period=month`（2026-12）books_added=1、fragments=3、logs=2、minutes=85。Vite 经代理 `/api/v1/health/ready` 200、首页 200。
- demo 账号：`demo@margin.local` / `margin1234`。
- 待办：真实书封方案待 K 决策后实现（见 P1_BACKLOG）。

## 2026-12-05 · 真实书封（抓取 + 上传）+ 添加书籍表单

- 方案：K 选择「混合」——填 ISBN 自动抓取，抓不到可上传，均无则回退占位封面；详情页支持替换。
- 后端（不新增依赖）：
  - `config` 增 `media_dir`（默认 `media`）、`google_books_key`（可选，提高配额）；`.gitignore` 忽略 `media/`。
  - `app/services/covers.py`：魔数校验（JPEG/PNG/GIF/WebP）、6MB 上限、存 `media/covers/{uuid}.{ext}`、`fetch_cover_for_isbn()` 先 Google Books 再 OpenLibrary 兜底；不做重编码（Pillow 未引入，记 P1）。
  - `app/api/v1/routes/covers.py`：`GET /api/v1/covers/{name}`（公开、`immutable` 强缓存、防目录穿越）；`POST /covers/upload`（登录，JSON base64 data URL）；`POST /covers/fetch`（登录，JSON `{isbn}`，无结果 404 `COVER_NOT_FOUND`）。
  - 封面一律同源 `/api/v1/covers/...`，`OpenBookOverlay` canvas 取色不被污染。
- 前端：
  - `lib/api.ts` 新增 `coversApi.upload/fetch`。
  - 新增 `components/bookshelf/AddBookOverlay.tsx`（双栏：左封面预览+抓取/上传/清除，右表单 标题/作者/ISBN/页数/语言/状态/简介），提交 `booksApi.create({..., cover_url})`。
  - `Bookshelf` 头部工具区加「＋ ADD BOOK」入口；创建成功关闭并 `reload()`。
  - `BookArchive` 封面下加「替换封面」：按 ISBN 抓取 / 上传 / 清除，成功 `PATCH /books/{id}` 即时换图。
  - 新增 `addbook-*` 与 `book-detail-cover-*` 样式（追加到 `home.css`，仅新增不改旧规则）；补 EN/zh 文案。
- 验证：后端 pytest 55 通过、Ruff 全绿；前端 ESLint 0 error、`tsc + vite build` 通过；真实 HTTP 端到端登录→上传→带封面建书→读取 `cover_url` 干净同源→删除 204 通过。
- 环境限制：当前沙箱无外网，Google Books/OpenLibrary 均 ConnectTimeout，`/covers/fetch` 在本机只能回退 404；成功分支已用注入图片验证存储正确。K 在联网环境点「按 ISBN 抓取」即可实际拉取。

## 2026-12-05 · 阶段4–7 重逢 / Agent / 报告 / 加固（前后端完成）

后端（此前完成，本轮回归验证）：

- 首页重逢：`/home/current|next` 批次、`fragments` 的 pin / snooze / unsnooze；结合 `last_surfaced_at` / `snoozed_until` 选择浮出片段。
- Fragment–Connection：查询与创建关联，供“沿线索”重排。
- Deck / Search / ReadingLog：`/deck`（scope/sort/focus/thread/book）、全局搜索、阅读记录。
- Reports：周期统计（新增/读完书籍、阅读记录与分钟、片段/类型/标签/时间线）+ 快照；无模型 Key 时 AI 洞察明确不可用。
- Agent：会话/消息持久化、SSE 流式（tool / citations / message / error / done 帧）、LLM adapter 走 OpenAI 兼容 `chat/completions`（`deepseek-flash`）；Key 仅在服务端 env；`AI_NOT_CONFIGURED` 明确返回。
- 测试：后端 pytest 55 项通过，Ruff `All checks passed`。

前端：

- `lib/api.ts` 扩展 `homeApi / connectionsApi / deckApi / searchApi / readingApi / reportsApi / agentApi / meApi` 及全部类型。
- 新增 `lib/i18n.tsx`：EN / zh-CN 扁平字典、`LanguageProvider`（嵌套于 AuthProvider）、`localStorage: margin.locale`、登录后 PATCH `/me` 持久化、`document.documentElement.lang` 同步。
- `Home.tsx`：接真实重逢批次；Pin/Hide（snooze 30 天）/Restore、沿线索按连接重排；错误/加载/空状态。
- `Circulation.tsx`：接 `/deck`，支持 `focus/seed/thread/book/scope/sort` 查询参数；匿名回退预览数据。
- `MarginAI.tsx`：真实会话列表/新建/读取/发送；SSE 增量渲染、引用跳转 `/circulation?focus=`、中止控制；未配置与错误状态明确提示。
- 新增 `Reports.tsx + styles/reports.css`：周期切换、指标卡、时间线、类型/标签分布、洞察与出处跳转、生成报告。
- 新增 `Search.tsx`：防抖 280ms 搜索书籍/片段，结果跳转。
- 新增 `Settings.tsx`：显示名保存、语言切换（即时生效并持久化）、档案 JSON 导出、登出。
- 新增 `styles/tool-pages.css`；`App.tsx` 增加 `/reports` `/search` `/settings` 路由并接入 `LanguageProvider`。
- `MarginNav`：所有导航项改 `Link`，搜索图标可点，用户菜单接 Settings / Data & Export / Sign Out。
- 全站 i18n 接线：Home、FragmentDetail、ArchiveFragmentDetail、Bookshelf、Archive、BookArchive、Capture、Circulation、MarginAI、Reports、Search、Settings、Auth、MarginNav、OpenBookOverlay、`library.ts` 书架标签（状态/页数/未知作者/加入档案）均走字典。
- 验证：前端 ESLint 0 error 0 warning（已清理 2 条旧 unused-disable）、`tsc + vite build` 通过、Vitest 3 项通过。
- 保持现有视觉结构/类名不变，仅新增页面与所需样式；表单/弹层文案改为可翻译文本。
- Git：提交 `3905566 feat: complete archive loops, MARGIN AI, reports and i18n`，已推送 `origin/main`。未提交内容：`.env`、真实 Key、PRD/STATUS/docs 等（由 `.gitignore` 与 `.git/info/exclude` 排除）。

## 2026-12-05 · 阶段3 记录闭环（后端 + Capture）

- 新增 `app/api/v1/routes/fragments.py`：`GET/POST /api/v1/fragments`、`GET/PATCH/DELETE /api/v1/fragments/{id}`。
- `kind` 校验：`highlight` 必须有 `excerpt_text`；`note/reflection/thought` 必须有 `content_text`；不满足返回 422 `INVALID_FRAGMENT_BODY`。
- 列表支持 `q`（标题/摘录/正文模糊）、`kind`、`book_id`、`pinned`、`sort=created_desc|updated_desc`、分页（page_size 上限 100）；排除软删除。
- 全接口按 `user_id` 隔离；书籍关联校验归属（越权 404 `BOOK_NOT_FOUND`）；片段不存在或越权 404 `FRAGMENT_NOT_FOUND`。
- 软删除：`DELETE` 置 `deleted_at`，不物理删除；Archive 聚合的片段与统计同步排除。
- 新增 `tests/test_fragments.py` 10 项；后端 pytest 总计 33 项通过，Ruff 通过。
- 前端 `lib/api.ts` 新增 `fragmentsApi`（list/get/create/update/remove）与相关类型；`toQuery` 支持 boolean。
- 新增 `lib/fragments.ts`：日期格式化、`toCaptureRecord`（ApiFragment → FragmentRecord）、`useRecentFragments`（认证感知 + refresh）。
- `Capture.tsx` 全面重写：
  - Note/Excerpt/Thought 三种模式真实保存（excerpt→`highlight`，note→`note`，thought→`thought`），校验与错误提示。
  - 草稿自动保存：`localStorage` key `margin.capture.draft.v1`，600ms 防抖，状态显示 `DRAFT RESTORED` / `DRAFT AUTO-SAVED`（PRD 原为 IndexedDB —— 功能等价偏差，已记 P1）。
  - 书籍下拉与搜索改为 `useLibraryBooks` 真实数据，可选关联（“No linked book”）。
  - RECENT CAPTURES 改为 `useRecentFragments` 真实数据，点击打开 `FragmentDetail` 叠层。
  - 按 PRD §2/§3.3 移除死控件：微信读书浮层、Enter ISBN / ADD MANUALLY、写死“Drafts (2)”、演示预填文本与装饰图标（**视觉有变动**，因 PRD 要求）。
- `FragmentDetail.tsx` 的 Pin / Follow / Hide 改为可选回调，仅传入时渲染，避免 Capture 复用时出现死按钮；`View source` 保留。
- `spec.css` 增补 Capture 相关细样式（保存状态、草稿状态、登录引导、书籍占位、空提示）。
- 前端验证：ESLint 0 error（2 条既有 warning）、生产构建通过、Vitest 3 项通过。
- 真实 HTTP 端到端（临时 SQLite，不触碰 Postgres）：注册 201 → 建书 → 建 highlight 201（tags/page）→ 非法 note 422 → 筛选列表 → pin PATCH → archive 统计 → DELETE 204 → 列表清空，均通过；临时数据已删除。

## 2026-12-05 · 阶段2 书籍闭环（后端完成）

- 新增 `app/api/v1/routes/books.py`：`GET/POST /api/v1/books`、`GET/PATCH/DELETE /api/v1/books/{id}`、`GET /api/v1/books/{id}/archive`。
- 列表支持标题/作者模糊搜索 `q`、状态过滤 `status`、排序 `sort=updated_desc|created_desc|title_asc`、分页 `page/page_size`（上限 100）。
- 所有接口按 `user_id` 隔离；未登录返回 401，越权访问返回 `BOOK_NOT_FOUND`。
- `PATCH` 状态切到 `reading` 自动补 `started_at`，切到 `finished` 自动补 `finished_at`；非法状态由 Pydantic 返回 422。
- Archive 聚合返回书籍信息、最近 20 条未删除 Fragment 摘要，以及 fragment/reading_log/connection 三项统计。
- `schemas.py` 增加 BookCreate/BookUpdate/BookResponse/BookListResponse/FragmentSummary/BookArchiveStats/BookArchiveResponse。
- 新增 `tests/test_books.py` 10 项测试；后端 pytest 总计 23 项通过，Ruff 通过。
- 前端 `src/lib/api.ts` 新增 `booksApi`（list/get/create/update/remove/archive）及 `ApiBook`/`BookListResponse`/`BookArchiveResponse` 类型。
- 登录/注册 UI（K 确认：复用现有杂志语法）：新增 `/auth` 页面 `pages/Auth.tsx` + `styles/auth.css`（「READER FILE」登记卡），MarginNav 用户菜单接入真实登录态与 Sign Out。
- 认证状态：新增 `lib/auth.tsx`（AuthProvider/useAuth，启动时 `/auth/me`）；未登录时书架/档案显示空状态并引导登录。
- 真实数据源（K 确认：完全切真实数据）：新增 `lib/library.ts`（`useLibraryBooks`/`useBookArchive`，ApiBook → ShelfDisplayBook 映射，封面缺失循环使用 `/covers` 占位）；Bookshelf、Archive、BookArchive 全部改为 API 数据；OpenBookOverlay 的时间线改为读取 `/books/{id}/archive` 的真实 fragments。
- 空状态：新增 `components/LibraryEmpty.tsx` + `.library-empty` 样式（杂志语法：kicker + 衬线文案 + 下划线链接）。
- 创建书籍时若直接给 `reading`/`finished` 状态，自动补 `started_at`（`finished` 同时补 `finished_at`）；新增对应测试。
- 前端验证：ESLint 0 error（2 条既有 unused-disable warning）、生产构建通过、Vitest 3 项通过。
- 真实 HTTP 端到端（临时 SQLite，不触碰 Postgres）：live 200、未登录 `/books` 401、注册发 Cookie、创建书籍、搜索列表、archive 聚合、PATCH finished 补时间戳，均通过；临时数据已删除。
- 遗留（已记入 `docs/P1_BACKLOG.md`）：书籍创建/编辑 UI、加载更多/分页、封面存储、Capture/Circulation 仍为演示数据。

## 2026-12-04 · V3.0 前端接管与阶段0

- 前端正式定为 MARGIN V3.0 定稿版：`marginFront/app` 已迁入唯一目录 `apps/web`；旧 `marginFront` 残留、旧 `apps/web` 原型、`.archive/.sites/.tmp`、根 `node_modules`、`.venv` 已清理。
- 修复 pnpm 不可用：全局安装 `pnpm@11.25.0`（D:\nodenpm\npm_global）；`pnpm dev:web` → http://localhost:3000 返回 200。
- 阶段0 收尾：新增 `ErrorBoundary` 防白屏；新增 Vitest 冒烟测试 3 项；`lint` 0 error、`build` 通过；**未改任何视觉/CSS**。
- 锁定决策：对话模型 `deepseek-flash`（V4.1-Flash）；嵌入 OpenAI `text-embedding-3-small`（DeepSeek 无 embeddings）；认证 P0 为邮箱/手机号 + 密码。
- P1 与延后优化清单见 `docs/P1_BACKLOG.md`。
- 下一阶段：阶段1 数据地基（模型 + Alembic 迁移 + 认证 + user_id 隔离 + 前端 API client + CORS 3000）。

### 2026-12-04 · 阶段1 数据地基（首轮完成）

- 后端新增核心模型：User / AuthSession / Book / Fragment / ReadingLog / Connection / HomeBatch / Conversation / Message / UserMemory / ReportSnapshot；统一 `user_id`，UUID 主键，UTC 时间。
- 认证：邮箱或手机号 + 密码（scrypt KDF）、会话令牌仅存 SHA-256 哈希、HttpOnly + SameSite=Lax Cookie；接口 `/api/v1/auth/register|login|logout|me`。
- Alembic 新增迁移 `64d080ab898b_core_archive_schema`（down_revision `20261111_0001`）；Postgres 离线 SQL 编译通过；**尚未在真实 Postgres 实跑**（Docker daemon 未启动）。
- 测试：新增 SQLite 集成测试 9 项，后端总计 13 项通过；Ruff 通过。
- 前端：新增 `src/lib/api.ts`（fetch + Cookie + 统一错误）；Vite `/api` 代理到 8000；Nginx `/api/` 反代到 `api:8000` 使 Cookie 同源；`VITE_API_BASE_URL` 默认改 `/api/v1`；CORS 增加 `http://localhost:3000`。
- 验证：前端 build / lint（0 error）/ test（3）通过；后端 Ruff + pytest（13）通过。
- 暂缓：EmbeddingChunk / Integration / ImportJob / ExternalRecordMap 表在阶段5/7 引入；登录注册 UI 未接（避免改视觉，阶段2 接入）。
- Git：首次提交 `0b019fa`（`feat: initialize MARGIN V3.0 web app and core API`，194 文件，仅 apps/services/CI/scripts 等可展示代码）。PRD/README/STATUS/CODEX/docs 等个人内容由 `.git/info/exclude` 排除，未提交。
- Git 远程：已推送 `main` 到 https://github.com/ayanam1re111/KippyLeafie ；因直连 GitHub reset，已设置 git 全局代理 `http(s).proxy=http://127.0.0.1:7897`。

---
（以下为历史记录）

## 历史阶段

M0、M1 已完成。

## 总体状态

| 项目 | 状态 | 说明 |
|---|---|---|
| PRD 分析 | 已完成 | PRD V1.0 已作为需求基线 |
| 架构决策 | 已完成 | 模块化单体、FastAPI、React、PostgreSQL + pgvector |
| 仓库初始化 | 已完成 | Git `main` 分支、基础规范、文档与 ADR 已建立 |
| 前端骨架 | 已完成 | React、TypeScript、Vite、路由与 Query 基础入口 |
| 后端骨架 | 已完成 | FastAPI 工厂、配置、数据库连接、存活与就绪检查 |
| 数据库环境 | 已完成 | PostgreSQL 17 + pgvector、Alembic 初始迁移与持久卷均已实跑验证 |
| 自动化测试 | 已完成 | ESLint、Vitest、构建、Ruff、Pytest 与配置检查通过 |
| CI | 已完成 | GitHub Actions 包含 Web、API 与 Compose 三个 Job |
| M1 视觉与主要页面 | 已完成 | 设计 Token、响应式 AppShell、首页、书架及四个一级页面结构已完成 |

## 已完成记录

- 2026-11-11：完整阅读并分析产品 PRD。
- 2026-11-11：确认认证、同步、AI Provider 与 WeRead MCP 的默认技术方向。
- 2026-11-11：确认参考图仅作为后续视觉方向，本轮不复刻页面。
- 2026-11-11：完成本机开发环境盘点。
- 2026-11-11：初始化 Git 仓库，建立基础规范、架构说明、视觉参考边界与 ADR。
- 2026-11-11：将 Git 默认分支切换为 `main`。
- 2026-11-11：建立 React + TypeScript + Vite 前端骨架和无正式视觉的 M0 状态页。
- 2026-11-11：建立 FastAPI 模块化入口、配置层、数据库连接与健康检查。
- 2026-11-11：建立 Docker Compose、PostgreSQL + pgvector、Alembic 迁移、容器健康检查与本地启动脚本。
- 2026-11-11：Docker Compose 配置校验通过，Python 与迁移脚本语法检查通过。
- 2026-11-11：完成 README、开发/测试脚本、pnpm 锁文件和 GitHub Actions CI。
- 2026-11-11：前端 ESLint、Vitest 1 项测试和生产构建通过。
- 2026-11-11：后端 Ruff 和 Pytest 3 项测试通过。
- 2026-11-11：Compose 配置和 CI YAML 解析通过。
- 2026-11-11：Docker Desktop 的 WSL 发行版处于 Stopped，后台启动未成功；未虚报容器端到端通过。
- 2026-11-12：定位 Docker Desktop 4.72 的陈旧 AF_UNIX reparse point 故障；以可回滚改名方式隔离 `Docker/run` 和 `docker-secrets-engine` 运行目录，未执行恢复出厂设置。
- 2026-11-12：Docker Desktop 引擎恢复，完成 `docker compose up --build -d`。
- 2026-11-12：允许 pnpm 在容器内执行 `esbuild` 安装脚本，并新增 `.dockerignore`，避免本机 `node_modules` 覆盖 Linux 容器依赖。
- 2026-11-12：修复 API 对逗号分隔 CORS 环境变量的解析，并增加对应回归测试。
- 2026-11-12：修复 Web 容器健康检查的 IPv4 回环地址；Web、API、PostgreSQL 三个容器全部 Healthy。
- 2026-11-12：确认 Web 返回 200，API live/ready 正常，pgvector 已启用，Alembic 版本为 `20261111_0001`。
- 2026-11-12：新增 `CODEX.md`，约定项目文件、缓存、构建产物和容器数据能放 D 盘时优先放 D 盘。
- 2026-11-12：用户完成 M0 页面验收，同意进入 M1。
- 2026-11-12：建立 M1 页面信息架构和设计 Token/公共组件视觉规范。
- 2026-11-12：将 pnpm store、cache、state 固定到 D 盘项目目录，避免项目依赖缓存继续写入 C 盘。
- 2026-11-12：完成响应式 AppShell、六个一级区域和 M1 二级路由；桌面侧栏、平板图标栏和手机底部导航已实机检查。
- 2026-11-13：再次以可回滚改名方式隔离 Docker Desktop 4.72 自动生成的陈旧 AF_UNIX 运行目录，Docker Engine 恢复；未删除用户数据或恢复出厂设置。
- 2026-11-13：完成 M1 首页代表性视觉（该版本视觉已被后续 V3.5/V3.7 改版取代）。
- 2026-11-13：完成书架页阅读状态切换、演示数据搜索、进度、空状态和响应式网格。
- 2026-11-13：完成随记、MARGIN AI、阅读报告和设置四个一级页面的可浏览结构。
- 2026-11-13：完成桌面端和 390×844 手机端浏览器验证；六个一级页面均无横向溢出。
- 2026-11-13：重建 Web/API 容器，M1 前端进入实际 Docker 交付版本。
- 2026-11-13：M1 最终验收通过：Web 返回 200，API live/ready 正常，Web/API/PostgreSQL 三个容器均 Healthy，pgvector `0.8.7`，Alembic `20261111_0001`。

## 当前任务清单

- [x] 初始化 Git 仓库与基础规范。
- [x] 建立 React + TypeScript + Vite 前端骨架。
- [x] 建立 FastAPI 模块化后端骨架。
- [x] 建立 PostgreSQL + pgvector 与 Docker Compose。
- [x] 增加前后端健康检查和基础测试。
- [x] 增加环境变量模板、CI 和开发脚本。
- [x] 完善 README 与架构说明。
- [x] 执行代码、测试和配置验证并记录结果。
- [x] 执行 `docker compose up --build -d` 端到端验证。
- [x] 固定 M1 页面信息架构与路由。
- [x] 建立 M1 视觉变量和公共组件规范。
- [x] 实现响应式 AppShell、一级导航和页面路由。
- [x] 完成首页代表性视觉。
- [x] 完成书架代表性视觉与 M1 本地筛选交互。
- [x] 完成随记、MARGIN AI、阅读报告和设置的可浏览结构。
- [x] 完成 M1 桌面端与手机端响应式检查。
- [x] 重建 Docker 交付版本并完成最终验收。

## M1 明确不包含

- 真实用户认证业务。
- 书籍、进度、随记和设置的真实持久化。
- Agent、RAG、OCR 与微信读书 MCP 接入。
- 真实模型 API Key 或个人阅读数据配置。

## 已知非阻塞项

- Docker Desktop 4.72 在本机可能再次生成无法访问的 Windows AF_UNIX 运行目录；建议在 M1 验收后单独安排升级验证，当前不影响项目容器运行。

## 验证结果

| 检查 | 结果 |
|---|---|
| ESLint | 通过 |
| Vitest | 3 项通过 |
| TypeScript + Vite 生产构建 | 通过 |
| Ruff | 通过 |
| Pytest | 4 项通过 |
| Docker Compose 配置 | 通过 |
| GitHub Actions YAML | 通过 |
| Docker 容器端到端启动 | 通过，Web/API/PostgreSQL 均 Healthy |
| Web 页面 | `http://localhost:5173` 返回 200 |
| API 健康检查 | live/ready 均返回 `status=ok` |
| PostgreSQL 扩展与迁移 | pgvector 已启用；Alembic `20261111_0001` |

## 下一检查点

等待用户验收 M1。验收后进入 M2：数据模型、认证基线、书籍 CRUD、阅读进度与书摘/笔记持久化；不会提前接入 Agent 或自行扩展 PRD。

## 2026-11-19 · M1.1 视觉方向调整（历史记录）

- 早期 M1.1 的拟人角色视觉探索已废弃，不再属于 MARGIN 产品范围；当前视觉以 `apps/web` 与 V3.5/V3.7 视觉改版为准。
- 曾归档的古早日系网页/海报参考图已于 2026-12-19 按 K 要求删除。
- 当前前端 TypeScript、ESLint、生产构建通过；Vitest 在受限环境启动 worker 超时的问题后续已恢复并在 V3.6/V3.7 验证通过。

## 2026-12-08 · 本地后端一键启动脚本

- 新增 `scripts/dev-backend.ps1`：从 `.env` 读取 POSTGRES_USER/PASSWORD/DB/PORT 拼出 localhost 数据库地址，若 `kippyleafie-postgres-1` 容器未运行则自动 `docker start`（找不到容器时回退 `docker compose up -d postgres`），随后在 `services/api` 启动 `uvicorn app.main:app --reload`。
- 用法：项目根目录执行 `.\scripts\dev-backend.ps1`；前端仍用 `pnpm dev:web`（Vite :3000，/api 代理到 :8000）。
- 验证：脚本实测启动成功，`/api/v1/health/live` 与 `/api/v1/health/ready` 均返回 200（ready 含数据库连通检查）；验证后已停止测试进程，8000 端口已释放。
- 未改动 `.env`、后端与前端业务代码。

## 2026-12-08 · 新增书籍面板改版 + 按书名补全资料

- 封面操作改为三个按钮：抓取封面 / 使用默认封面 / 上传封面。
  - 使用默认封面会显示当前主题的 3 个卡纸色块，可任选；不选则走「随机（跟随主题）」。
  - 选色后提交时把虚拟封面栅格化为 PNG 并通过 `/covers/upload` 持久化；随机与抓取失败仍回退书架虚拟封面。
- 删除「页数」「语言」字段；ISBN 与「状态」同行，ISBN 下方新增提示语（中英）：填写 ISBN 可匹配到对应版本的封面，更准确。
- 书名输入停顿 700ms 后自动调用新增的 `POST /api/v1/books/lookup`（豆瓣搜索取作者、详情页取简介），仅填充空字段或上一次自动填充的值，不覆盖用户输入。
- 查询未命中时弹出与面板同风格的提示框，内含作者/简介输入框，可「填入表单」或「稍后填写」。
- 提交时若用户未选择任何封面，仍按 ISBN → 书名自动抓取真实封面，失败回退虚拟封面（按 K 确认）。
- 已知限制：同名书可能匹配到别的版本（如「酸面团」命中另一本同名书），自动填充仅在字段为空时发生，用户可修改；英文书名在豆瓣建议接口常查不到，会走后端 404 → 弹窗手动填写。
- 涉及文件：
  - `services/api/app/services/covers.py`（新增 `_douban_suggest`、`_douban_subject_details`、`lookup_book_metadata`）
  - `services/api/app/api/v1/schemas.py`（BookLookupRequest/Response）
  - `services/api/app/api/v1/routes/books.py`（POST /books/lookup）
  - `apps/web/src/lib/api.ts`、`apps/web/src/lib/virtualCover.ts`
  - `apps/web/src/components/bookshelf/AddBookOverlay.tsx`
  - `apps/web/src/lib/i18n.tsx`、`apps/web/src/styles/home.css`
- 验证：
  - 后端 Ruff 通过；Pytest 57 项通过。
  - 前端 tsc -b、ESLint（0 warning）、Vitest 3 项、pnpm build 均通过。
  - 接口实测：登录 demo 账号后 `POST /books/lookup {"title":"人间失格"}` 返回作者「太宰治」与简介；未命中返回 404。
  - 验证用后端进程已停止，8000 端口已释放；未执行任何 git 写操作。

## 2026-12-08 · 添加书籍回车防误提交 + 资料补全引导 + Archive 列表可滚动

- 添加书籍面板：
  - 表单增加 keydown 拦截：单行输入框（书名/作者/ISBN）内按回车不再触发表单提交，避免输入书名时误提交；多行简介仍正常换行，提交仅走按钮；中文输入法组词回车不拦截。
  - 书名输入框下方新增常驻提示（中英）：中文「输入书名后，会自动补全作者与简介。」英文 “Type a title — the author and summary fill in automatically.”，让自动补全功能可被发现。
- Archive（View all）页：
  - 删除左侧分类筛选列表（`CATEGORIES`、`.archive-categories` 标记与样式、`archive.cat_*` / `archive.cat_aria` i18n 键一并移除）。
  - 列表不再截断为前 10 本（去掉 `slice(0, 10)`），列表区域改为 `top: 23.8%` / `bottom: 6.5%` 的纵向滚动区（细滚动条），所有书籍均可滚动查看；左边界对齐标题（`left: 6.07%`），填补原分类列空位。
- 涉及文件：
  - `apps/web/src/components/bookshelf/AddBookOverlay.tsx`
  - `apps/web/src/pages/Archive.tsx`
  - `apps/web/src/styles/spec.css`
  - `apps/web/src/lib/i18n.tsx`
- 验证：前端 tsc -b、ESLint（0 warning）、Vitest 3 项、pnpm build 均通过（打包 chunk 体积警告为既有问题）。未执行任何 git 写操作。

## 2026-12-08 · 开卷详情信息精简 + 状态下拉框风格化 + 删除书籍

- 开卷详情（书架点开书的书页浮层，`OpenBookOverlay`）：
  - 删除「页数」信息项，「阅读日期」改为「加入日期」（数据仍取书籍 `created_at`）。
  - 删除封面下方「封面图版 / {no}」文字说明；相应 `openbook.pages` / `openbook.cover_plate` i18n 键与 CSS 选择器一并清理。
  - 左页页脚新增「删除书籍」入口：点击后原地展开「确定删除这本书吗？删除 / 取消」，调用 `DELETE /api/v1/books/{id}`；删除成功后关闭浮层并刷新书架列表，失败显示提示。
- 添加书籍面板：
  - 「状态」由原生 `<select>` 改为与页面同风格的自定义下拉（纸色面板、等宽字体、细滚动条风格阴影），支持点击外部/Esc 关闭、方向键外的键盘 Enter 激活。
  - ISBN、简介的占位提示按作者字段的样式加「（可选）」；ISBN 下方提示改为「填写 ISBN 有助于抓取当前书籍版本的封面。」（删掉“选填。”前缀）。
- 涉及文件：
  - `apps/web/src/components/bookshelf/OpenBookOverlay.tsx`
  - `apps/web/src/pages/Bookshelf.tsx`
  - `apps/web/src/components/bookshelf/AddBookOverlay.tsx`
  - `apps/web/src/styles/spec.css`、`apps/web/src/styles/home.css`
  - `apps/web/src/lib/i18n.tsx`
- 验证：前端 tsc -b、ESLint（0 warning）、Vitest 3 项、pnpm build 均通过（打包 chunk 体积警告为既有问题）。未执行任何 git 写操作。

## 2026-12-08 · 删除书籍按钮视觉隔离

- 开卷浮层左页页脚的「删除书籍」改为带细边框、浅底、等宽小字的大写按钮样式（确认态的「删除 / 取消」同款），与页脚静态展示文字（衬线斜体）明显区分，并与其他页脚内容加大间距。
- 仅改样式：`apps/web/src/styles/spec.css`。pnpm build 通过。

## 2026-12-13 · 首页小票排版（文字下移、行距放松）

- `paintTagFront` 重排小票正面：顶部留白 64u→84u，并在空间富余时按剩余空间最多再下移 40u，文字不再贴着小票上沿。
- 标题行距 46u→56u（两行书名不再叠字）；作者分隔线、订单区段落间距微增（26u→28u、30u→32u）。
- 书摘行距改为自适应：空间不足时先收紧行距，极端长文本再裁末尾并加省略号，保证合计/条码区不被顶出票面。
- 涉及文件：`apps/web/src/three/cardTexture.ts`
- 验证：前端 tsc -b、ESLint（0 warning）、Vitest 3 项、pnpm build 均通过。未执行任何 git 写操作。

## 2026-12-13 · 书摘替换为真实原文（去除自造句子）

- 依据 K 的要求，将书摘类内容全部替换为所引书目中可核实的真实原文（逐本对照出版社摘录 / Google Books / 作者官网 / archive.org 等，非引语农场）；个人 Margin 笔记、Reflection、Thought 等自写内容保持不动，书目范围不变。
- 匿名/预览数据 `apps/web/src/data/fragments.ts`：40 条 `previewFragments` 的正文全部换为核实原文（如 The Creative Act、Invisible Cities、Bluets、The Book of Disquiet、The Rings of Saturn、Meditations、Stoner 等），批注/类型/日期/标签/关联保持不变。
- 顺带修正书中著录错误：Le Guin《On Writing》→《Steering the Craft》；《Night Walks》作者 Wordsworth → Charles Dickens；`TheMargins of Philosophy` → `The Margins of Philosophy`。
- 演示账号数据 `services/api/scripts/seed_demo.py`：6 条 highlight 摘录改为真实原文的忠实中译（创作的艺术 / 如何无所事事 / 观察的艺术 / 酸面团 / 惶然录 / 观看之道），其中两条标题随之调整（「语境是一种选择」→「质疑何为高效」，「天生未完成」→「只做梦的一生」）；其余 3 条 highlight（迷路指南 / 看不见的城市 / 人间失格）本即为真实译句，保留。
- 线上演示库采用定向 UPDATE（按 demo 用户 + 旧摘录匹配更新 `excerpt_text` / `title`），未重跑 seed，保留用户自行添加的书籍与笔记。
- 涉及文件：
  - `apps/web/src/data/fragments.ts`
  - `services/api/scripts/seed_demo.py`
- 验证：前端 tsc -b、ESLint（0 warning）、Vitest 3 项、pnpm build 均通过；后端 ruff check（app scripts）、pytest 59 项均通过；演示库 9 条 highlight 已核准为真实摘录。未执行任何 git 写操作。

## 2026-12-13 · 笔记 / 书摘删除入口（Capture + Circulation）

- 背景：后端 `DELETE /api/v1/fragments/{id}`（软删除 `deleted_at`）与前端 `fragmentsApi.remove` 早已存在，但没有任何界面调用，用户找不到删除入口。
- 范围（按 K 的确认）：只为「Capture 最近捕获详情」和「Circulation 票据详情」增加删除入口；首页 3D 小票详情不加；未登录时的静态预览数据不显示删除。
- 交互：详情浮层内出现「删除片段」按钮，点击后原地展开「确定删除这个片段吗？删除 / 取消」，确认后调用软删除接口；成功后关闭浮层并从当前列表移除，失败则在浮层内提示重试。样式沿用详情页按钮语汇，危险操作仅红色 hover/边框，不改变既有版式。
- 实现：
  - `FragmentDetail` 新增可选 `onDelete`，仅传入时渲染删除按钮（Capture 传入，Home 不传，行为不变）。
  - `ArchiveFragmentDetail` 新增可选 `onDelete`，仅 Circulation 已登录时传入；删除后同步从 `deckFragments` 和 `deckConnections` 中移除该片段。
  - 新增 i18n：`detail.delete*`（中英）。
- 涉及文件：
  - `apps/web/src/components/FragmentDetail.tsx`
  - `apps/web/src/components/archive/ArchiveFragmentDetail.tsx`
  - `apps/web/src/pages/Capture.tsx`
  - `apps/web/src/pages/Circulation.tsx`
  - `apps/web/src/lib/i18n.tsx`
  - `apps/web/src/styles/home.css`
- 验证：前端 tsc -b、ESLint（0 warning）、Vitest 3 项、pnpm build 均通过；后端删除接口已有 pytest 覆盖（`test_delete_is_soft_and_hides_fragment`）。未执行任何 git 写操作。

## 2026-12-13 · AI 嵌入全局方案（仅方案）+ 关闭本地环境

- 与 K 对齐「嵌入 AI」目标为全局蓝图 + 分阶段路线（语义向量检索 → 全局上下文助手 → 功能级 AI），方案已在对话中给出，本轮未改任何代码。
- 现状确认：`compose.yaml` 已使用 `pgvector/pgvector:pg17`；P1 已锁定 pgvector 为唯一向量存储；现有 MARGIN AI 检索为关键词计数，待升级。
- 本地环境已关闭：停止 Vite（:3000）与 uvicorn（:8000，含 reload 子进程），`docker stop kippyleafie-postgres-1`；端口已释放。

## 2026-12-15 · 状态同步（STATUS 更新至最新）

- 核对最近已完成项均已落地：书摘替换为真实原文（`apps/web/src/data/fragments.ts` + `services/api/scripts/seed_demo.py`）、Capture / Circulation 笔记与书摘删除入口（`FragmentDetail` / `ArchiveFragmentDetail` 可选 `onDelete`）、AI 嵌入全局方案（仅方案，未改代码）。
- 更新顶部「最后更新」为 2026-12-15，并重写「当前阶段（最新）」摘要，纳入书封抓取、配色主题、V3.5 改版、删除入口、真实书摘与 AI 嵌入待实施状态。
- 本地环境保持关闭：复核 3000 / 8000 端口已释放，`kippyleafie-postgres-1` 为 Exited (0)；此前两条后台任务失败通知均为主动终止进程导致的收尾，非故障。
- 本轮仅更新 `STATUS.md`，未改动代码，未执行任何 git 写操作。
