import { ReactiveFlags } from './constants'
import { Target } from './reactive'

class BaseReactiveHandler implements ProxyHandler<Target> {
  get(target: Target, key: string | symbol, receiver: any) {
    if (key === ReactiveFlags.IS_REACTIVE) {
      // 用于判断 target 是否是 reactive 对象
      return true
    }

    const res = Reflect.get(target, key, receiver)
    console.log(`[reactive] get(${key.toString()}) => ${res}`)

    return res
  }
}

class MutableReactiveHandler extends BaseReactiveHandler {}

export const mutableHandlers = new MutableReactiveHandler()
