## 🧠 一、什么是调度器（Scheduler）？

在 Vue 3 的响应式系统中，**调度器是一个可选的函数**，用于**控制副作用函数（effect）何时、如何被重新执行**。

- 默认情况下，当响应式数据变化时，关联的 `effect` 会**立即同步执行**。
- 但通过传入 `scheduler`，你可以拦截这个默认行为，改为：
  - 异步执行（如放入微任务队列）
  - 延迟执行（如 debounce）
  - 批量执行
  - 仅标记“脏”状态而不立即运行（如 `computed`）

> 💡 调度器的本质：**解耦“依赖变更”和“副作用执行”**。



## 🔧 二、底层实现：`ReactiveEffect` 与 scheduler

当你调用：

```ts
const runner = effect(fn, { scheduler })
```

Vue 内部会创建一个 `ReactiveEffect` 实例：

```ts
class ReactiveEffect {
  fn: () => any
  scheduler: ((...args: any[]) => any) | null = null

  run() {
    // 执行 fn，并收集依赖
  }

  trigger() {
    if (this.scheduler) {
      this.scheduler()  // ← 关键：不直接 run，而是走 scheduler
    } else {
      this.run()
    }
  }
}
```

所以，**trigger 触发时，优先调用 scheduler，而不是直接 run()**。



## 🌰 三、不同场景下的调度器行为

### 1. **裸 effect（无 scheduler）→ 同步执行**

```js
const state = reactive({ count: 0 })
effect(() => {
  console.log('count:', state.count)
})
state.count++ // 立即输出 'count: 1'
```

✅ 每次修改都**同步触发副作用**。



### 2. **watchEffect → 异步调度（微任务）**

`watchEffect` 内部使用了 scheduler，将副作用推入 Vue 的**更新队列**：

```js
// 简化版 watchEffect 实现
function watchEffect(fn) {
  effect(fn, {
    scheduler: () => {
      queueJob(instance.update) // 或直接 queuePostFlushCb(runner)
    }
  })
}
```

`queueJob` 会把任务放入微任务队列（Promise.then），确保：

- 多次修改只触发一次副作用（自动去重）
- DOM 更新前执行（与组件渲染协调）

```js
const state = reactive({ a: 0 })
watchEffect(() => {
  console.log('watch:', state.a)
})
state.a = 1
state.a = 2
// 只输出一次：'watch: 2'
```

✅ **批量 + 异步 + 去重**



### 3. **computed → “懒计算 + 脏检查” 调度器**

`computed` 的 scheduler **不会立即执行副作用**，而是：

```js
let dirty = true
const runner = effect(computeFn, {
  scheduler: () => {
    if (!dirty) {
      dirty = true
      triggerRefValue(computedRef) // 通知依赖 computed 的 effect
    }
  }
})

return {
  get value() {
    if (dirty) {
      value = runner() // 重新计算
      dirty = false
    }
    return value
  }
}
```

- 修改依赖 → `scheduler` 标记 `dirty = true`
- **只有当下次读取 .value 时才重新计算**
- 如果没人读 `.value`，根本不会执行计算函数！

✅ **惰性求值 + 缓存**



### 4. **自定义 scheduler：实现防抖**

```js
let timeoutId
const stop = effect(() => {
  console.log(state.text)
}, {
  scheduler: () => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => {
      stop() // 重新 run
    }, 300)
  }
})
```

> 注意：这里需要手动调用 `runner()`（即 `stop` 返回的是 runner）。



## 🔄 四、调度器如何与 Vue 渲染系统协同？

Vue 组件的 `render` 函数本质上也是一个 `effect`，它的 scheduler 是：

```js
scheduler: () => {
  if (instance.isMounted) {
    queueJob(instance.update) // 推入更新队列
  } else {
    instance.update() // 首次挂载同步执行
  }
}
```

- `queueJob` 使用 `Promise.resolve().then()` 实现微任务队列
- 多个组件更新会被**合并到同一 tick 中**
- 最终在 `nextTick` 时批量更新 DOM

这就是为什么：

```js
state.a = 1
state.b = 2
// DOM 只 re-render 一次
```



## ⚠️ 五、常见误区澄清

| 误区                            | 正确理解                                                     |
| ------------------------------- | ------------------------------------------------------------ |
| “scheduler 阻止 effect 执行”    | ❌ 它只是**改变执行时机**，不阻止                             |
| “effect 自身修改依赖会无限循环” | ⚠️ 会触发，但可通过异步调度避免栈溢出；开发者仍需避免逻辑死循环 |
| “所有 effect 都是异步的”        | ❌ 只有带 scheduler（如 watch/computed）才是异步或惰性的      |



## ✅ 总结：调度器的核心作用

| 调度器类型           | 行为                 | 应用场景                |
| -------------------- | -------------------- | ----------------------- |
| **无 scheduler**     | 同步立即执行         | 基础响应式逻辑          |
| **异步 scheduler**   | 推入微任务队列，去重 | `watchEffect`, 组件更新 |
| **脏检查 scheduler** | 标记 dirty，延迟计算 | `computed`              |
| **自定义 scheduler** | 控制执行策略         | 防抖、节流、动画帧等    |