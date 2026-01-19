import { track, trigger } from './dep'

export function reactive(target: object) {
  return new Proxy(target, new Handler())
}

class Handler implements ProxyHandler<any> {
  get(target: any, key: string | symbol, receiver: any) {
    const res = Reflect.get(target, key, receiver)
    track(target, key)
    return res
  }

  set(target: any, key: string | symbol, newValue: any, receiver: any) {
    const oldValue = target[key]
    const res = Reflect.set(target, key, newValue, receiver)

    if (newValue !== oldValue) {
      trigger(target, key)
    }

    return res
  }
}
