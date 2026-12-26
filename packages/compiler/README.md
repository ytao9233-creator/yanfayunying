# @boe/compiler

BOE 框架的编译器核心，负责插件生命周期管理、配置加载和代码生成。

## 特性

- 🔄 8 阶段生命周期管理
- 🔌 Preset 和 Plugin 系统
- 🪝 灵活的 Hook 机制
- ⚙️ 分层配置管理
- 📦 TypeScript 原生支持

## 安装

```bash
pnpm add @boe/compiler
```

## 使用

```typescript
import { Service } from '@boe/compiler'

const service = new Service({
  cwd: process.cwd(),
  presets: [require.resolve('@boe/preset-buildin')],
})

await service.init()
```

## 开发状态

当前处于 Phase 0 阶段，基础结构已建立，核心功能将在后续 Phase 中实现。

## License

MIT
