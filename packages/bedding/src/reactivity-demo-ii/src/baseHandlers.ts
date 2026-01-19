import { isObject, hasOwn, isSymbol } from '@myvue/shared'
import { track, trigger } from './dep'
import { reactive, Target } from './reactive'

class BaseHandler implements ProxyHandler<Target> {
  get(target: Target, key: string | symbol, receiver: object) {
    if (key === '__v_isReactive') return true

    const result = Reflect.get(target, key, receiver)

    // 收集依赖
    track(target, key)

    if (isObject(result)) {
      return reactive(result)
    }

    return result
  }

  set(target: Target, key: string | symbol, newValue: any, receiver: object) {
    const oldValue = (target as any)[key]

    const result = Reflect.set(target, key, newValue, receiver)

    if (newValue !== oldValue) {
      trigger(target, key)
    }

    return result
  }

  // 对响应式对象的属性使用 delete 会触发依赖
  deleteProperty(target: Target, key: string | symbol) {
    const hadKey = hasOwn(target, key)
    const result = Reflect.deleteProperty(target, key)
    if (result && hadKey) trigger(target, key)
    return result
  }

  // 对响应式对象使用 in 会收集依赖
  has(target: object, key: string | symbol) {
    const result = Reflect.has(target, key)
    if (!isSymbol(key)) track(target, key)
    return result
  }
}

export const baseHandler = new BaseHandler()
