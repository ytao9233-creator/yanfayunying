# B7 Frontend Development Guidelines

> B7 MDL 智能排产系统 — 前端开发规范

---

## Overview

B7 是基于 BOE 框架的 MDL 智能排产系统前端应用。包含需求管理、物料管理、生产管理、计划生成、结果审视、执行监控、系统管理等业务模块。

核心特征：
- BOE 框架驱动路由、布局、权限、请求
- Tailwind CSS + OpenTiny UI 组件库
- Catalog-based 依赖管理（`catalog:` + `workspace:*`）

---

## Guidelines Index

| Guide | Description | Status |
|-------|-------------|--------|
| [Directory Structure](./directory-structure.md) | 应用目录结构与文件布局 | ✅ |
| [Route Conventions](./route-conventions.md) | 路由配置规则、路径映射、显式 component | ✅ |
| [Framework Integration](./framework-integration.md) | BOE 框架集成：配置、入口、运行时 | ✅ |
| [Type Safety](./type-safety.md) | 类型安全规则与模式 | ✅ |

---

**Language**: 代码技术术语用英文，业务术语用中文。
