---
name: release
description: "Publishes new versions of all @boe/* and boe packages via changesets + pnpm to the internal verdaccio registry (npmcto.boe.com.cn:4873). Use when asked to: 发新版本 / publish / release / 发包 / 版本发布 / cut a release / ship a new version. Covers: creating a changeset, consuming it with `changeset version`, building with turbo, and publishing. Handles the linked-group version sync, apps/ exclusion, and the conventional commit for the version bump."
---

# Release — 发包流程 (changesets + pnpm → verdaccio)

本 monorepo 用 `@changesets/cli` 管理版本，发布到内部 registry
`http://npmcto.boe.com.cn:4873/`（verdaccio）。本 skill 把发新版本的全过程固化下来。

---

## 0. 关键事实（先记住这些）

| 项 | 值 |
|---|---|
| 版本工具 | `@changesets/cli` + `@changesets/changelog-git` |
| 构建 | `turbo run build`（链式，build 失败则不会 publish） |
| 包管理器 | `pnpm@10.19.0`（见 root `package.json`），**必须用 pnpm** |
| Registry | `http://npmcto.boe.com.cn:4873/`（verdaccio，需 `npm adduser` 登录） |
| 发包脚本 | `pnpm release` |
| Linked 组 | 17 个包**强制同步版本号**（见下） |
| 排除发布 | `apps/**` 全部不发布（`--filter=!./apps/**`，且 `playground` 是 `private: true`） |
| 独立版本 | `@boe/tsconfig` **不在** linked 组，单独版本（当前 0.2.x） |

**Linked 组（同步版本）**：`@boe/shared`、`@boe/build-utils`、`@boe/compiler`、
`@boe/runtime`、`@boe/core`、`@boe/cli`、`@boe/preset-buildin`、`boe`、
`@boe/plugin-request`、`@boe/plugin-router`、`@boe/plugin-model`、`@boe/plugin-enums`、
`@boe/plugin-access`、`@boe/plugin-icon`、`@boe/plugin-track`、`@boe/plugin-theme`、
`@boe/plugin-tiny-ui`。

配置来源：`.changeset/config.json`（`linked` 数组 + `baseBranch: main` + `access: public`
+ `updateInternalDependencies: patch`）。

---

## 1. 三个脚本（root `package.json`）

```jsonc
"changeset":       "changeset",                              // 交互式生成 changeset
"version-packages":"changeset version",                      // 消费 changeset → bump 版本 + 写 CHANGELOG
"release":         "turbo run build && pnpm -r --filter=!./apps/** publish --no-git-checks --access public"
```

> `--no-git-checks` 允许工作树有未提交改动也能发布（因为 version-packages 改了文件后还没 commit）。

---

## 2. 发版步骤（按顺序执行）

### Step 1 — 检查是否有 pending changeset

```bash
# .changeset/ 下除 config.json 和 README.md 之外的 .md 都是 pending
git status .changeset/
ls .changeset/*.md
```

- **有 pending changeset** → 跳到 Step 3。
- **没有** → 说明上一版发完后没有记录新变更，需要先为未发布的提交补 changeset（Step 2）。

### Step 2 — 为未发布的变更创建 changeset

先查自上次 version commit 以来改了什么：

```bash
git log --oneline <最后一次 version commit>..HEAD
git diff <最后一次 version commit>..HEAD --stat
```

**Changeset 文件格式**（YAML frontmatter + Markdown body），放到
`.changeset/<简短英文slug>.md`：

```markdown
---
'@boe/shared': patch
'@boe/build-utils': patch
'@boe/compiler': patch
'@boe/runtime': patch
'@boe/core': patch
'@boe/cli': patch
'@boe/preset-buildin': patch
'boe': patch
'@boe/plugin-request': patch
'@boe/plugin-router': patch
'@boe/plugin-model': patch
'@boe/plugin-enums': patch
'@boe/plugin-access': patch
'@boe/plugin-icon': patch
'@boe/plugin-track': patch
'@boe/plugin-theme': patch
'@boe/plugin-tiny-ui': patch
---

<type>(<scope>): <一句话摘要>

- 要点 1
- 要点 2
```

#### ⚠️ 约定：frontmatter 要列出全部 17 个 linked 包

即使本次实际只改了一个包（如 `plugin-tiny-ui`），也要把**所有 linked 包**都列上，
这样 `changeset version` 会给每个包的 `CHANGELOG.md` 都写一条记录（项目历史一直如此，
参考 `.changeset/remove-default-provider-id.md`）。版本同步由 linked 组保证，
但 changelog 记录范围由 frontmatter 决定。

#### Bump 类型选择

| 类型 | 何时用 |
|---|---|
| `patch` | bug 修复、小改动、内部重构（本项目绝大多数发版都是 patch） |
| `minor` | 新增向后兼容的功能 |
| `major` | 破坏性变更（linked 组会全部跳大版本，谨慎） |

> 因为是 linked 组，**任何一个包写什么级别，全体就跳什么级别**。默认用 `patch`。

#### `<type>(<scope>)` 前缀（body 第一行）

遵循仓库的 conventional commit 风格：`feat` / `fix` / `chore` / `docs` / `refactor` / `perf`，
scope 用包名去掉 `@boe/`（如 `plugin-tiny-ui`、`compiler`）。

### Step 3 — 消费 changeset，bump 版本

```bash
pnpm version-packages
```

这会：
1. 读取 `.changeset/*.md`（除 README/config）；
2. 按 bump 类型更新各包 `package.json` 的 `version`；
3. 顶部追加各包 `CHANGELOG.md`；
4. **删除已消费的 changeset 文件**（所以 Step 1 的文件会消失，正常）；
5. 顺带 bump `apps/playground`（它会随依赖更新，但 `private: true` 不会被发布，历史上一并提交）。

验证：

```bash
git status --short          # 应看到各 packages/*/package.json + CHANGELOG.md 改动
git diff packages/<改了的包>/CHANGELOG.md
```

### Step 4 — 构建 + 发布（不可逆！）

```bash
pnpm release
```

等价于 `turbo run build && pnpm -r --filter=!./apps/** publish --no-git-checks --access public`。

- **build 失败会自动中断**（`&&` 链），不会发布半成品。
- 成功后每个包会打印 `+ <name>@<version>`，目标 registry 为 `npmcto.boe.com.cn:4873`。
- 超时建议设长一点（build + 17 个包 publish，实测 ~2 分钟，建议 timeout 600000ms）。

#### 常见失败

| 症状 | 原因 / 处理 |
|---|---|
| `npm ERR! need auth` / 401 | 未登录 verdaccio。`npm adduser --registry http://npmcto.boe.com.cn:4873` |
| `You cannot publish over the previously published version` | 该版本号已发过。检查 Step 3 是否真的 bump 了（可能没 pending changeset） |
| build OOM / 卡死 | turbo 并行度过高。可先单独 `pnpm build` 验证，再 `pnpm release` |
| `plugin-tiny-ui` 体积巨大（~15MB） | 正常，含多张背景 PNG，不用处理 |

### Step 5 — 提交 version commit

发布后工作树仍有 version bump + CHANGELOG 的未提交改动，按仓库惯例提交：

```bash
git add -A
git commit -m "chore: version packages <X.Y.Z>

- <本次 changeset body 第一行摘要>
- <要点>
- 所有 linked 包同步至 <X.Y.Z> 并发布至 npmcto"
```

参考历史 commit：`e0c7f85e chore: version packages 0.3.1`、`48bdc0d9 chore: version packages 0.3.2`。

> **不要** push，除非用户明确要求。不要打 tag（项目当前没用 changeset tag 流程）。

---

## 3. 完整示例（本次 0.3.2 发版的真实轨迹）

```bash
# 1) 无 pending changeset，为 ef144422（菜单重构）补一个
#    写入 .changeset/menu-custom-and-fixes.md（17 包 patch）

# 2) 消费
pnpm version-packages
#    → 所有包 0.3.1 → 0.3.2，CHANGELOG 生成

# 3) 发布
pnpm release
#    → Tasks: 18 successful, 18 total / Time: 1m45s
#    → + @boe/build-utils@0.3.2 ... + boe@0.3.2（共 17 个包）

# 4) 提交
git add -A && git commit -m "chore: version packages 0.3.2 ..."
```

---

## 4. 陷阱速查

- **`@boe/tsconfig` 版本独立**，不在 linked 组，不会被普通 changeset 带动；如需发它的
  新版本，要在 changeset frontmatter 单独加它。
- **`apps/playground`** 会被 `changeset version` 顺带 bump，但 `private: true` + release
  的 `--filter=!./apps/**` 双重保险，绝不会误发布；其变更随 version commit 一并提交即可。
- **只改一个包 ≠ 只列一个包**：frontmatter 要列全部 linked 包（见 Step 2 约定）。
- **`pnpm release` 是真实发布，不可撤回**（verdaccio 一般不允许 unpublish）。执行前确认
  Step 3 的 `git diff` 符合预期。
- **必须用 pnpm**，不要用 npm/yarn 跑这几个脚本（workspace 协议 `workspace:*` 依赖 pnpm）。

---

## 5. 快速诊断

```bash
# 当前各包版本
Get-ChildItem packages -Directory | ForEach-Object {
  $j = Get-Content "$($_.FullName)/package.json" -Raw | ConvertFrom-Json
  "$($j.name)@$($j.version)"
}

# pending changesets
ls .changeset/*.md

# 最近发版历史
git log --oneline -20 | Select-String "version packages"
```
