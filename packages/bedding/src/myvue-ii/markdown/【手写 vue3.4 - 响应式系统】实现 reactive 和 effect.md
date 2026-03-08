这篇文章将根据 **vue3.4.23** 的源码实现**响应式系统**的 `reactive` 和 `effect`

## 引入

先看一个简单的 demo

```html
<div class="count"></div>
<button class="btn-add">count + 1</button>

<script>
  let count = 1

  const div = document.querySelector('.count')
  div.innerText = count

  document.querySelector('.btn-add').addEventListener('click', () => {
    count++
  })
</script>
```

点击 `button`, `count` 会不断自增, 但很显然 `div` 的内容不会自动更新

试想有一个函数可以捕获依赖的变量, 当变量被修改后, 自动执行回调函数

```ts
const count = reactive({
  value: 1,
})

effect(() => {
  div.innerText = count.value.toString()
}) // effect 的回调立即执行

count.value++
// div.innerText = count.value.toString() 执行第2次

count.value++
// div.innerText = count.value.toString() 执行第3次
```



## 目标

`reactive`：将普通对象包裹为 **Proxy 对象**，操作**代理对象**可触发 `proxy` 拦截器对应方法（`get`、`set` 等）

`effect`：执行一个函数，并在其中访问响应式数据时自动收集依赖；当数据变化时，重新执行该函数



## 执行流程

1. 调用 `effect` 立即执行**回调函数** `fn`，内部通过一个变量 `activeEffect` 保存正在执行的 `effect`
2. `fn` 执行时读取**代理对象**的属性会触发 `proxy` 拦截器的 `get` 方法，进行**依赖收集（track）**
3. `track` 通过 `activeEffect` 将 `effect` 和依赖的属性存储在一个 `WeakMap` 中
4. 更新**代理对象**的属性，触发 `proxy` 拦截器的 `set` 方法，**触发依赖（trigger）**
5. `trigger` 通过 `WeakMap` 触发依赖该属性的 `effect`




## 代码实现

```
reactivity/
    ├── reactive.ts
    └── effect.ts
```

### reactive.ts

```ts
import { isObject } from '@myvue/shared'
import { track, trigger } from './effect'

export type Target<T = any> = {
  ['__v_isReactive']?: true // 用于判断是否是 reactive 对象
  ['__v_raw']?: T // 用于获取原始值
}

// 代理对象的 handlers
export const baseHandlers: ProxyHandler<any> = {
  get(target: any, key: string | symbol, receiver: any) {
    if (key === '__v_isReactive') {
      // 判断是否为 reactive
      return true
    }
    if (key === '__v_raw') {
      // 返回原始值
      return target
    }
    const res = Reflect.get(target, key, receiver)

    // 收集依赖
    track(target, key)

    // 嵌套对象/数组自动递归 reactive
    if (isObject(res)) {
      return reactive(res)
    }
    return res
  },
  set(target: any, key: string | symbol, value: any, receiver: any) {
    const oldVal = (target as any)[key]
    const res = Reflect.set(target, key, toRaw(value), receiver)

    // 触发依赖
    if (value !== oldVal) {
      trigger(target, key)
    }
    return res
  },
}

export const proxyMap = new WeakMap<object, any>()

export function reactive<T>(target: T): T {
  if (!isObject(target)) {
    console.warn(`value cannot be made reactive: ${String(target)}`)
    return target
  }

  // 对已代理对象再次调用 reactive 返回原代理
  if (isReactive(target)) {
    return target
  }

  // 同一原始对象多次 reactive 返回同一代理
  const existingProxy = proxyMap.get(target)
  if (existingProxy) {
    return existingProxy
  }

  // 创建代理对象
  const proxy = new Proxy(target, baseHandlers)
  proxyMap.set(target, proxy)

  return proxy
}

// 判断是否是响应式对象
export function isReactive<T>(value: T): boolean {
  return !!(value && (value as Target<T>)['__v_isReactive'])
}

// 返回原始对象
export function toRaw<T>(observed: T): T {
  const raw = observed && (observed as Target<T>)['__v_raw']
  return raw ? toRaw(raw) : observed
}
```

### effect.ts

```ts
export type ReactiveEffectOptions = {
  scheduler?: () => void
}

export function effect<T>(fn: () => T, options?: ReactiveEffectOptions) {
  const _effect = new ReactiveEffect(fn, () => {
    _effect.run() // 默认 scheduler 为同步执行 run 方法
  })
  if (options) {
    Object.assign(_effect, options)
  }
  _effect.run()
  return _effect
}

// 记录正在执行的 effect
export let activeEffect: ReactiveEffect | undefined

export class ReactiveEffect<T = any> {
  deps: Dep[] = []
  depsLength: number = 0
  trackId: number = 0 // 记录该 effect 执行次数, 收集依赖时避免重复收集
  constructor(
    public fn: () => T,
    public scheduler?: () => void
  ) {}

  run() {
    let lastEffect = activeEffect
    try {
      activeEffect = this
      preCleanupEffect(this)
      return this.fn()
    } finally {
      postCleanupEffect(this)
      activeEffect = lastEffect
    }
  }
}

function preCleanupEffect(effect: ReactiveEffect) {
  effect.trackId++
  effect.depsLength = 0
}

function postCleanupEffect(effect: ReactiveEffect) {
  if (effect.deps.length > effect.depsLength) {
    for (let i = effect.depsLength; i < effect.deps.length; i++) {
      cleanupDepEffect(effect.deps[i], effect)
    }
    effect.deps.length = effect.depsLength
  }
}

export type Dep = Map<ReactiveEffect, number> & { cleanup(): void }
export type DepsMap = Map<string | symbol, Dep>
export const targetMap = new WeakMap<object, DepsMap>()

export function track(target: object, key: string | symbol) {
  if (activeEffect) {
    let depsMap = targetMap.get(target)
    if (depsMap === undefined) {
      targetMap.set(target, (depsMap = new Map()))
    }
    let dep = depsMap.get(key)
    if (dep === undefined) {
      depsMap.set(key, (dep = createDep(() => depsMap.delete(key))))
    }

    trackEffect(activeEffect, dep)
  }
}

// 收集依赖
export function trackEffect(effect: ReactiveEffect, dep: Dep) {
  if (dep.get(effect) !== effect.trackId) {
    dep.set(effect, effect.trackId)

    // 获取上一次 effect 执行后的依赖, 进行比较, 清理这次 effect 执行后不再依赖的 dep
    const oldDep = effect.deps[effect.depsLength]
    if (oldDep !== dep) {
      if (oldDep) {
        cleanupDepEffect(oldDep, effect)
      }
      effect.deps[effect.depsLength++] = dep
    } else {
      effect.depsLength++
    }
  }
}

export function trigger(target: object, key: string | symbol) {
  const depsMap = targetMap.get(target)
  if (depsMap) {
    const dep = depsMap.get(key)
    if (dep) {
      triggerEffects(dep)
    }
  }
}

// 触发依赖
export function triggerEffects(dep: Dep) {
  const effects = dep.keys()
  for (const effect of effects) {
    if (effect.scheduler) {
      effect.scheduler()
    }
  }
}

export function createDep(cleanup: () => void) {
  const dep = new Map() as Dep
  dep.cleanup = cleanup
  return dep
}

// 清理依赖
function cleanupDepEffect(dep: Dep, effect: ReactiveEffect) {
  const trackId = dep.get(effect)
  if (trackId !== undefined && effect.trackId !== trackId) {
    dep.delete(effect)
    if (dep.size === 0) {
      dep.cleanup()
    }
  }
}
```



## 分析关键步骤

```ts
const data = reactive({
  flag: true,
  a: 'A',
  b: 'B',
  c: 'C',
})

effect(() => {
  data.flag ? data.a + data.b + data.c : data.b + data.c
})

data.flag = false
```

`effect` 第一次执行之后：

```ts
targetMap: {
  data: {
    flag: { effect: 1 },
    a: { effect: 1 },
    b: { effect: 1 },
    c: { effect: 1 }
  }
}

effect.deps = [
  flag: { effect: 1 },
  a: { effect: 1 },
  b: { effect: 1 },
  c: { effect: 1 }
]
```

---
接着，`data.flag = false` **触发依赖**

`effect` 第二次执行，收集**第二轮依赖**

```ts
// 当 key 为 flag 时，注意当前 effect.trackId 已经设置为 2 了
export function trackEffect(effect: ReactiveEffect, dep: Dep) {
  // dep == { effect: 1 } 还是上一轮的 trackId
  if (dep.get(effect) !== effect.trackId) { // 1 !== 2
    dep.set(effect, effect.trackId) // dep = { effect: 2 }

    // 获取上一次 effect 执行后的依赖
    const oldDep = effect.deps[effect.depsLength]
    if (oldDep !== dep) { // 清理这次 effect 执行后不再依赖的 dep
      if (oldDep) {
        cleanupDepEffect(oldDep, effect)
      }
      effect.deps[effect.depsLength++] = dep // 更新 deps 数组
    } else {
      effect.depsLength++
    }
  }
}
```

结果：

```ts
targetMap: {
  data: {
    flag: { effect: 2 },
    b: { effect: 2 }, // a 被清理了
    c: { effect: 2 }
  }
}

effect.deps = [
  flag: { effect: 2 },
  b: { effect: 2 },
  c: { effect: 2 }
]
```



## 测试用例

### reactive.spec.ts

```ts
describe('reactivity/reactive', () => {
  test('基本对象代理', () => {
    const original = { foo: 1 }
    const observed = reactive(original)
    expect(observed).not.toBe(original)
    expect(isReactive(observed)).toBe(true)
    expect(isReactive(original)).toBe(false)
    // get
    expect(observed.foo).toBe(1)
    // has
    expect('foo' in observed).toBe(true)
    // ownKeys
    expect(Object.keys(observed)).toEqual(['foo'])
  })

  test('嵌套对象/数组自动递归 reactive', () => {
    const original = {
      nested: {
        foo: 1,
      },
      array: [{ bar: 2 }],
    }
    const observed = reactive(original)
    expect(isReactive(observed.nested)).toBe(true)
    expect(isReactive(observed.array)).toBe(true)
    expect(isReactive(observed.array[0])).toBe(true)
  })

  test('修改代理对象会同步到原始对象', () => {
    const original: any = { foo: 1 }
    const observed = reactive(original)
    // set
    observed.bar = 1
    expect(observed.bar).toBe(1)
    expect(original.bar).toBe(1)
    // delete
    delete observed.foo
    expect('foo' in observed).toBe(false)
    expect('foo' in original).toBe(false)
  })

  test('对已代理对象再次调用 reactive 返回原代理', () => {
    const original = { foo: 1 }
    const observed = reactive(original)
    const observed2 = reactive(observed)
    expect(observed2).toBe(observed)
  })

  test('同一原始对象多次 reactive 返回同一代理', () => {
    const original = { foo: 1 }
    const observed = reactive(original)
    const observed2 = reactive(original)
    expect(observed2).toBe(observed)
  })

  test('toRaw 返回原始对象', () => {
    const original = { foo: 1 }
    const observed = reactive(original)
    expect(toRaw(observed)).toBe(original)
    expect(toRaw(original)).toBe(original)
  })

  test('should not pollute original object with Proxies', () => {
    const original: any = { foo: 1 }
    const original2 = { bar: 2 }
    const observed = reactive(original)
    const observed2 = reactive(original2)
    observed.bar = observed2
    expect(observed.bar).toBe(observed2)
    expect(original.bar).toBe(original2)
  })
})
```

### effect.spec.ts

```ts
describe('reactivity/effect', () => {
  test('effect 创建时应该被调用一次', () => {
    const fnSpy = vi.fn(() => {})
    effect(fnSpy)
    expect(fnSpy).toHaveBeenCalledTimes(1)
  })

  test('effect 可以监视并响应多个基本属性', () => {
    let dummy
    const counter = reactive({ num1: 0, num2: 0 })
    effect(() => (dummy = counter.num1 + counter.num1 + counter.num2))

    expect(dummy).toBe(0)
    counter.num1 = 7
    expect(dummy).toBe(14)
    counter.num2 = 7
    expect(dummy).toBe(21)
  })

  test('多个 effect 可以同时监测同一个响应源', () => {
    let dummy1, dummy2
    const counter = reactive({ num: 0 })
    effect(() => (dummy1 = counter.num))
    effect(() => (dummy2 = counter.num))

    expect(dummy1).toBe(0)
    expect(dummy2).toBe(0)
    counter.num++
    expect(dummy1).toBe(1)
    expect(dummy2).toBe(1)
  })

  test('effect 可以监视嵌套的响应式对象', () => {
    let dummy
    const counter = reactive({ nested: { num: 0 } })
    effect(() => (dummy = counter.nested.num))

    expect(dummy).toBe(0)
    counter.nested.num = 8
    expect(dummy).toBe(8)
  })

  test('effect 不应该重复收集依赖', () => {
    const raw = { count: 10 }
    const obj = reactive(raw)
    const fnSpy = vi.fn(() => obj.count + obj.count + obj.count)

    effect(fnSpy)
    expect(fnSpy).toHaveBeenCalledTimes(1) // effect 触发第一次
    for (const effect of targetMap
      .get(raw as any)!
      .get('count')!
      .keys()) {
      expect(effect.deps.length).toBe(1)
    }

    obj.count = 20
    expect(fnSpy).toHaveBeenCalledTimes(2) // effect 触发第二次
    for (const effect of targetMap
      .get(raw as any)!
      .get('count')!
      .keys()) {
      expect(effect.deps.length).toBe(1)
    }
  })

  test('effect 可以处理分支依赖-1', () => {
    const raw = { flag: true, left: 'LEFT', right: 'RIGHT' }
    const obj = reactive(raw)
    const callback = () => (obj.flag ? obj.left : obj.right)

    effect(callback)
    check(['flag', 'left'], 2, callback)
    obj.flag = false
    check(['flag', 'right'], 2, callback)

    function check(keys: string[], keyCount: number, callback: () => any) {
      expect(targetMap !== undefined).toBe(true)

      let count = 0
      for (const [key, depsMap] of targetMap.get(raw as any)!.entries()) {
        expect(keys.includes(key.toString())).toBe(true)
        count++

        for (const effect of depsMap.keys()) {
          expect(effect.fn).toBe(callback)
        }
      }
      expect(count).toBe(keyCount)
    }
  })

  test.only('effect 可以处理分支依赖-2', () => {
    const raw = { flag: true, a: 'A', b: 'B', c: 'C' }
    const obj1 = reactive(raw)
    const callback1 = () => (obj1.flag ? obj1.a + obj1.b + obj1.c : obj1.b + obj1.c)

    effect(callback1)
    check(['flag', 'a', 'b', 'c'], 4, callback1)
    obj1.flag = false
    check(['flag', 'b', 'c'], 3, callback1)

    function check(keys: string[], keyCount: number, callback: () => any) {
      expect(targetMap !== undefined).toBe(true)

      let count = 0
      for (const [key, depsMap] of targetMap.get(raw as any)!.entries()) {
        expect(keys.includes(key.toString())).toBe(true)
        count++

        for (const effect of depsMap.keys()) {
          expect(effect.fn).toBe(callback)
        }
      }
      expect(count).toBe(keyCount)
    }
  })
})
```

