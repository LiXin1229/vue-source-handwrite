import { ReactiveFlags } from './constants'
import { track, trigger } from './dep'
import { reactive, Target } from './reactive'
import { isObject, hasOwn, isSymbol } from '../../shared/src'

class BaseReactiveHandler implements ProxyHandler<Target> {
  get(target: Target, key: string | symbol, receiver: any) {
    if (key === ReactiveFlags.IS_REACTIVE) {
      // 用于判断 target 是否是 reactive 对象
      return true
    }

    const res = Reflect.get(target, key, receiver)
    // console.log(`[reactive] get(${key.toString()}) => ${res}`)
    // console.log('[effect] activeEffect: ', activeEffect?.fn.name)

    // 收集依赖
    track(target, key)

    // 递归实现深度 reactive
    if (isObject(res)) {
      return reactive(res)
    }

    return res
  }
}

class MutableReactiveHandler extends BaseReactiveHandler {
  set(target: Target, key: string | symbol, value: any, receiver: Target) {
    const oldVal = (target as any)[key]
    const res = Reflect.set(target, key, value, receiver)

    // 设置新值触发更新
    if (value !== oldVal) {
      trigger(target, key, value, (target as any)[key])
    }
    return res
  }

  // 对响应式对象的属性使用 delete 会触发依赖
  deleteProperty(target: Target, key: string | symbol) {
    const hadKey = hasOwn(target, key)
    const result = Reflect.deleteProperty(target, key)
    if (result && hadKey) trigger(target, key, undefined, (target as any)[key])
    return result
  }

  // 对响应式对象使用 in 会收集依赖
  has(target: object, key: string | symbol) {
    const result = Reflect.has(target, key)
    if (!isSymbol(key)) track(target, key)
    return result
  }
}

export const mutableHandlers = new MutableReactiveHandler()
