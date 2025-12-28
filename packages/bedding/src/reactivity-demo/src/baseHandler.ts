import { track, trigger } from './dep'
import { Target } from './reactive'

export class BaseHandler implements ProxyHandler<any> {
  get(target: Target, key: string | symbol, receiver: Target) {
    if (key === '__v_isReactive') return true // 判断是否被代理

    const res = Reflect.get(target, key, receiver)
    console.log(`[BaseHandler] get(${key.toString()}) => ${res}`)

    // 收集依赖
    track(target, key)

    return res
  }

  set(target: Target, key: string | symbol, newVal: any, receiver: Target) {
    const oldVal = target[key]

    const res = Reflect.set(target, key, newVal, receiver)

    if (newVal !== oldVal) {
      console.log(`[BaseHandler] set: ${key.toString()} -> ${newVal}`)

      // 触发依赖
      trigger(target, key)
    }

    return res
  }
}

export const baseHandler = new BaseHandler()
