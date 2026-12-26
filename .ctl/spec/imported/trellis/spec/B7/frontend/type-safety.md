# B7 Type Safety

> B7 类型安全规则与模式

---

## Overview

B7 使用 TypeScript strict 模式（`tsconfig.json` 中 `"strict": true`）。所有新代码必须遵守类型安全规则。

---

## Forbidden Patterns

### `: any` 和 `as any`

```ts
// ❌ 禁止
const data: any = await fetchApi()
const result = someValue as any

// ✅ 替代方案
const data: unknown = await fetchApi()
const result = someValue as SpecificType  // 仅在类型收窄后使用
```

**例外**：`shims.d.ts` 中的虚拟模块声明和框架生成的 `.d.ts` 文件可以使用 `any` — 这些是外部边界声明，不在业务代码范畴。

---

## Patterns

### API Response 类型

为每个 API 响应定义接口，放在模块 `types/` 目录下：

```ts
// modules/system-manage/types/user-manage.ts
export interface UserListResponse {
  list: UserItem[]
  total: number
}

export interface UserItem {
  id: string
  name: string
  account: string
  roles: string[]
}
```

### Presenter 层类型

Presenter 函数（`useXxx`）通过参数和返回值类型提供推导：

```ts
// modules/production-data/presenters/useLineManage.ts
export function useLineManage() {
  const tableData = ref<LineItem[]>([])
  const loading = ref(false)

  const fetchData = async (params: LineQueryParams) => {
    loading.value = true
    try {
      const res = await lineApi.getList(params)
      tableData.value = res.list
    } finally {
      loading.value = false
    }
  }

  return { tableData, loading, fetchData }
}
```

### Vue 组件 Props

组件 props 必须使用类型声明：

```vue
<script setup lang="ts">
// ✅ 类型声明
interface Props {
  data: LineItem[]
  loading?: boolean
  onUpdate?: (item: LineItem) => void
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
})
</script>
```

### 未验证输入

处理外部输入（API 原始响应、URL 参数）时使用 `unknown` 后收窄：

```ts
const raw = await request.get('/api/some-endpoint')
// raw 类型为 unknown 或框架返回类型

// 通过接口断言收窄
const data = raw as UserListResponse
if (data.list) {
  // 安全使用
}
```

### 联合类型用于枚举场景

```ts
// ✅ 用联合类型
type PlanStatus = 'pending' | 'running' | 'completed' | 'failed'

// ✅ 用 const enum
const STATUS = {
  PENDING: 'pending',
  RUNNING: 'running',
} as const
```

---

## Module Types 目录约定

每个模块的 `types/` 目录结构：

```
modules/{name}/types/
├── index.ts              # 统一导出
├── {feature-a}.ts        # 按功能拆分的接口定义
└── {feature-b}.ts
```

```ts
// modules/{name}/types/index.ts
export type * from './feature-a'
export type * from './feature-b'
```

---

## Common Mistakes

1. **API 返回值直接赋值不声明类型** → 始终为响应定义接口
2. **组件 props 用 runtime props 数组声明** → 用 `defineProps<T>()` 泛型形式
3. **catch 块中 `e` 隐式 `any`** → 用 `(e: unknown)` 或检查 `e instanceof Error`
4. **`reactive({})` 无初始类型注解** → 用 `as Type` 或泛型 `reactive<Type>({})`
