# KippyLeafie M0 架构说明

## 目标

M0 建立可运行、可测试、可扩展的工程骨架，不实现正式业务功能和视觉页面。

## 总体结构

KippyLeafie 首版采用模块化单体。React Web 通过 REST API 调用 FastAPI，FastAPI 统一处理身份、权限、业务规则、Agent 工具和外部集成。PostgreSQL 是登录后的云端主数据源，pgvector 与业务数据共用数据库。

```text
Browser
  -> React + TypeScript + Vite
  -> FastAPI REST API
  -> PostgreSQL + pgvector

FastAPI internal modules
  -> auth
  -> books
  -> reading
  -> notes
  -> journal
  -> agent
  -> rag
  -> reports
  -> sync
  -> integrations
```

## M0 边界

M0 只创建应用入口、配置、数据库连接、健康检查、测试和容器环境。各业务模块仅预留目录边界，不提前生成空洞的业务代码。

## 分层原则

后续模块遵循以下调用方向：

```text
API Router -> Application Service -> Domain Rule -> Repository -> Database
                                      -> Provider Adapter -> External Service
```

- Router 负责 HTTP 协议与输入输出。
- Application Service 负责编排用例和事务。
- Domain Rule 保存业务规则。
- Repository 隔离持久化实现。
- Provider Adapter 隔离 LLM、Embedding、OCR、对象存储和 MCP。

## 数据所有权

- 登录后的 PostgreSQL 是主数据源。
- IndexedDB 后续只保存草稿、缓存和待同步操作。
- 向量索引、报告图片和缓存属于可重建派生数据。
- 所有用户私有实体必须包含并强制过滤 `user_id`。

## 与 Java 后端的概念映射

| Java / Spring | KippyLeafie FastAPI |
|---|---|
| Controller | API Router |
| Service | Application Service |
| Repository / JPA | Repository / SQLAlchemy |
| ConfigurationProperties | Pydantic Settings |
| Filter / Security Context | Middleware / Dependency |
| Flyway / Liquibase | Alembic |

