import { isObject } from '@myvue/shared'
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
    const oldValue = target[key]

    const result = Reflect.set(target, key, newValue, receiver)

    if (newValue !== oldValue) {
      trigger(target, key)
    }

    return result
  }
}

export const baseHandler = new BaseHandler()
