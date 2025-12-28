import { createDep, Dep, trackEffect, triggerEffects } from './dep'
import { activeEffect } from './effect'
import { toReactive } from './reactive'

export function ref<T>(value: T): any
export function ref<T>(value: T) {
  return creatRef(value)
}

const creatRef = <T>(value: T) => {
  return new RefImpl<T>(value)
}

export class RefImpl<T> {
  private _rawVal: T // 原始值
  private _value: T // 响应式的原始值
  public dep?: Dep = undefined
  public readonly __v_isRef = true // 标记这是一个 ref 对象

  constructor(value: T) {
    this._rawVal = value
    this._value = toReactive(value)
  }

  get value() {
    // 收集依赖
    trackRefValue(this)

    return this._value
  }

  set value(newVal: T) {
    if (newVal !== this._rawVal) {
      // 触发依赖
      triggerRefValue(this)

      this._rawVal = newVal
      this._value = newVal
    }
  }
}

type RefBase<T> = {
  dep?: Dep
  value: T
}

export const trackRefValue = (ref: RefBase<any>) => {
  console.log('[trackRefValue]: ', ref.dep)
  if (activeEffect) {
    trackEffect(activeEffect, (ref.dep ??= createDep(() => (ref.dep = undefined), 'refDep')))
    ref.dep.depName = 'refDep-size-' + ref.dep.size
  }
}

export const triggerRefValue = (ref: RefBase<any>) => {
  const dep = ref.dep
  if (dep) {
    triggerEffects(dep)
  }
}
