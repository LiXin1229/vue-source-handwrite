这篇文章将根据 **vue3.4.23** 的源码实现**响应式系统**的 `watch`



## watch 的 demo

```ts
const data = reactive({
  count: 1,
})
watch(
  () => data.count,
  (val, oldVal) => console.log(`watch回调执行 val: ${val}, oldVal: ${oldVal}`) // callback
)
console.log('watch 回调未执行')
console.log('count: ' + data.count++)
```

#### 输出结果

```
watch 回调未执行
count: 1
watch回调执行 val: 2, oldVal: 1
```

#### 执行流程

1. `const data = reactive({ count: 1 })` 创建一个 `reactive` 对象

2. `watch(() => data.count, callback)` 执行 `doWatch` 相对于创建这样一个 `effect`：

   ```ts
   const effect = new ReactiveEffect(
   	() => data.count, // effect.run 会调用该方法并且收集依赖
   	() => { // 该 effect 的 scheduler
           const newValue = effect.run()
           callback(newValue, oldValue)
           oldValue = newValue
   	}
   )
   ```

   并且立马**执行**一次 `effect.run` 获取 `oldValue`，此时 `callback` 还未执行

   `effect.run` 调用 `() => data.count` 将 `data.count` 收集为 `effect` 的依赖

   ```ts
   WeakMap: {
     data: {
       count: { effect: 1 }
     }
   }
   ```

3. 执行 `console.log('watch 回调未执行')`

4. `data.count++` 触发 `set` 方法，**触发依赖 (triggerEffects)** ，执行 `effect` 的 `scheduler`，获取新值，触发 `callback`

![](../demo/watch/watch_demo.png)



## watch 的机制和实现

### source (watch第一个参数) 为函数

#### 1. 监听 ref (基本类型)

```ts
const num = ref(20)
watch(() => num.value, (val, oldVal) => {})
```

#### 2. 监听 ref (引用类型)

```ts
const data = ref({ count: 20 })
watch(() => data.value, (val) => {}, { deep: true })
```

#### 3. 监听 ref (引用类型) 的一个属性

```ts
const data = ref({ count: 30 })
watch(() => data.value.count, (val, oldVal) => {})
```

#### 4. 监听 reactive 对象的属性

```ts
const data = reactive({ count: 40 })
watch(() => data.count, (val, oldVal) => {})
```

#### 代码实现

实现 **source 为函数**的版本

```ts
export type WatchCallback<T> = (value: T, oldValue: T) => any
export type WatchOptions = {
  immediate?: boolean // 是否立即执行回调
  deep?: boolean // 是否深度监听
  flush?: 'pre' | 'post' | 'sync' // 回调执行时机
}

export function watch<T>(source: () => T, callback: WatchCallback<T>, options?: WatchOptions) {
  return doWatch(source, callback, options)
}

function doWatch<T>(
  source: () => T,
  callback: WatchCallback<T>,
  { immediate, deep, flush }: WatchOptions = EMPTY_OBJ
) {
  let getter: () => T = source
  if (deep) {
    const baseGetter = getter
    getter = () => traverse(baseGetter())
  }

  let oldValue: T

  // 监听数据变化将执行 job 函数
  const job = () => {
    const newValue = effect.run()
    console.log(newValue, oldValue)
    if (deep || newValue !== oldValue) {
      callback(newValue, oldValue)
      oldValue = newValue
    }
  }

  // scheduler 决定 job 的执行时机
  let scheduler: () => void
  if (flush === 'sync') {
    scheduler = job
  } else if (flush === 'post') {
    scheduler = () => queuePostFlushCb(job) // 使用 queuePostFlushCb 将 job 推入 post 任务队列
  } else {
    scheduler = () => queueJob(job) // 使用 queueJob(job) 将 job 推入主任务队列
  }

  const effect = new ReactiveEffect(getter, scheduler)

  // 初始化
  if (immediate) {
    job()
  } else {
    oldValue = effect.run()
  }
}

// 深度遍历触发依赖收集
function traverse<T>(value: T, seen: Set<unknown> = new Set()): T {
  if (isObject(value) && !seen.has(value)) {
    seen.add(value)
    if (isRef(value)) {
      traverse(value.value, seen)
    } else if (isArray(value)) {
      for (const item of value) {
        traverse(item, seen)
      }
    } else if (isPlainObject(value)) {
      for (const key in value) {
        traverse(value[key], seen)
      }
    }
  }
  return value
}
```



### source 为 reactive 或 ref 对象

#### 1. 监听 ref (基本类型)

```ts
const num = ref(10)
watch(num, (val, oldVal) => {})
```

#### 2. 监听 ref(引用类型)

```ts
const data = ref({ count: 20 })
watch(data, (val) => {})
```

#### 3. 监听 reactive

```ts
const data = reactive({ count: 30 })
watch(data, (val) => {})
```

#### 代码实现

在之前基础上添加 `source` 为 `reactive` 或 `ref` 的逻辑

```ts
export type WatchSource<T> = (() => T) | Ref<T>
export type WatchCallback<T> = (value: T, oldValue: T) => any
export type WatchOptions = {
  immediate?: boolean
  deep?: boolean // 是否深度监听
  flush?: 'pre' | 'post' | 'sync'
}

// 单源：Ref / ComputedRef / getter
export function watch<T>(
  source: WatchSource<T>,
  callback: WatchCallback<T>,
  options?: WatchOptions
): any

// 单个 reactive 对象
export function watch<T>(source: T, callback: WatchCallback<T>, options?: WatchOptions): any

export function watch<T>(
  source: WatchSource<T>,
  callback: WatchCallback<T>,
  options?: WatchOptions
) {
  return doWatch(source, callback, options)
}

function doWatch<T>(
  source: WatchSource<any>,
  callback: WatchCallback<T>,
  { immediate, deep, flush }: WatchOptions = EMPTY_OBJ
) {
  let getter: () => any
  let forceTrigger = false // 是否强制触发 callback

  // 递归触发 reactive 对象属性的 getter
  const reactiveGetter = (source: T) => {
    if (deep === undefined) return traverse(source)
    return deep ? traverse(source) : source
  }

  if (isRef(source)) {
    getter = () => source.value
  } else if (isReactive(source)) {
    getter = () => reactiveGetter(source as T)
    forceTrigger = true // source 是 reactive，新旧值引用相同，必须强制触发 callback
  } else if (isFunction(source)) {
    getter = source
  } else {
    getter = () => {}
  }

  if (deep) {
    const baseGetter = getter
    getter = () => traverse(baseGetter())
  }

  let oldValue: T

  const job = () => {
    const newValue = effect.run()
    if (deep || newValue !== oldValue || forceTrigger) { // forceTrigger 为 true 执行 callback
      callback(newValue, oldValue)
      oldValue = newValue
    }
  }

  let scheduler: () => void
  if (flush === 'sync') {
    scheduler = job
  } else if (flush === 'post') {
    scheduler = () => queuePostFlushCb(job)
  } else {
    scheduler = () => queueJob(job)
  }

  const effect = new ReactiveEffect(getter, scheduler)

  if (immediate) {
    job()
  } else {
    oldValue = effect.run()
  }
}
```



### soure 为数组

#### 监听 (ref, reactive, 函数) 数组

```ts
const num = ref(10)
const data1 = ref({ count: 20 })
const data2 = reactive({ count: 30 })
watch(
  [num, () => data1.value.count, () => data2.count],
  ([num, count1, count2], [oNum, oCount1, oCount2]) => {}
)
```

#### 代码实现

```ts
// 多源：数组
export function watch<T extends MultiWatchSources>(
  sources: [...T],
  callback: WatchCallback<MapSources<T>>,
  options?: WatchOptions
): any

function doWatch<T>(
  source: WatchSource<any> | MultiWatchSources,
  callback: WatchCallback<T>,
  { immediate, deep, flush }: WatchOptions = EMPTY_OBJ
) {
  let getter: () => any
  let forceTrigger = false
  let isMultiSource = true // 是否为 source 数组

  const reactiveGetter = (source: T) => {
    if (deep === undefined) return traverse(source)
    return deep ? traverse(source) : source
  }

  if (isRef(source)) {
    getter = () => source.value
  } else if (isReactive(source)) {
    getter = () => reactiveGetter(source as T)
    forceTrigger = true
  } else if (isFunction(source)) {
    getter = source
  } else if (isArray(source)) {
    // 遍历 source 数组，获取 getter
    isMultiSource = true
    const getters = source.map((s) => {
      if (isRef(s)) return () => s.value
      else if (isReactive(s)) return () => reactiveGetter(s as T)
      else if (isFunction(s)) return s
      else return NOOP
    })
    getter = () => getters.map((g) => g())
  } else {
    getter = NOOP
  }

  if (deep) {
    const baseGetter = getter
    getter = () => traverse(baseGetter())
  }

  // 初始化 oldValue (多源时为 undefined 数组，单源时为 undefined)
  let oldValue: any = isMultiSource ? new Array((source as []).length).fill(undefined) : undefined

  const job = () => {
	// ...
  }

  let scheduler: () => void
  // ...

  const effect = new ReactiveEffect(getter, scheduler)

  if (immediate) {
    job()
  } else {
    oldValue = effect.run()
  }
}
```



## 实现简易异步任务队列

用于模拟 `watch` 的配置 `flush` 为 `pre ` 或 `post` 的行为

### scheduler.ts

```ts
export type SchedulerJob = () => any
export type SchedulerJobs = SchedulerJob | SchedulerJob[]

const pendingPostFlushCbs: SchedulerJob[] = [] // 后置任务队列
const queue: SchedulerJob[] = [] // 主任务队列

// 当前正在执行的刷新 Promise，用于 nextTick 关联微任务
let currentFlushPromise: Promise<void> | null = null

export function nextTick(fn?: () => any) {
  const p = currentFlushPromise ?? Promise.resolve()
  return fn ? p.then(fn) : p
}

// 将 job 加入主任务队列
export function queueJob(job: SchedulerJob) {
  if (!queue.includes(job)) {
    queue.push(job)
  }

  queueFlush()
}

// 将回调加入后置任务队列
export function queuePostFlushCb(cb: SchedulerJobs) {
  if (!isArray(cb)) {
    pendingPostFlushCbs.push(cb)
  } else {
    pendingPostFlushCbs.push(...cb)
  }

  queueFlush()
}

// 将 flushJobs 放入微任务队列
function queueFlush() {
  currentFlushPromise = Promise.resolve().then(flushJobs)
}

// 执行 主任务队列 + 后置回调队列
function flushJobs() {
  try {
    for (let i = 0; i < queue.length; i++) {
      const job = queue[i]
      job()
    }
  } finally {
    queue.length = 0
    flushPostFlushCbs()
  }
}

// 执行 后置刷新回调队列
function flushPostFlushCbs() {
  for (let i = 0; i < pendingPostFlushCbs.length; i++) {
    const job = pendingPostFlushCbs[i]
    job()
  }
}
```



## 测试用例

### source 为函数

```ts
  describe('source 为函数', () => {
    // const num = ref(20)
    // watch(() => num.value, (val, oldVal) => {})
    test('监听 ref(基本类型)', async () => {
      const num = ref(10)
      let dummy
      watch(
        () => num.value,
        (val, oldVal) => {
          dummy = [val, oldVal]
        }
      )
      num.value++
      await nextTick()
      expect(dummy).toMatchObject([11, 10])
    })

    // const data = ref({ count: 20 })
    // watch(() => data.value, (val) => {}, { deep: true })
    test('监听整个 ref(引用类型)', async () => {
      const data = ref({
        count: 20,
      })
      let dummy
      watch(
        () => data.value,
        (val, oldVal) => {
          // console.log('callback')
          dummy = [val.count, oldVal.count]
        },
        {
          deep: true,
        }
      )
      // data.value = { count: 21 } // 这样可以触发更新，这和上一个测试是相同情况
      data.value.count++
      await nextTick()
      expect(dummy).toMatchObject([21, 21]) // 监听的是整个对象时 val 和 oldVal 是同一引用
    })

    // const data = ref({ count: 30 })
    // watch(() => data.value.count, (val, oldVal) => {})
    test('监听 ref(引用类型) 的一个属性', async () => {
      const data = ref({
        count: 30,
      })
      let dummy
      watch(
        () => data.value.count,
        (val, oldVal) => {
          dummy = [val, oldVal]
        }
      )
      data.value.count++
      await nextTick()
      expect(dummy).toMatchObject([31, 30])
    })

    // const data = reactive({ count: 40 })
    // watch(() => data.count, (val, oldVal) => {})
    // 注意：watch(() => data, () => {}) 需要开启 deep:true，但不建议这样用
    test('监听 reactive 对象的属性', async () => {
      const data = reactive({
        count: 40,
      })
      let dummy
      watch(
        () => data.count,
        (val, oldVal) => {
          dummy = [val, oldVal]
        }
      )
      data.count++
      await nextTick()
      expect(dummy).toMatchObject([41, 40])
    })
  })
```

### source 为 reactive 或 ref

```ts
  describe('source 为 reactive 或 ref', () => {
    test('监听 ref(基本类型)', async () => {
      const num = ref(10)
      let dummy
      watch(num, (val, oldVal) => {
        dummy = [val, oldVal]
      })
      num.value++
      await nextTick()
      expect(dummy).toMatchObject([11, 10])
    })

    test('监听 ref(引用类型)', async () => {
      const data = ref({
        count: 20,
      })
      let dummy
      watch(
        data,
        (val, oldVal) => {
          dummy = [val.count, oldVal.count]
        },
        {
          deep: true,
        }
      )
      data.value.count++
      await nextTick()
      expect(dummy).toMatchObject([21, 21])
    })

    test('监听 reactive', async () => {
      const data = reactive({
        count: 30,
      })
      let dummy
      watch(data, (val, oldVal) => {
        dummy = [val.count, oldVal.count]
      })
      data.count++
      await nextTick()
      expect(dummy).toMatchObject([31, 31])
    })
  })
```

### source 为数组

```ts
  describe('source 为数组', () => {
    test('监听(ref, reactive, 函数)数组', async () => {
      const num = ref(10)
      const data1 = ref({
        count: 20,
      })
      const data2 = reactive({
        count: 30,
      })
      let dummy
      let oDummy
      watch(
        [num, () => data1.value.count, () => data2.count],
        ([num, count1, count2], [oNum, oCount1, oCount2]) => {
          dummy = [num, count1, count2]
          oDummy = [oNum, oCount1, oCount2]
        }
      )
      num.value = 20
      await nextTick()
      expect(dummy).toMatchObject([20, 20, 30])
      expect(oDummy).toMatchObject([10, 20, 30])
    })

    test('监听 ref(无初始值) 数组', async () => {
      const a = ref()
      const b = ref()
      let called = false
      watch(
        [a, b],
        ([newA, newB], [oldA, oldB]) => {
          called = true
          expect([newA, newB]).toMatchObject([undefined, undefined])
          expect([oldA, oldB]).toMatchObject([undefined, undefined])
        },
        { immediate: true }
      )
      await nextTick()
      expect(called).toBe(true)
    })
  })
```

### watch 配置项

```ts
  describe('watch 配置项', () => {
    describe('immediate', () => {
      test('{ immediate: true }', async () => {
        const count = ref(0)
        const cb = vi.fn()
        watch(() => count.value, cb, { immediate: true })
        expect(cb).toHaveBeenCalledTimes(1)
        count.value++
        await nextTick()
        expect(cb).toHaveBeenCalledTimes(2)
      })
    })

    describe('flush', () => {
      test(`{ flush: 'pre' }`, async () => {
        const count = ref(0)
        const cb = vi.fn()
        watch(() => count.value, cb, { flush: 'pre' })
        expect(cb).toHaveBeenCalledTimes(0)

        count.value++
        expect(cb).toHaveBeenCalledTimes(0)

        await nextTick()
        expect(cb).toHaveBeenCalledTimes(1)
      })

      test(`{ flush: 'post' }`, async () => {
        const count = ref(0)
        const cb = vi.fn()
        watch(() => count.value, cb, { flush: 'post' })
        expect(cb).toHaveBeenCalledTimes(0)

        count.value++
        expect(cb).toHaveBeenCalledTimes(0)

        await nextTick()
        expect(cb).toHaveBeenCalledTimes(1)
      })

      // 目前未实现组件的生命周期，这里暂时通过回调执行的先后顺序判断功能的实现
      test(`{ flush: 'pre' } 的回调在 { flush: 'post' } 的回调之前`, async () => {
        const count = ref(0)
        const order: string[] = []

        watch(
          () => count.value,
          () => order.push('post'),
          { flush: 'post' }
        )
        watch(
          () => count.value,
          () => order.push('pre'),
          { flush: 'pre' }
        )

        count.value++
        expect(order).toHaveLength(0)

        await nextTick()
        expect(order).toEqual(['pre', 'post'])
      })

      test(`{ flush: 'sync' }`, async () => {
        const count = ref(0)
        const cb = vi.fn()
        watch(() => count.value, cb, { flush: 'sync' })
        expect(cb).toHaveBeenCalledTimes(0)

        count.value++
        expect(cb).toHaveBeenCalledTimes(1)

        count.value++
        expect(cb).toHaveBeenCalledTimes(2)
      })
    })

    describe('deep', () => {
      test('默认不开启 deep，深层对象修改不触发', async () => {
        const obj = ref({
          a: {
            b: 0,
          },
        })
        const cb = vi.fn()
        watch(obj, cb)
        obj.value.a.b = 1
        await nextTick()
        expect(cb).toHaveBeenCalledTimes(0)
      })

      test('开启 deep，深层对象修改触发', async () => {
        const obj = ref({
          a: {
            b: 0,
          },
        })
        let dummy
        watch(obj, (newVal) => {
            dummy = newVal.a.b
        },{ deep: true })
        obj.value.a.b = 1
        await nextTick()
        expect(dummy).toBe(1)
      })

      test('开启 deep，数组元素修改触发', async () => {
        const arr = ref([{ id: 1, name: 'test' }])
        let dummy
        watch(arr, (val) => {
            dummy = val[0].name
        }, { deep: true })
        arr.value[0].name = 'updated'
        await nextTick()
        expect(dummy).toBe('updated')
      })
    })
  })
```

