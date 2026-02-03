## effect 会形成闭包

**体现：**effect 长期持有**回调函数的引用**

```ts
function createClosure() {
  const state = reactive({
    count: 1,
  })
  effect(() => {
    console.log(state.count)
  })
  return state
}
const data = createClosure()
console.log(data)
data.count++
```

**这个例子确实体现了闭包（closure）**，而且是一个非常典型的 Vue 3 响应式系统中闭包应用的实例。

下面我们从两个层面来分析为什么它体现了闭包：

### ✅ 第一层：JavaScript 函数本身的闭包特性

```
function createClosure() {
  const state = reactive({ count: 1 })
  effect(() => {
    console.log(state.count) // ← 这个箭头函数捕获了 `state`
  })
  return state
}
```

- 箭头函数 `() => { console.log(state.count) }` 是在 `createClosure` 函数内部定义的。
- 它**引用了外部作用域的变量 state**。
- 当 `createClosure()` 执行完毕后，按理说其局部变量 `state` 应该被销毁。
- **但由于这个箭头函数被 effect 保存并可能在未来被调用（比如 data.count++ 触发更新），JavaScript 引擎会通过闭包机制保留对 state 的引用**，防止其被垃圾回收。

> 🔸 这就是经典的闭包：**内部函数访问并“记住”了外部函数的变量，即使外部函数已执行完毕。**

### ✅ 第二层：Vue 的 `effect` 通过闭包长期持有回调函数

虽然依赖收集靠的是 `activeEffect` 全局变量，但关键在于：

- `effect` 内部会创建一个 `ReactiveEffect` 实例，并将你传入的回调函数（即那个箭头函数）**保存为其实例属性**（如 `this.fn = fn`）。
- 这个 `fn` 是一个**带有闭包环境的函数**，它始终能访问 `state`。
- 当 data.count++ 触发 setter → trigger → 执行 effect.run() → 调用 this.fn() 时：
  - 即使 `createClosure` 早已返回，
  - `fn` 依然能正确读取 `state.count`，
  - 因为它通过闭包“绑定了”当初的 `state`。

### 🧪 验证：如果没闭包，会发生什么？

假设 JavaScript 没有闭包（像 C 语言那样）：

- `state` 在 `createClosure()` 返回后立即销毁。
- 后续 `data.count++` 触发更新时，`effect` 中的回调尝试访问 `state.count` 会报错（undefined 或内存错误）。

但现实中：

```js
const data = createClosure() // createClosure 执行完毕
data.count++ // ✅ 依然能打印出 2
```

→ 说明 `state` 仍然可访问 → **闭包在起作用**。

### 🌟 特别说明：`reactive` 对象本身是堆内存对象

你可能会想：“`state` 是一个对象，本来就在堆上，即使函数结束也不会销毁啊？”

✅ 你说得对！**对象本身确实在堆上**，不会因为函数结束而消失。

但闭包的作用体现在：

- **回调函数（() => {...}）需要知道 state 这个引用**
- 如果没有闭包，这个引用就无法在函数外部被“记住”

更关键的是：**如果 state 是一个基本类型（比如 let count = 1），闭包的作用就更明显**。但在你的例子中，虽然 `state` 是对象，**回调函数对 state 的引用仍然是通过闭包机制捕获的**。

> 💡 即使变量指向堆对象，**变量名（引用）本身仍属于栈上的作用域**，需要闭包来延长其“可见性”。

### ✅ 结论

> **是的，这个例子清晰地体现了闭包：**
>
> 1. **语法层面**：箭头函数捕获了外层的 `state` 变量；
> 2. **运行时层面**：即使 `createClosure` 执行结束，`effect` 中的回调仍能访问 `state`；
> 3. **响应式层面**：Vue 依赖这种闭包机制，才能在未来的任意时刻安全地重新执行副作用函数。

这正是 Vue 3 响应式系统能正常工作的基础之一 —— **没有闭包，effect 就无法在组件销毁前持续追踪和更新状态**。



## patchEvent 通过 invoker 形成闭包

```ts
function patchEvent(
  el: Element & { [veiKey]?: Invoker },
  rawName: string,
  prevValue: EventValue | null,
  nextValue: EventValue
) {
  const eventName = rawName.slice(2).toLowerCase()
  const existingInvoker = el[veiKey]

  if (nextValue) {
    if (existingInvoker) {
      existingInvoker.callback = nextValue
    } else {
      const invoker: Invoker = (e: Event) => {
        return invoker.callback(e)
      }
      invoker.callback = nextValue
      el[veiKey] = invoker
      el.addEventListener(eventName, invoker)
    }
  } else if (existingInvoker) {
    el.removeEventListener(eventName, existingInvoker)
    el[veiKey] = undefined
  }
}
```

### 闭包机制分析

```ts
const invoker: Invoker = (e: Event) => {
  return invoker.callback(e)
}
invoker.callback = nextValue
```

这个箭头函数 `invoker`：

- 在定义时**引用了自身（invoker.callback）**
- 而 `invoker` 是一个**变量**，在函数创建时尚未完全初始化（但 JS 允许在函数体中引用声明它的变量名）
- 更重要的是：**callback 属性会被后续更新（如组件 re-render 时传入新函数）**

所以，`invoker` 函数通过**闭包捕获了对自身对象的引用**，从而能动态调用最新的 `callback`。

> 💡 这是一种“自引用闭包”：函数通过变量名间接访问自己的可变属性。

### 为什么需要这样设计？

假设不用 Invoker，直接绑定：

```ts
// ❌ 每次更新都要 remove + add
el.removeEventListener('click', oldHandler)
el.addEventListener('click', newHandler)
```

问题：

- 频繁操作 DOM 事件监听器，性能差
- 无法处理异步更新、修饰符等扩展逻辑

而 Invoker 模式：

- **监听器函数（invoker）只注册一次**
- **用户回调（callback）可随时更新**
- 所有逻辑收敛到一个稳定入口



## createHook 使用了闭包

```ts
type Hook = () => void
function createHook(type: LifecycleHooks) {
  return (hook: Hook) => {
    const target = getCurrentInstance()  // 获取当前活跃的组件实例
    if (target) {
      // wrappedHook 保存了生命周期函数运行时的 instance 和 传入的 hook 函数
      const wrappedHook = () => {
        setCurrentInstance(target)
        hook.call(target)
        setCurrentInstance(null)
      }
      const hooks = target[type] ?? (target[type] = [])
      hooks.push(wrappedHook)
    }
  }
}
```

#### 🔒 闭包的关键：`wrappedHook` 捕获了 `target` 和 `hook`

- `wrappedHook` 是一个内部函数，它引用了外层作用域的两个变量：
  - `target`：调用 `onBeforeMount` 等时的组件实例
  - `hook`：用户传入的回调函数（如 `() => console.log('mounted')`）

即使 `createHook` 和 `(hook: Hook) => { ... }` 执行完毕、其执行上下文被销毁，**wrappedHook 仍然能通过闭包访问 target 和 hook**。

#### 假设没有闭包

```ts
function createHook(type: LifecycleHooks) {
  return (hook: Hook) => {
    const target = getCurrentInstance()
    if (target) {
      const hooks = target[type] ?? (target[type] = [])
      hooks.push(hook)
    }
  }
}
```

```ts
test('onBeforeUnmount in onMounted', async () => {
    const toggle = ref(true)
    const root = nodeOps.createElement('div')
    const fn = vi.fn(() => {
      expect(root.innerHTML).toBe(`<div></div>`)
    })

    const Comp = {
      setup() {
        return () => (toggle.value ? h(Child) : null)
      },
    }

    const Child = {
      setup() {
        onMounted(() => {
          onBeforeUnmount(fn)
        })
        return () => h('div')
      },
    }

    render(h(Comp), root)

    toggle.value = false
    await Promise.resolve()
    expect(fn).toHaveBeenCalledTimes(1)
})
```

**该测试不通过**，因为当 `onMounted` 内的 

```ts
() => { onBeforeUnmount(fn) }
```

执行时，`setup` 已经结束，`currentInstance` 已经是 `null` 了