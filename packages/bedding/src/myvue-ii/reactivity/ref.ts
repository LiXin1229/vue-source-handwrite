import { activeEffect, createDep, Dep, trackEffect, triggerEffects } from './effect'
import { toReactive } from './reactive'

export type Ref<T> = {
  value: T
}

export function ref<T>(value: T): Ref<T>
export function ref<T = any>(): Ref<T>
export function ref<T>(value?: T) {
  if (isRef(value)) {
    // 如果已经是 ref，直接返回
    return value
  }
  return new RefImpl(value)
}

export class RefImpl<T> {
  readonly __v_isRef = true // 标识这是一个 ref
  _rawValue: T // 存储原始值（用于比较是否变化）
  _value: T // 存储响应式值（如果是对象，会被 reactive 包裹）
  dep?: Dep = undefined // 依赖（effect 集合）

  constructor(value: T) {
    this._rawValue = value
    this._value = toReactive(value)
  }

  get value() {
    // 收集依赖
    trackRefValue(this)
    return this._value
  }

  set value(newValue: T) {
    // 触发依赖
    if (newValue !== this._rawValue) {
      this._rawValue = newValue
      this._value = toReactive(newValue)
      triggerRefValue(this)
    }
  }
}

type RefBase<T> = {
  dep?: Dep
  value: T
}

// 收集 ref 为依赖
export function trackRefValue<T>(ref: RefBase<T>) {
  const effect = activeEffect
  if (effect) {
    ref.dep ??= createDep(() => (ref.dep = undefined)) // ref 没有 dep 属性时才创建 dep
    trackEffect(effect, ref.dep)
  }
}

// 触发 ref 的依赖
export function triggerRefValue<T>(ref: RefBase<T>) {
  const dep = ref.dep
  if (dep) {
    triggerEffects(dep)
  }
}

export function isRef<T>(r: RefImpl<T> | unknown): r is RefImpl<T>
export function isRef(r: any): r is RefImpl<any> {
  return !!(r && r.__v_isRef === true)
}
