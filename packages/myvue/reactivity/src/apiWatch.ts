import { isArray, isFunction, isObject, isPlainObject } from '@myvue/shared'
import { ReactiveEffect } from './effect'
import { isRef, Ref } from './ref'
import { isReactive } from './reactive'
import { ComputedRef } from './computed'

type WatchSource<T = any> = Ref<T> | ComputedRef<T> | (() => T)
type WatchCallback<V = any, OV = any> = (value: V, oldValue: OV) => any
type WatchOptions = {
  deep?: boolean
  immediate?: boolean
}
type MapSources<T> = {
  [K in keyof T]: T[K] extends WatchSource<infer V> ? V : T[K]
}
type MultiWatchSources = (WatchSource<unknown> | object)[]

// 单源：Ref / ComputedRef / getter
export function watch<T>(
  source: WatchSource<T>,
  callback: WatchCallback<T, T>,
  options?: WatchOptions
): void

// 多源：数组
export function watch<T extends MultiWatchSources>(
  sources: [...T],
  callback: WatchCallback<MapSources<T>, MapSources<T>>,
  options?: WatchOptions
): void

// 单个 reactive 对象
export function watch<T extends object>(
  source: T,
  callback: WatchCallback<T, T>,
  options?: WatchOptions
): void

// 实现
export function watch<T>(
  source: WatchSource<T> | MultiWatchSources,
  callback: WatchCallback<T, T>,
  options?: WatchOptions
) {
  return doWatch(source, callback, options)
}

function doWatch<T>(source: T, callback: WatchCallback, { deep, immediate }: WatchOptions = {}) {
  let oldVal: T | T[] | undefined = undefined
  let getter: () => any
  let isMultiSource = false // 记录 source 是否为数组

  if (isRef<T>(source)) {
    getter = () => source.value
  } else if (isReactive(source)) {
    getter = () => reactiveGetter(source, true)
  } else if (isArray(source)) {
    isMultiSource = true
    const getters = source.map((s) => {
      if (isRef(s)) return () => s.value
      else if (isReactive(s)) return () => reactiveGetter(s, true)
      else if (isFunction(s)) return s
    })
    getter = () => getters.map((g) => g!())
  } else if (isFunction(source)) {
    getter = source as () => T
  }

  if (deep) {
    const baseGetter = getter!
    getter = () => traverse(baseGetter())
  }

  const scheduler = () => {
    const newVal = effect.run()
    callback(newVal, oldVal)
    oldVal = newVal
  }

  const effect = new ReactiveEffect(() => getter(), scheduler)

  if (immediate) {
    const newVal = effect.run()
    // 多源：oldVal 应为同长度的 undefined 数组
    if (isMultiSource) {
      oldVal = new Array(newVal.length).fill(undefined)
    }
    callback(newVal, oldVal)
    oldVal = newVal // 更新为当前值，供下次使用
  } else {
    oldVal = effect.run()
  }
}

// 深度遍历触发收集
function traverse<T>(value: T, seen: Set<unknown> = new Set()): T {
  if (isObject(value) && !seen.has(value)) {
    seen.add(value)
    if (isPlainObject(value)) {
      for (const key in value) {
        traverse(value[key], seen)
      }
    }
  }
  return value
}

// 获取监听整个 reactive 的 getter
function reactiveGetter<T>(source: T, deep?: boolean) {
  if (deep === undefined) return traverse(source)
  return deep ? traverse(source) : source
}
