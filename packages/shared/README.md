# @boe/shared

公共工具函数库，提供跨包共享的工具函数、类型定义和常量。

## 功能

- **类型定义**: 通用类型定义，如 `Nullable`, `Recordable`, `DeepPartial` 等
- **工具函数**: 常用工具函数，如防抖、节流、深度合并等
- **常量定义**: 项目级别的常量定义

## 使用

```typescript
import { debounce, throttle, generateId } from '@boe/shared'
import type { Nullable, Recordable } from '@boe/shared'
```
