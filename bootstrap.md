# Bootstrap Guide — Git Submodule 开发指南

本项目采用 **框架主仓库 + 业务子模块** 的架构。框架代码在 `all-in-boe` 主仓库中，各业务应用（B7/B20）以 Git Submodule 形式独立管理。

## 仓库结构

```
all-in-boe/                        ← 框架主仓库（你在这里）
├── packages/                      ← 框架核心（@boe/cli, @boe/runtime 等）
├── apps/
│   ├── B7/                        ← 子模块：git@gitlabcto.boe.com.cn:.../ai-fps-b7-mdl-web.git
│   └── B20/                       ← 子模块：git@gitlabcto.boe.com.cn:.../ai-fps-b20-acc-web.git
├── pnpm-workspace.yaml            ← workspace 配置（已包含 B7/B20）
└── package.json                   ← 根 package.json
```

| 子模块 | GitLab 地址 | 分支 |
|--------|------------|------|
| B7 | `ai_op_app_center/ai_planning/b7/ai-fps-b7-mdl-web` | `main` |
| B20 | `ai_op_app_center/ai_planning/ai-fps-b20-acc/ai-fps-b20-acc-web` | `main` |

---

## 1. 首次克隆

```bash
# 克隆主仓库并自动初始化所有子模块
git clone --recurse-submodules git@gitlabcto.boe.com.cn:ai_op_app_center/ai_common/common_web/all-in-boe.git

# 如果已经 clone 了但忘记加 --recurse-submodules：
git submodule update --init --recursive
```

## 2. 安装依赖

```bash
pnpm install
```

> 依赖通过 `pnpm-workspace.yaml` 统一管理，子模块的 `workspace:*` 和 `catalog:` 引用会自动解析到框架包。

## 3. 日常开发

### 3.1 启动业务应用

```bash
# 启动 B7 开发服务器
cd apps/B7 && pnpm dev

# 或者从根目录通过 turbo 启动
pnpm turbo run dev --filter=B7
```

### 3.2 开发业务代码

业务代码在各子模块的 `src/modules/` 目录下：

```
apps/B7/src/
├── modules/            ← 业务页面（在这里开发）
│   ├── demand/         ← 需求管理
│   ├── material/       ← 物料管理
│   ├── production-data/← 生产管理
│   └── ...
├── models/             ← 数据模型
├── layout/             ← 布局组件（框架层，一般不改）
├── routes.config.ts    ← 路由配置
├── main.ts             ← 运行时配置
└── boe.config.ts       ← 构建时配置
```

### 3.3 在子模块内提交代码

```bash
cd apps/B7

# 正常的 git 工作流
git add src/modules/demand/pages/new-feature.vue
git commit -m "feat: add new demand feature"
git push origin main
```

### 3.4 更新主仓库的子模块指针

子模块提交后，主仓库的指针不会自动更新。需要显式更新：

```bash
# 在根目录
cd apps/B7 && git pull origin main          # 先拉取子模块最新
cd ../.. && git add apps/B7                 # 把新指针 stage
git commit -m "chore: update B7 submodule"  # 提交指针变更
git push origin main                        # 推送主仓库
```

---

## 4. 框架层开发

框架代码在 `packages/` 下，修改后所有子模块共享：

```bash
# 修改框架包
vim packages/plugin-request/src/index.ts

# 框架修改不需要额外步骤，pnpm workspace 会自动 link
# 直接在业务应用中测试即可
cd apps/B7 && pnpm dev
```

---

## 5. 常用 Git Submodule 命令

```bash
# 查看所有子模块状态
git submodule status

# 拉取所有子模块的最新代码
git submodule update --remote

# 只更新某个子模块
git submodule update --remote apps/B7

# 添加新的业务应用子模块
git submodule add -b main git@gitlabcto.boe.com.cn:path/to/repo.git apps/NewApp
# 然后在 pnpm-workspace.yaml 中添加 "apps/NewApp"

# 删除子模块
git submodule deinit -f apps/OldApp
rm -rf .git/modules/apps/OldApp
git rm -f apps/OldApp
```

---

## 6. 切换分支

主仓库的各分支可能包含不同的子模块组合：

```bash
# 切换主仓库分支后，同步子模块
git checkout b20-develop
git submodule update --init --recursive

# 如果子模块在某个分支上不存在，git 会自动忽略
```

---

## 7. 构建与发布

每个业务应用在 `apps/<APP>/Dockerfile` 有独立的 Dockerfile，可从 monorepo 根目录本地构建镜像：

```bash
docker build -f apps/B7/Dockerfile  -t b7-app:latest  .
docker build -f apps/B20/Dockerfile -t b20-app:latest .
```

生产部署（nginx 反向代理、端口、容器编排等）由 DevOps 统一管理，不在本仓库内。

> 历史的通用 `docker/` 构建脚本（build.sh / build.cmd / nginx.conf）已移除——nginx 反代在 DevOps 侧配置。

---

## 8. 常见问题

### Q: 子模块显示 dirty（有未提交的修改）

```bash
cd apps/B7 && git status   # 查看具体修改
git stash                   # 暂存修改
# 或
git checkout .              # 丢弃修改
```

### Q: 子模块指针 detached

子模块默认处于 detached HEAD 状态。开发前先切到分支：

```bash
cd apps/B7 && git checkout main && git pull
```

### Q: `pnpm install` 报错找不到 workspace 包

确认 `pnpm-workspace.yaml` 包含对应的子模块路径，然后：

```bash
pnpm install --no-frozen-lockfile
```

### Q: VS Code 锁定子模块目录导致操作失败

关闭 VS Code 中该子模块的文件，或重启 VS Code 后重试。Windows 上可以用 `taskkill /f /im node.exe` 强制释放锁。
