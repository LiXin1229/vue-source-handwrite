import { EMPTY_OBJ, isArray, isFunction, isObject, isPlainObject, NOOP } from '@myvue/shared'
import { ReactiveEffect } from './effect'
import { isReactive } from './reactive'
import { isRef, Ref } from './ref'
import { queueJob, queuePostFlushCb } from '../runtime-core'

export type WatchSource<T> = (() => T) | Ref<T>
export type MultiWatchSources = WatchSource<unknown>[]
type MapSources<T> = {
  [K in keyof T]: T[K] extends WatchSource<infer V> ? V : T[K]
}

export type WatchCallback<T> = (value: T, oldValue: T) => any
export type WatchOptions = {
  immediate?: boolean // 是否立即执行回调
  deep?: boolean // 是否深度监听
  flush?: 'pre' | 'post' | 'sync' // 回调执行时机
}

// 单源：Ref / ComputedRef / getter
export function watch<T>(
  source: WatchSource<T>,
  callback: WatchCallback<T>,
  options?: WatchOptions
): any

// 多源：数组
export function watch<T extends MultiWatchSources>(
  sources: [...T],
  callback: WatchCallback<MapSources<T>>,
  options?: WatchOptions
): any

// 单个 reactive 对象
export function watch<T>(source: T, callback: WatchCallback<T>, options?: WatchOptions): any

export function watch<T>(
  source: WatchSource<T> | MultiWatchSources,
  callback: WatchCallback<T>,
  options?: WatchOptions
) {
  return doWatch(source, callback, options)
}

function doWatch<T>(
  source: WatchSource<any> | MultiWatchSources,
  callback: WatchCallback<T>,
  { immediate, deep, flush }: WatchOptions = EMPTY_OBJ
) {
  let getter: () => any
  let forceTrigger = false // 是否强制触发 callback
  let isMultiSource = true // 是否为 source 数组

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

  // 监听数据变化将执行 job 函数
  const job = () => {
    const newValue = effect.run()

    if (deep || newValue !== oldValue || forceTrigger) {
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

export function watchEffect(effect: () => any) {}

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
