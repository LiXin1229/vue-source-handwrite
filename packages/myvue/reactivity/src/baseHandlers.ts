import { ReactiveFlags } from './constants'
import { activeEffect } from './effect'
import { track, trigger } from './dep'
import { reactive, Target } from './reactive'
import { isObject } from '@myvue/shared'

class BaseReactiveHandler implements ProxyHandler<Target> {
  get(target: Target, key: string | symbol, receiver: any) {
    if (key === ReactiveFlags.IS_REACTIVE) {
      // 用于判断 target 是否是 reactive 对象
      return true
    }

    const res = Reflect.get(target, key, receiver)
    console.log(`[reactive] get(${key.toString()}) => ${res}`)
    // console.log('[effect] activeEffect: ', activeEffect?.fn.name)

    // 收集依赖
    if (activeEffect) {
      track(target, key)
    }

    // 递归实现深度 reactive
    if (isObject(res)) {
      return reactive(res)
    }

    return res
  }
}

class MutableReactiveHandler extends BaseReactiveHandler {
  set(target: Target, key: string | symbol, value: any, receiver: Target) {
    const oldVal = target[key]
    const res = Reflect.set(target, key, value, receiver)

    // 设置新值触发更新
    if (value !== oldVal) {
      trigger(target, key, value, target[key])
    }
    return res
  }
}

export const mutableHandlers = new MutableReactiveHandler()
