import { isArray, isFunction, isObject, isPlainObject } from '@myvue/shared'
import { effect, ReactiveEffect } from './effect'
import { isRef, Ref } from './ref'
import { isReactive } from './reactive'
import { ComputedRef } from './computed'

type OnCleanup = (cleanupFn: () => void) => void

type WatchSource<T = any> = Ref<T> | ComputedRef<T> | (() => T)
type WatchCallback<V = any, OV = any> = (value: V, oldValue: OV, cleanup: OnCleanup) => any
type WatchOptions = {
  deep?: boolean
  immediate?: boolean
}
type MapSources<T> = {
  [K in keyof T]: T[K] extends WatchSource<infer V> ? V : T[K]
}
type MultiWatchSources = (WatchSource<unknown> | object)[]
type WatchStopHandle = () => void

// 单源：Ref / ComputedRef / getter
export function watch<T>(
  source: WatchSource<T>,
  callback: WatchCallback<T, T>,
  options?: WatchOptions
): WatchStopHandle

// 多源：数组
export function watch<T extends MultiWatchSources>(
  sources: [...T],
  callback: WatchCallback<MapSources<T>, MapSources<T>>,
  options?: WatchOptions
): WatchStopHandle

// 单个 reactive 对象
export function watch<T extends object>(
  source: T,
  callback: WatchCallback<T, T>,
  options?: WatchOptions
): WatchStopHandle

// 实现
export function watch<T>(
  source: WatchSource<T> | MultiWatchSources,
  callback: WatchCallback<T, T>,
  options?: WatchOptions
) {
  return doWatch(source, callback, options)
}

function doWatch<T>(
  source: T,
  callback: WatchCallback | null,
  { deep, immediate }: WatchOptions = {}
) {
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

  let cleanup: (() => void) | undefined
  const onCleanup = (fn: () => void) => {
    cleanup = () => {
      fn()
      cleanup = undefined
    }
  }

  const scheduler = () => {
    if (callback) {
      const newVal = effect.run()

      if (cleanup) cleanup()

      callback(newVal, oldVal, onCleanup)
      oldVal = newVal
    } else {
      // watchEffect
      effect.run()
    }
  }

  const effect = new ReactiveEffect(() => getter(), scheduler)

  if (callback) {
    if (immediate) {
      const newVal = effect.run()
      // 多源：oldVal 应为同长度的 undefined 数组
      if (isMultiSource) {
        oldVal = new Array(newVal.length).fill(undefined)
      }
      callback(newVal, oldVal, onCleanup)
      oldVal = newVal // 更新为当前值，供下次使用
    } else {
      oldVal = effect.run()
    }
  } else {
    // watchEffect
    effect.run()
  }

  const unwatch = () => {
    effect.stop()
    if (cleanup) cleanup()
  }

  return unwatch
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

// 单独封装 watchEffect
// export function watchEffect(fn: () => void) {
//   const _effect = effect(fn)
//   _effect()
// }

export type WatchEffect = (cleanup: OnCleanup) => void

// watchEffect 通过 doWatch封装（方便统一管理）
export function watchEffect(callback: WatchEffect, options?: WatchOptions): WatchStopHandle {
  return doWatch(callback, null, options)
}
