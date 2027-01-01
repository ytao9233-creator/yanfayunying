# 📦 发布流程指南

## 步骤一：登录 npm 仓库

```bash
npm adduser --registry http://npmcto.boe.com.cn:4873
```

- **用户名**：输入工号
- **密码**：`Boe888888`

---

## 步骤二：变更集管理

```bash
npm run changeset
```

运行后按照提示选择需要发布的包及变更类型（patch / minor / major）。

---

## 步骤三：更新版本号

```bash
npm run version-packages
```

该命令执行 `changeset version`，会根据步骤二中声明的变更类型（patch / minor / major），自动更新对应包的 `package.json` 版本号并生成 `CHANGELOG.md`。

---

## 步骤四：执行发布

```bash
npm run release
```

---

## 步骤五：更新引用项目

在引用该包的项目中重新安装依赖：

```bash
pnpm install
```
