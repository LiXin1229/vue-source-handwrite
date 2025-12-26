import { isObject } from 'myvue'

type CallBack = () => any

export class Dep<T> {
  constructor(private _value: T, private effects: Set<CallBack> = new Set()) {}

  get value() {
    return this._value
  }

  set value(val: T) {
    this._value = val
  }

  depend() {
    if (activeEffect) {
      this.effects.add(activeEffect)
    }
  }

  notice() {
    this.effects.forEach((fn) => fn())
  }
}

export const dep = new Dep(10)
export let activeEffect: CallBack | undefined

export const effectWatch = (fn: CallBack) => {
  fn()
  activeEffect = fn
  dep.depend()
  activeEffect = undefined
}

export enum ReactiveFlags {
  IS_REACTIVE = '__v_isReactive',
}

// 响应式的 “对象” 的类型
export interface Target {
  [ReactiveFlags.IS_REACTIVE]?: boolean // 用于判断是否已经被 reactive 包裹
}

export const reactiveMap = new WeakMap<Target, any>()

export const reactive = (target: object) => {
  return createReactiveObject(target, mutableHandlers)
}

function createReactiveObject(target: Target, baseHandler: ProxyHandler<Target>) {
  if (!isObject(target)) {
    console.log('reactive 传入的不是 object')
  }

  // 判断该 target 是否是 reactive 对象 (通过 get target的[IS_REACTIVE]属性判断)
  if (target[ReactiveFlags.IS_REACTIVE]) return target

  // 判断该 target 是否已经被 reactive 包装 (通过 reactiveMap 判断)
  const existingProxy = reactiveMap.get(target)
  if (existingProxy) return existingProxy

  const proxy = new Proxy(target, baseHandler)
  reactiveMap.set(target, proxy)

  return proxy
}

class BaseReactiveHandler implements ProxyHandler<Target> {
  get(target: Target, key: string | symbol, receiver: Target) {
    if (key === ReactiveFlags.IS_REACTIVE) {
      // 用于判断 target 是否是 reactive 对象
      return true
    }

    const res = Reflect.get(target, key, receiver)
    console.log(`[reactive] get(${key.toString()}) => ${res}`)

    // 依赖收集
    track(target, key)

    return res
  }

  set(target: Target, key: string | symbol, value: any, receiver: Target) {
    const res = Reflect.set(target, key, value, receiver)

    // 触发更新
    trigger(target, key)

    return res
  }
}

const mutableHandlers = new BaseReactiveHandler()

const targetMap = new WeakMap<
  object, // 响应式对象（target）
  Map<
    string | symbol, // 属性 key（如 'count'）
    Set<CallBack> // 依赖该属性的所有 effect（即订阅者）
  >
>()

export const track = (target: Target, key: string | symbol) => {}

export const trigger = (target: Target, key: string | symbol) => {}

export const main = () => {
  effectWatch(() => {
    console.log('dep.value: ', dep.value)
  })

  // dep.value = 20
  // dep.notice()
}
