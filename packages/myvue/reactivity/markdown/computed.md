### `computed` 相比 `effect` 增加/改变的关键功能

| 功能                                   | 普通`effect`        | `computed`                                   | 说明                                      |
| -------------------------------------- | ------------------- | -------------------------------------------- | ----------------------------------------- |
| **1. 懒执行（Lazy Evaluation）**       | ❌ 默认立即执行      | ✅ 首次 `.value` 访问才计算                   | 避免无用计算                              |
| **2. 结果缓存（Caching）**             | ❌ 依赖变就重跑      | ✅ 依赖未变时返回缓存值                       | 提升性能                                  |
| **3. 脏检查（Dirty Tracking）**        | ❌ 无                | ✅ 通过 `_dirty` 标志控制是否重算             | 实现缓存的核心机制                        |
| **4. 可被其他 effect 追踪**            | ❌ 一般不会          | ✅ 是一个 `Ref`，访问 `.value` 会触发 `track` | 支持嵌套响应式（如模板读取 computed）     |
| **5. 延迟重算（Defer Recomputation）** | ❌ 依赖变 → 立即重跑 | ✅ 依赖变 → 标记 dirty，下次读取时再算        | 避免不必要的中间计算                      |
| **6. 符合“值”的语义**                  | ❌ 是副作用函数      | ✅ 是一个响应式引用（`ComputedRef<T>`）       | 可在模板、其他 computed、watch 中直接使用 |



#### 1. **懒执行（Lazy）**

- `effect(() => {...})` 创建后**立即执行一次**
- `computed(() => {...})` 创建后**不执行**，直到你读取 `.value`

```ts
const count = ref(0)

// effect：立即打印 0
effect(() => console.log('effect:', count.value))

// computed：不打印
const double = computed(() => count.value * 2)
console.log(double.value) // 此时才计算并打印 0
```

> ✅ 优势：避免初始化时无意义的计算



#### 2. **结果缓存（Caching）**

- `effect` 每次依赖变化都会重新运行（即使没人关心结果）
- `computed` 只有在**被访问且依赖已变**时才重新计算

```ts
const expensiveValue = computed(() => {
  console.log('running expensive calc')
  return heavyCalc()
})

expensiveValue.value // 打印 "running..."
expensiveValue.value // 不打印！直接返回缓存
```

> ✅ 优势：避免重复昂贵计算



#### 3. **脏检查（_dirty 标志）**

这是缓存的实现机制：

- 初始 `_dirty = true`
- 读取 `.value` 时：若 `_dirty` 为 true → 重新计算 → `_dirty = false`
- 依赖变化时：scheduler 设置 `_dirty = true`（但**不立即重算**）

> ✅ 优势：精准控制计算时机



#### 4. **可被其他 effect 追踪（作为依赖）**

- `computed` 是一个 `Ref`，访问 `.value` 会触发 `trackRefValue(this)`
- 因此它可以被组件渲染、`watch`、其他 `computed` 当作依赖

```vue
<template>
  <!-- 模板读取 fullName，会追踪它 -->
  <div>{{ fullName }}</div>
</template>

<script setup>
const firstName = ref('John')
const lastName = ref('Doe')
const fullName = computed(() => firstName.value + ' ' + lastName.value)
// ↑ fullName 被模板 effect 追踪，当 firstName/lastName 变，模板更新
</script>
```

而普通 `effect` 本身**不会被自动追踪**（除非你手动设计）

> ✅ 优势：无缝集成到响应式图中







