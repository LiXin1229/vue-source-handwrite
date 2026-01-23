import { isFunction } from '@myvue/shared'
import { trackRefValue, triggerRefValue } from './ref'
import { ReactiveEffect } from './effect'
import { Dep } from './dep'

export type ComputedRef<T = any> = { value: T }
type ComputedGetter<T> = (oldValue?: T) => T
type ComputedSetter<T> = (newValue: T) => void
type ComputedOptions<T> = {
  get: ComputedGetter<T>
  set: ComputedSetter<T>
}

class ComputedRefImpl<T> {
  readonly __v_isRef = true

  dep?: Dep = undefined
  _value!: T
  effect: ReactiveEffect

  constructor(
    private getter: ComputedGetter<T>,
    private setter: ComputedSetter<T>
  ) {
    this.effect = new ReactiveEffect(
      () => getter(),
      () => triggerRefValue(this) // 实现 effect 中使用 computed 的关键
    )
  }

  get value() {
    // 当 effect 为 “脏” 时才会调用一次 effect.run() 给 _value 赋值
    if (this.effect.dirty) {
      this._value = this.effect.run()

      // 实现 effect 中使用 computed 的关键：需要将本身收集为依赖（在单独使用的 computed 中并不需要 trackRefValue(this)）
      trackRefValue(this)
    }

    return this._value
  }

  set value(newValue: T) {
    this.setter(newValue)
  }
}

export function computed<T>(options: ComputedOptions<T>): ComputedRef<T>
export function computed<T>(getter: ComputedGetter<T>): ComputedRef<T>
export function computed<T>(getterOrOptions: any): ComputedRef<T> {
  let getter: ComputedGetter<T>
  let setter: ComputedSetter<T>

  if (isFunction(getterOrOptions)) {
    getter = getterOrOptions
    setter = () => {}
  } else {
    getter = getterOrOptions.get
    setter = getterOrOptions.set
  }

  // console.log(getter)
  // console.log(setter)

  return new ComputedRefImpl(getter, setter)
}
