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
