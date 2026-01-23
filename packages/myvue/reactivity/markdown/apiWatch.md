## watch 的使用

`watch` 是 Vue 3 响应式系统中的核心 API，用于**侦听响应式数据的变化并执行副作用**。它的第一个参数（`source`）支持多种形式，每种形式对应不同的监听行为。

### ✅ `watch` 第一个参数（`source`）的完整形式及作用

#### 1. **响应式对象（Reactive Object）** → 深度监听整个对象

```ts
const state = reactive({ count: 0, user: { name: 'Alice' } })

watch(state, (newVal, oldVal) => {
  // 监听 state 的任何深层变化
  // newVal 和 oldVal 是整个 state 对象的只读代理快照
})
```

- **作用**：深度监听对象所有属性（包括嵌套对象）
- **触发时机**：任意属性（直接或嵌套）变更
- **注意**：`newVal` 和 `oldVal` 是**同一个响应式对象的不同快照**，不能用 `===` 比较

#### 2. **Ref（单个响应式引用）** → 监听 `.value` 变化

```ts
const count = ref(0)

watch(count, (newVal, oldVal) => {
  // newVal === count.value
  // oldVal 是之前的值
})
```

- **作用**：监听 `ref` 的 `.value` 变化
- **等价于**：`watch(() => count.value, ...)`

#### 3. **Getter 函数（Computed-style）** → 自定义监听逻辑

```ts
const state = reactive({ count: 0 })

// 监听特定属性
watch(() => state.count, (newVal, oldVal) => { ... })

// 监听计算结果
watch(() => state.count > 10, (isBig) => { ... })
```

- 作用：
  - 精确控制监听哪些响应式数据
  - 支持组合、计算、条件监听
- **优势**：性能更好（只追踪函数内访问的响应式属性）

#### 4. **数组（Array of sources）** → 同时监听多个源

```ts
const count = ref(0)
const name = ref('')

watch([count, name], ([newCount, newName], [oldCount, oldName]) => {
  // newCount = count.value
  // newName = name.value
})
```

- **作用**：批量监听多个独立的响应式源
- **回调参数**：`newValues` 和 `oldValues` 都是数组，顺序与 `source` 一致
- **任一源变化都会触发回调**

#### 5. **嵌套数组 + Getter** → 混合监听

```ts
watch(
  [
    () => state.count,
    someRef,
    () => anotherState.items.length
  ],
  ([newCount, newRefVal, newLen], [oldCount, oldRefVal, oldLen]) => {
    // ...
  }
)
```

### 📌 特殊行为说明

| 形式              | 是否深度监听 | 回调参数类型           | 触发条件                                |
| ----------------- | ------------ | ---------------------- | --------------------------------------- |
| `reactive(obj)`   | ✅ 深度       | `(newObj, oldObj)`     | 任意嵌套属性变更                        |
| `ref`             | ❌ 浅层       | `(newValue, oldValue)` | `.value` 变更                           |
| `() => obj.prop`  | ❌ 浅层       | `(newValue, oldValue)` | 返回值变更（按引用比较）                |
| `() => ({ ... })` | ❌ 浅层       | `(newObj, oldObj)`     | 每次返回新对象 → **总是触发**（避免！） |

> ⚠️ 警告：不要在 getter 中返回新对象/数组，否则会无限触发：
>
> ```ts
> watch(() => ({ a: 1 }), ...) // 每次都是新对象 → 总是触发！
> ```

### 🔧 深度监听（deep）的补充说明

- **reactive 对象默认深度监听**，无需 `deep: true`

- `ref` 或 getter 默认浅层监听，如需深度需显式开启：

  ```ts
  watch(someRef, callback, { deep: true })
  watch(() => state, callback, { deep: true }) // 手动开启深度
  ```

### ✅ 最佳实践建议

| 场景               | 推荐写法                                        |
| ------------------ | ----------------------------------------------- |
| 监听整个响应式对象 | `watch(state, ...)`                             |
| 监听单个属性       | `watch(() => state.count, ...)`                 |
| 监听多个独立变量   | `watch([ref1, ref2], ...)`                      |
| 监听计算条件       | `watch(() => isValid && count > 0, ...)`        |
| 避免性能问题       | 不要返回新对象/数组；优先用 getter 而非整个对象 |

### 🧪 示例对比

```ts
const state = reactive({
  user: { name: 'Alice', age: 20 },
  list: [1, 2, 3]
})

// 1. 监听整个 state（深度）
watch(state, () => { /* user 或 list 变更都触发 */ })

// 2. 只监听 user.name
watch(() => state.user.name, () => { /* 仅 name 变更触发 */ })

// 3. 监听 list 长度
watch(() => state.list.length, () => { /* push/pop 触发 */ })

// 4. 监听多个
watch([() => state.user.name, () => state.list.length], () => { ... })
```