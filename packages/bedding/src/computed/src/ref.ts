import {
  activeEffect,
  createDep,
  Dep,
  toReactive,
  trackEffect,
  triggerEffects,
} from '@bedding/reactivity-demo-ii'
import { DirtyLevels } from '../../reactivity-demo-ii/src/constants'

export type Ref<T> = { value: T }

export function ref<T>(value: T): Ref<T>
export function ref<T = any>(): Ref<T | undefined>
export function ref<T>(value?: T) {
  return new RefImpl(value)
}

export class RefImpl<T> {
  _rawValue: T // 原始值
  _value: T // 响应式值
  dep?: Dep = undefined

  constructor(value: T) {
    this._rawValue = value
    this._value = toReactive(value)
  }

  get value() {
    trackRefValue(this)
    return this._value
  }

  set value(newValue: T) {
    if (this._rawValue !== newValue) {
      this._rawValue = newValue
      this._value = newValue
      triggerRefValue(this)
    }
  }
}

type BaseRef<T> = {
  value: T
  dep?: Dep
}

export function trackRefValue<T>(ref: BaseRef<T>) {
  if (activeEffect) {
    ref.dep ??= createDep('ref', () => (ref.dep = undefined))
    trackEffect(ref.dep, activeEffect)
  }
}

export function triggerRefValue<T>(ref: BaseRef<T>) {
  const dep = ref.dep
  if (dep) {
    triggerEffects(dep, DirtyLevels.Dirty)
  }
}
