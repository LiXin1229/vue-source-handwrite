import { isObject } from '@myvue/shared'
import { baseHandler } from './baseHandlers'

export type Target = {
  __v_isReactive?: boolean
}

const proxyMap = new WeakMap<Target, any>()

export function reactive<T extends object>(target: T): T
export function reactive(target: object) {
  return createReactive(target)
}

const createReactive = (target: Target) => {
  // 判断是否为 object
  if (!isObject(target)) {
    console.log('[createReactive] 不是 object')
    return target
  }

  // 判断是否已经是reactive
  if (target['__v_isReactive']) {
    // console.log('[createReactive] 已经是reactive')
    return target
  }

  // 判断 target 是否已经被代理
  const existingProxy = proxyMap.get(target)
  if (existingProxy) {
    // console.log('[createReactive] target 已经被代理')
    return existingProxy
  }

  const proxy = new Proxy(target, baseHandler)
  proxyMap.set(target, proxy)

  return proxy
}

export const toReactive = <T>(value: T) => {
  return isObject(value) ? reactive(value) : value
}

export const isReactive = (value: object) => {
  return !!(value && (value as Target)['__v_isReactive'])
}
