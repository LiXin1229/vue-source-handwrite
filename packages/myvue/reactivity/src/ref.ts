import { createDep, Dep, trackEffect, triggerEffects } from './dep'
import { activeEffect } from './effect'
import { toReactive } from './reactive'

export function ref<T>(value: T): any
export function ref(value?: unknown) {
  return createRef(value)
}

function createRef(rawValue: unknown) {
  return new RefImpl(rawValue)
}

class RefImpl<T> {
  public readonly __v_isRef = true
  private _value: T // 存储当前 ref 的响应式值
  private _rawValue: T //  ref 的原始值
  public dep?: Dep = undefined // 存储该 ref 的依赖集合（Dep）

  constructor(value: T) {
    this._rawValue = value
    this._value = toReactive(value)
  }

  get value() {
    // 收集依赖
    trackRefValue(this)

    return this._value
  }

  set value(newVal) {
    if (newVal !== this._rawValue) {
      this._rawValue = newVal
      this._value = newVal

      // 触发依赖
      triggerRefValue(this)
    }
  }
}

type RefBase<T> = {
  dep?: Dep
  value: T
}

// 收集依赖
export function trackRefValue(ref: RefBase<any>) {
  if (activeEffect) {
    trackEffect(activeEffect, (ref.dep ??= createDep(() => (ref.dep = undefined), 'refDep'))) // ref 下没有依赖才创建新依赖
  }
}

// 触发依赖
export function triggerRefValue(ref: RefBase<any>) {
  const dep = ref.dep

  if (dep) {
    triggerEffects(dep)
  }
}
