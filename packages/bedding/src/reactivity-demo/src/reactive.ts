import { isObject } from '@myvue/shared'
import { baseHandler } from './baseHandler'

export type Target = {
  __v_isReactive?: boolean
}

export function reactive<T extends object>(target: T): any
export function reactive(target: Target) {
  if (!isObject(target)) {
    console.log('target 不是 object')
    return target
  }

  return createReactive(target, baseHandler)
}

export const reactiveMap = new WeakMap<Target, any>()

// 创建 reactive 对象
const createReactive = (target: Target, baseHandler: ProxyHandler<Target>) => {
  if (target['__v_isReactive']) return target

  const existingProxy = reactiveMap.get(target)
  if (existingProxy) {
    return existingProxy
  }

  const proxy = new Proxy(target, baseHandler)
  reactiveMap.set(target, proxy)
  return proxy
}

export const toReactive = <T>(value: T): T => {
  return isObject(value) ? reactive(value) : value
}
