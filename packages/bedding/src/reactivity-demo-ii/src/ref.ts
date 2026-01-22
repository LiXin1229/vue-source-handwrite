import { DirtyLevels } from './constants'
import { createDep, Dep, trackEffect, triggerEffects } from './dep'
import { activeEffect } from './effect'
import { toReactive } from './reactive'

export function ref<T>(value: T): any
export function ref(value?: unknown) {
  return createRef(value)
}

const createRef = (value: any) => {
  return new RefImpl(value)
}

export class RefImpl<T> {
  public readonly __v_isRef = true
  private _value: T // 存储当前 ref 的响应式值
  private _rawValue: T //  ref 的原始值
  public dep?: Dep = undefined // 存储该 ref 的依赖集合（Dep）

  constructor(value: T) {
    this._rawValue = value
    this._value = toReactive(value)
  }

  get value() {
    trackRefValue(this)
    // console.log(this)
    return this._value
  }

  set value(newVal: T) {
    if (newVal !== this._rawValue) {
      this._rawValue = newVal
      this._value = newVal

      triggerRefValue(this)
    }
  }
}

type RefBase<T> = {
  dep?: Dep
  value: T
}

const trackRefValue = (ref: RefBase<any>) => {
  if (activeEffect !== undefined) {
    trackEffect((ref.dep ??= createDep('dep[ref]', () => (ref.dep = undefined))), activeEffect)
  }
}

const triggerRefValue = (ref: RefBase<any>) => {
  const dep = ref.dep
  if (dep) {
    triggerEffects(dep, DirtyLevels.Dirty)
  }
}
