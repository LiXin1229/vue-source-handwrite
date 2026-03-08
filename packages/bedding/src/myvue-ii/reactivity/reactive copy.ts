import { hasOwn, isObject, toRawType } from '@myvue/shared'

// 代理目标类型
// enum TargetType {
//   INVALID = 0, // 非法
//   COMMON = 1, // 普通对象
//   COLLECTION = 2, // 集合类型
// }

// function targetTypeMap(rawType: string) {
//   switch (rawType) {
//     case 'Object':
//     case 'Array':
//       return TargetType.COMMON
//     case 'Map':
//     case 'Set':
//     case 'WeakMap':
//     case 'WeakSet':
//       return TargetType.COLLECTION
//     default:
//       return TargetType.INVALID
//   }
// }

// function getTargetType<T>(value: Target<T>) {
//   return targetTypeMap(toRawType(value))
// }

export type Target<T> = {
  ['__v_isReactive']?: true
  ['__v_raw']?: T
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

    // 嵌套对象/数组自动递归 reactive
    if (isObject(res)) {
      return reactive(res)
    }
    return res
  },
  set(target: any, key: string | symbol, value: any, receiver: any) {
    const res = Reflect.set(target, key, toRaw(value), receiver)
    return res
  },
}

// export const collectionHandlers: ProxyHandler<any> = {
//   get(target: any, key: string | symbol, receiver: any) {
//     if (key === '__v_isReactive') {
//       return true
//     }
//     switch (key) {
//       case 'set':
//         return function (k: any, v: any) {
//           const result = Map.prototype.set.apply(target, [k, v])
//           return receiver
//         }
//     }
//     return Reflect.get(target, key, receiver)
//   },
// }

// declare const RefSymbol: unique symbol
// export interface Ref<T = any> {
//   value: T
//   [RefSymbol]: true
// }
// export type UnwrapNestedRefs<T> = T extends Ref ? T : UnwrapRef<T>
// export type UnwrapRef<T> = T extends object
//   ? {
//       [P in keyof T]: P extends symbol ? T[P] : UnwrapRef<T[P]>
//     }
//   : T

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

  // const targetType = getTargetType(target)
  // if (targetType === TargetType.INVALID) {
  //   return target
  // }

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
