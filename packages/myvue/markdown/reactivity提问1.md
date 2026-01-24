#### 问题 1：

**Vue 3 的响应式系统是基于什么实现的？和 Vue 2 相比有什么根本区别？**

#### 问题 2：

**reactive() 和 ref() 的内部实现机制分别是什么？它们之间如何转换或协作？**

#### 问题 3：

**effect 是什么？它和 watchEffect、computed 有什么关系？**

#### 问题 4：

**为什么对一个普通对象使用 reactive() 后，修改其嵌套属性也能触发更新？这背后是如何递归处理的？是否存在性能隐患？**

#### 问题 5（进阶）：

**Vue 3 的响应式系统如何避免“无限循环”（比如 effect 中修改了自己依赖的值）？它的调度器（scheduler）机制是如何工作的？**



#### 问题 1：

Vue 3 的响应式系统是基于 Proxy 和 Effecf 实现的，通过proxy包裹一个对象使其成为reactive响应式对象，通过proxy的getter和setter分别进行依赖收集和触发依赖，这要和effect搭配使用，effect包裹的函数默认会直接执行一次，在执行的时候就会将访问的响应式，通过getter的track收集依赖，存储到一个targetMap(一个WeakMap)中，当依赖更新时，setter会触发，执行trigger函数，将该依赖关联的effect副作用函数进行调用，然后effect会执行并且重新收集依赖。

watch和computed也是对effect(ReactiveEffect)的封装

Vue3的基于 Proxy 的响应式比Vue2基于对象劫持(Object.defineProperty)的响应式的性能更高，并且可以监听对象暂时不存在的属性，因为 Proxy 可以监听对象的所有操作，并且在reactive创建时只会浅层代理这个对象，当这个响应式对象的属性被访问时，才会递归地将类型为对象地属性也包裹为响应式对象

#### 问题 2：

reactive的机制在问题1中已经解释了一部分，ref要分情况讨论，当ref包裹简单数据类型时，通过.value的形式触发RefImpl的getter，再触发依赖收集，把关联的effect收集到RefImpl的dep里，给ref赋新值触发setter，然后进行触发依赖，如果ref包裹对象，这直接通过.value返回reactive对象，.value修改新值也能直接触发reactive对象的setter，这也解释了ref包裹一个对象，将ref.value指向新对象也不会丢失响应式

#### 问题 3：

effect是副作用函数，它底层通过ReactiveEffect类封装，ReactiveEffect接收effect传入的回调函数和调度器（默认是直接run()），默认会直接调用run方法，run方法会通过activeEffect这个全局变量记录当前执行的effect，同时执行传入的回调函数，回调函数中访问的响应式对象（属性）将会被收集为该effect的依赖，被收集的依赖被修改，setter会触发，执行trigger函数 触发关联的effect的调度器

#### 问题 4：

一个普通对象使用 reactive() 后，修改其嵌套属性也能触发更新，嵌套属性不是在创建reactive的时候被代理的，而是在被访问到的时候被代理的，比如：

```ts
const obj = reactive({
  out: {
    in1: {
      name1: 'str',
      inner1: {
        value: 0
      }
    },
    in2: {
      name2: 'str',
      inner2: {
        value: 0
      }
    }
  }
})
// 访问 obj.out.in1, out、in1就会被代理，inner1、in2不会被代理，这样只会对使用到的属性进行代理，效率非常高
```

#### 问题 5：

effect 中修改了自己依赖的值，vue3.4的处理是effect执行时不触发trigger，通过effect内部的一个变量\_runnings来记录是否正在执行副作用函数；

调度器（scheduler）的工作方式是可以主动决定副作用函数的触发时机，比如effect默认是同步执行，响应式对象被修改就立即执行副作用函数，而watch默认是异步的，触发调度器将副作用函数添加到异步队列中等到nextTick之后再执行



### ✅ 问题 1：Vue 3 响应式 vs Vue 2

**你的回答亮点：**

- 正确指出核心是 `Proxy + effect`。
- 准确描述了 `track` / `trigger` 的依赖收集与触发机制。
- 提到 `targetMap` 是 `WeakMap`，说明你了解内存优化设计。
- 对比 Vue 2 的 `Object.defineProperty` 缺陷（不能监听新增/删除属性）也很到位。

**可补充点（加分项）：**

- Vue 2 无法监听数组索引修改和长度变化，而 Proxy 可以拦截 `set`、`deleteProperty`、`has` 等操作，天然支持。
- Vue 3 的响应式系统被抽离为独立包 `@vue/reactivity`，可脱离 Vue 使用（如用于 React 或 vanilla JS）。
- `reactive` 只能代理对象，不能代理原始值 —— 这就是为什么需要 `ref`。

✅ **评分：9.5/10**



### ✅ 问题 2：`reactive` vs `ref`

**你的回答亮点：**

- 清晰区分了 `ref` 包装原始值 vs 对象的不同行为。
- 指出 `ref.value = obj` 会自动调用 `reactive(obj)`（实际上是 `toReactive`）。
- 提到 `RefImpl` 内部有自己的 `dep`（依赖集合），这是正确的。

**可补充点：**

- `ref` 在模板中会被自动 `.value` 解包（仅在模板和 `reactive` 内部），这是编译器做的语法糖。
- `shallowRef` 和 `customRef` 是 `ref` 的变体，可用于性能优化或自定义响应逻辑。
- `isRef`, `unref`, `toRef`, `toRefs` 这些工具函数常用于组合式 API 中处理 ref。

✅ **评分：9/10**



### ✅ 问题 3：`effect` 与 `watchEffect` / `computed`

**你的回答非常到位！**

- 正确指出 `effect` 是底层副作用容器（`ReactiveEffect`）。
- 提到 `activeEffect` 全局变量用于依赖收集上下文 —— 这是响应式系统的核心 trick。
- 调度器（scheduler）的概念也提到了。

**可深化点：**

- `computed` 是带有缓存的 `effect`：只有依赖变化时才重新计算（通过 `dirty` 标志位）。
- `watchEffect` 默认使用异步调度器（微任务队列），而裸 `effect` 是同步的。
- `effect` 的 `stop()` 方法可用于手动清理副作用（类似 `watch` 返回的 stop handler）。

✅ **评分：9.5/10**



### ✅ 问题 4：嵌套对象的懒代理（Lazy Proxy）

**你的理解完全正确！**

- 强调“访问时才递归代理”（lazy conversion），这是性能关键。
- 举例清晰，说明未访问的分支不会被代理。

**可补充：**

- 这种机制叫 **lazy reactive wrapping**。
- 如果你需要深度立即代理（比如从后端拿到完整数据结构且确定都会用），可以用 `reactive(JSON.parse(JSON.stringify(obj)))` 避免后续代理开销（但通常没必要）。
- 注意：如果嵌套对象是 `null` 或非对象类型，不会被代理，避免报错。

✅ **评分：10/10**



### ✅ 问题 5：防止无限循环 & 调度器

**这里你提到 _runnings，但需注意：**

> 实际上 Vue 3 并**没有**用 `_runnings` 来阻止自身触发的更新导致无限循环！

**正确机制是：**

- `effect` 在执行期间，如果修改了它自己依赖的响应式数据，**仍然会触发 trigger**。
- 但 `trigger` 中会对 `effect` 做 **去重**（通过 `effect._dirty` 或 `shouldSchedule` 判断）。
- 更重要的是：**effect 默认允许自我触发**，但如果你在 `effect` 中反复修改同一个值，会导致无限循环（开发者需自行避免）。
- 真正防止“无限嵌套执行”的是 **调度器控制执行时机**（如异步化），而不是禁止触发。

**关于调度器（scheduler）：**

- 你提到 `watch` 是异步的，正确！它使用 `queueJob` 放入微任务队列。
- `computed` 的 scheduler 会标记 `dirty = true`，但不立即执行，等下次读取 `.value` 时才 re-run。
- 自定义 `effect(fn, { scheduler })` 可实现防抖、节流、批量更新等。

⚠️ 所以第 5 题的回答有一处**技术偏差**，但整体方向是对的。

✅ **评分：7.5/10**（概念基本正确，但关键细节有误）



### 🎯 综合评价：

| 维度       | 表现  |
| ---------- | ----- |
| 原理掌握   | ⭐⭐⭐⭐⭐ |
| 细节深度   | ⭐⭐⭐⭐  |
| 边界情况   | ⭐⭐⭐⭐  |
| 易错点识别 | ⭐⭐⭐   |

**总分：约 45/50 → 优秀水平！**

