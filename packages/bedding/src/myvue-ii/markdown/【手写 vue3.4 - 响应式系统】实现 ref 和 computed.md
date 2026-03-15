这篇文章将根据 **vue3.4.23** 的源码实现**响应式系统**的 `ref` 和 `computed`

## ref 的 demo

```ts
const num = ref(10)

effect(() => {
  console.log(num.value)
})

num.value = 20 // 执行 effect
num.value = 20 // 不执行 effect
num.value = 20 // 不执行 effect
```

#### 输出结果

```
10
20
```

#### 执行流程

1. `ref` 创建一个 `Ref` 对象

   ```ts
   Ref {
     _value: 10
     dep: undefined
     get value() { ... }
     set value() { ... }
   }
   ```

2. `effect` 立即执行回调函数，`num.value` 触发 `get` 方法，将该 `ref` 收集为执行中的 `effect` 的依赖 **(trackRefValue)** 。此时打印 `10`

   ```ts
   Ref {
     _value: 10
     dep: { effect: 1 }
     // ...
   }
   ```

3. `num.value = 20` 触发 `set` 方法，触发 `ref` 的 `dep` **(triggerRefValue)**，`effect` 第二次执行。此时打印 `20`

   ```ts
   Ref {
     _value: 20
     dep: { effect: 2 }
     // ...
   }
   ```

4. 第二次 `num.value = 20` 触发 `set` 方法，由于**新旧值相等**，不触发更新

5. 第三次 `num.value = 20` 同理

## ref 代码实现

```
reactivity/
    ├── reactive.ts
    ├── effect.ts
    └── ref.ts
```

### ref.ts

```ts
export type Ref<T> = {
  value: T
}

export function ref<T>(value: T): Ref<T>
export function ref<T = any>(): Ref<T>
export function ref<T>(value?: T) {
  if (isRef(value)) {
    // 如果已经是 ref，直接返回
    return value
  }
  return new RefImpl(value)
}

export class RefImpl<T> {
  readonly __v_isRef = true // 标识这是一个 ref
  _rawValue: T // 存储原始值（用于比较是否变化）
  _value: T // 存储响应式值（如果是对象，会被 reactive 包裹）
  dep?: Dep = undefined // 依赖（effect 集合）

  constructor(value: T) {
    this._rawValue = value
    this._value = toReactive(value)
  }

  get value() {
    // 收集依赖
    trackRefValue(this)
    return this._value
  }

  set value(newValue: T) {
    // 触发依赖
    if (newValue !== this._rawValue) {
      this._rawValue = newValue
      this._value = toReactive(newValue)
      triggerRefValue(this)
    }
  }
}

type RefBase<T> = {
  dep?: Dep
  value: T
}

// 收集 ref 为依赖
export function trackRefValue<T>(ref: RefBase<T>) {
  const effect = activeEffect
  if (effect) {
    ref.dep ??= createDep(() => (ref.dep = undefined)) // ref 没有 dep 属性时才创建 dep
    trackEffect(effect, ref.dep)
  }
}

// 触发 ref 的依赖
export function triggerRefValue<T>(ref: RefBase<T>) {
  const dep = ref.dep
  if (dep) {
    triggerEffects(dep)
  }
}

export function isRef<T>(r: RefImpl<T> | unknown): r is RefImpl<T>
export function isRef(r: any): r is RefImpl<any> {
  return !!(r && r.__v_isRef === true)
}
```

### reactive.ts

```ts
// ...
export function toReactive<T>(value: T) {
  return isObject(value) ? reactive(value) : value
}
```

## computed 的 demo

### demo1

```ts
const num = ref(10)

const double = computed(() => {
  console.log('触发 getter')
  return num.value * 2
})

console.log('getter 未执行')
console.log(double.value)
console.log('getter 执行 1 次')

num.value = 20

console.log('getter 执行 1 次')
console.log(double.value)
console.log('getter 执行 2 次')
```

#### 输出结果

```
getter 未执行
触发 getter
20
getter 执行 1 次
getter 执行 1 次
触发 getter
40
getter 执行 2 次
```

### demo2

```ts
const num = ref(0)
const cValue = computed(() => {
  console.log('computed getter 执行')
  return num.value
})

effect(() => {
  console.log('effect 执行')
  cValue.value
})
num.value++
console.log(cValue.value)
```

#### 输出结果

```
effect 执行
computed getter 执行
effect 执行
computed getter 执行
1
```

#### 执行流程

1. `ref` 初始化一个 `Ref`

   ```ts
   Ref {
     _value: 0
     dep: undefined
   }
   ```

2. `computed` 初始化 `ComputedRef`

   ```ts
   ComputedRef {
     _value: undefined
     getter: () => num.value
     // ComputedRef 内部的 effect，现在未执行 run 方法
     effect: ReactiveEffect(getter, scheduler) // effect.dirty = true
     dep: undefined
     get value() { ... }
   }
   ```

3. `effect` 执行，访问 `cValue.value` 触发 `ComputedRef` 的 `get` 方法，`ComputedRef` 内部的 `effect` 首次执行**（惰性计算）**，并且收集 `ComputedRef` 本身作为外面 `effect` 的依赖（`ComputedRef` 变化会触发外面 `effect`）

4. `ComputedRef` 内部的 `effect` 首次执行，即 `ComputedRef.effect.run()` ，`run` 方法会执行 `getter` 获取返回值，并且收集 `num.value` 作为 `ComputedRef.effect` 的依赖

   ```ts
   ComputedRef {
     _value: 0
     getter: () => num.value
     effect: ReactiveEffect(getter, scheduler) // effect.dirty = false
     dep: { effect: 1 }
   }

   Ref {
     _value: 0
     dep: { ComputedRef.effect: 1 }
   }
   ```

5. `num.value++` 触发 `Ref` 的 `dep` ，让 `ComputedRef.effect` 的 `dirty` 属性变为 `true` ，并执行 `ComputedRef.effect` 的 `scheduler` ，`scheduler` 触发 `ComputedRef` 的 `dep` ，执行外面的 `effect`，接着触发第二次 `ComputedRef.effect.run()`

   ```ts
   ComputedRef {
     _value: 1
     getter: () => num.value
     effect: ReactiveEffect(getter, scheduler) // effect.dirty = false
     dep: { effect: 2 }
   }

   Ref {
     _value: 1
     dep: { ComputedRef.effect: 2 }
   }
   ```

   ![](../demo/computed/computed_demo.png)

## computed 代码实现

```ts
reactivity/
    ├── effect.ts
    ├── ref.ts
    └── computed.ts
```

```ts
export type ComputedGetter<T> = (oldValue?: T) => T
export interface ComputedRef<T> {
  readonly value: T
}

export function computed<T>(getter: ComputedGetter<T>): ComputedRef<T> {
  return new ComputedRefImpl(getter)
}

class ComputedRefImpl<T> {
  readonly __v_isRef = true // 标识这是一个 ref
  _value!: T // 缓存计算结果
  effect: ReactiveEffect<T> // 该 effect 不立即执行，只有在 .value 被访问且 dirty 为 true 时才运行
  getter: ComputedGetter<T> // 传入的 getter 函数，用于获取计算结果
  dep?: Dep = undefined // 依赖（effect 集合）

  constructor(getter: ComputedGetter<T>) {
    this.getter = getter
    this.effect = new ReactiveEffect(
      () => getter(), // effect 的 fn，run() 时会调用 fn
      () => triggerRefValue(this) // 触发当前 ComputedRef 的依赖
    )
  }

  get value() {
    if (this.effect.dirty) {
      this._value = this.effect.run() // 获取最新值
      trackRefValue(this) // 将当前正在运行的 effect 收集为该 ComputedRef 的依赖
    }
    return this._value
  }
}
```

#### 支持 setter

```ts
export type ComputedGetter<T> = (oldValue?: T) => T
export type ComputedSetter<T> = (newValue: T) => void
export interface WritableComputedOptions<T> {
  get: ComputedGetter<T>
  set: ComputedSetter<T>
}

export interface ComputedRef<T> {
  readonly value: T
}
export interface WritableComputedRef<T> {
  value: T
}

// 传入的是函数 → 返回 ComputedRef<T>
export function computed<T>(getter: ComputedGetter<T>): ComputedRef<T>
// 传入的是 { get, set } 对象 → 返回 WritableComputedRef<T>
export function computed<T>(options: WritableComputedOptions<T>): WritableComputedRef<T>
export function computed<T>(getterOrOptions: ComputedGetter<T> | WritableComputedOptions<T>) {
  let getter: ComputedGetter<T>
  let setter: ComputedSetter<T>

  // 判断传入参数是函数还是对象
  const onlyGetter = isFunction(getterOrOptions)
  if (onlyGetter) {
    getter = getterOrOptions
    setter = () => console.warn('Write operation failed: computed value is readonly')
  } else {
    getter = getterOrOptions.get
    setter = getterOrOptions.set
  }

  return new ComputedRefImpl(getter, setter)
}

class ComputedRefImpl<T> {
  getter: ComputedGetter<T>
  setter: ComputedSetter<T> // 传入的 setter 函数
  // ...

  constructor(getter: ComputedGetter<T>, setter: ComputedSetter<T>) {
    this.getter = getter
    this.setter = setter
    // ...
  }

  get value() {
    // ...
  }

  set value(newValue: T) {
    this.setter(newValue)
  }
}
```

## 测试用例

### ref.spec.ts

```ts
describe('reactivity/ref', () => {
  test('ref 返回一个具有 .value 属性的对象', () => {
    const a = ref(1)
    expect(a.value).toBe(1)
    a.value = 2
    expect(a.value).toBe(2)
  })

  test('ref 可被 effect 收集为依赖并触发 effect', () => {
    const a = ref(1)
    let dummy
    const fn = vi.fn(() => {
      dummy = a.value
    })
    effect(fn)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(dummy).toBe(1)
    a.value = 2
    expect(fn).toHaveBeenCalledTimes(2)
    expect(dummy).toBe(2)
    // 赋相同值不触发更新
    a.value = 2
    expect(fn).toHaveBeenCalledTimes(2)
  })

  test('ref 包裹对象，属性保持深层响应式', () => {
    const a = ref({
      count: 1,
    })
    let dummy
    effect(() => {
      dummy = a.value.count
    })
    expect(dummy).toBe(1)
    a.value.count = 2
    expect(dummy).toBe(2)
  })

  test('ref 可以没有初始值', () => {
    const a = ref<number>()
    let dummy
    effect(() => {
      dummy = a.value
    })
    expect(dummy).toBe(undefined)
    a.value = 2
    expect(dummy).toBe(2)
  })

  test('当 ref 作为 reactive 对象的属性时，两者的更改都能触发响应式', () => {
    const a = ref(1)
    const obj = reactive({
      a,
      b: {
        c: a,
      },
    })

    let dummy1: number
    let dummy2: number

    effect(() => {
      dummy1 = obj.a as unknown as number // 未实现完整类型推断，这里只能暂时这样处理
      dummy2 = obj.b.c as unknown as number
    })

    const assertDummiesEqualTo = (val: number) =>
      [dummy1, dummy2].forEach((dummy) => expect(dummy).toBe(val))

    assertDummiesEqualTo(1)
    a.value++
    assertDummiesEqualTo(2)
    ;(obj.a as unknown as number)++
    assertDummiesEqualTo(3)
    ;(obj.b.c as unknown as number)++
    assertDummiesEqualTo(4)
  })
})
```

### computed.spec.ts

```ts
describe('reactivity/computed', () => {
  test('依赖更新计算新值', () => {
    const value = reactive<{ foo?: number }>({})
    const cValue = computed(() => value.foo)
    expect(cValue.value).toBe(undefined)
    value.foo = 1
    expect(cValue.value).toBe(1)
  })

  test('惰性计算', () => {
    const value = reactive<{ foo?: number }>({})
    const getter = vi.fn(() => value.foo)
    const cValue = computed(getter)

    // 初始化时不执行 getter (effect)
    expect(getter).not.toHaveBeenCalled()

    expect(cValue.value).toBe(undefined)
    expect(getter).toHaveBeenCalledTimes(1)

    // 重复取值不重复执行
    cValue.value
    expect(getter).toHaveBeenCalledTimes(1)

    // 依赖更新，computed 的 effect 标记为 dirty
    value.foo = 1
    expect(getter).toHaveBeenCalledTimes(1)

    // computed 的 effect 标记为 dirty，读取 computed 时重新执行其 effect
    expect(cValue.value).toBe(1)
    expect(getter).toHaveBeenCalledTimes(2)

    // 不为 dirty，effect 不执行
    cValue.value
    expect(getter).toHaveBeenCalledTimes(2)
  })

  test('computed 可被 effect 收集为依赖并触发 effect', () => {
    const value = reactive<{ foo?: number }>({})
    const cValue = computed(() => value.foo)
    let dummy
    effect(() => {
      dummy = cValue.value
    })
    expect(dummy).toBe(undefined)
    value.foo = 1 // 触发 value 的依赖 -> ComputedRef.effect 标记为 dirty -> ComputedRef 的依赖触发 -> effect 第二次执行 -> ComputedRef.effect 执行
    expect(dummy).toBe(1)
  })

  test('链式 computed', () => {
    const value = reactive({ foo: 0 })
    const c1 = computed(() => value.foo)
    const c2 = computed(() => c1.value + 1)
    expect(c2.value).toBe(1)
    expect(c1.value).toBe(0)
    value.foo++
    expect(c2.value).toBe(2)
    expect(c1.value).toBe(1)
  })

  test('链式 computed 可以触发 effect', () => {
    const value = reactive({ foo: 0 })
    const getter1 = vi.fn(() => value.foo)
    const getter2 = vi.fn(() => c1.value + 1)
    const c1 = computed(getter1)
    const c2 = computed(getter2)

    let dummy
    effect(() => {
      dummy = c2.value
    })
    expect(dummy).toBe(1)
    expect(getter1).toHaveBeenCalledTimes(1)
    expect(getter2).toHaveBeenCalledTimes(1)
    value.foo++
    expect(dummy).toBe(2)
    expect(getter1).toHaveBeenCalledTimes(2)
    expect(getter2).toHaveBeenCalledTimes(2)
  })

  test('支持 setter', () => {
    const n = ref(1)
    const plusOne = computed({
      get: () => n.value + 1,
      set: (val) => {
        n.value = val - 1
      },
    })

    expect(plusOne.value).toBe(2)
    n.value++
    expect(plusOne.value).toBe(3)

    plusOne.value = 0
    expect(n.value).toBe(-1)
  })
})
```

## 总结

**ref 核心实现**

- 本质是封装 `RefImpl` 类，通过 `value` 的 `getter/setter` 拦截访问和修改，内置 `dep` 收集依赖、`_rawValue` 存储原始值用于新旧值对比
- 核心特性：访问 `value` 时收集 `effect` 依赖，修改 `value` 时仅当新旧值不同才触发依赖更新，对象类型值会被 `reactive` 包裹以支持深层响应式

**computed 核心实现**

- 基于 `ReactiveEffect` 实现**惰性计算**，内置 `dirty` 标记控制是否重新执行 `getter`，通过 `_value` 缓存计算结果
- 依赖链路：`computed` 内部 effect 收集源响应式数据（如 `ref/reactive`）的依赖，`computed` 自身作为响应式对象收集外层 `effect` 依赖；源数据更新时先标记 `computed` 为 dirty，触发外层 effect 执行，访问 `computed.value` 时才重新计算
