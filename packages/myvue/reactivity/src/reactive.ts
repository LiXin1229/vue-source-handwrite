import { isObject } from '@myvue/shared'
import { ReactiveFlags } from './constants'
import { mutableHandlers } from './baseHandlers'

// 响应式的 “对象” 的类型
export interface Target {
  [ReactiveFlags.SKIP]?: boolean
  [ReactiveFlags.IS_REACTIVE]?: boolean // 用于判断是否已经被 reactive 包裹
  [ReactiveFlags.IS_READONLY]?: boolean
  [ReactiveFlags.IS_SHALLOW]?: boolean
  [ReactiveFlags.RAW]?: any
}

export const reactiveMap = new WeakMap<Target, any>()

export function reactive<T extends object>(target: T): T
export function reactive(target: object) {
  return createReactiveObject(target, mutableHandlers)
}

function createReactiveObject(target: Target, baseHandler: ProxyHandler<Target>) {
  if (!isObject(target)) {
    console.log('reactive 传入的不是 object')
  }

  // 判断该 target 是否是 reactive 对象 (通过 get target的[IS_REACTIVE]属性判断)
  if (target[ReactiveFlags.IS_REACTIVE]) return target

  // 判断该 target 是否已经被 reactive 包装 (通过 reactiveMap 判断)
  const existingProxy = reactiveMap.get(target)
  if (existingProxy) return existingProxy

  const proxy = new Proxy(target, baseHandler)
  reactiveMap.set(target, proxy)

  return proxy
}

export const isReactive = (value: unknown) => {
  return !!(value && (value as Target)[ReactiveFlags.IS_REACTIVE])
}

export const toReactive = <T>(value: T) => {
  return isObject(value) ? reactive(value) : value
}

export function toRaw<T>(observed: T): T {
  const raw = observed && (observed as Target)[ReactiveFlags.RAW]
  return raw ? toRaw(raw) : observed
}
