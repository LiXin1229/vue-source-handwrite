import { isFunction } from '@myvue/shared'
import { Dep, ReactiveEffect } from './effect'
import { trackRefValue, triggerRefValue } from './ref'

export type ComputedGetter<T> = (oldValue?: T) => T
export type ComputedSetter<T> = (newValue: T) => void
export interface WritableComputedOptions<T> {
  get: ComputedGetter<T>
  set: ComputedSetter<T>
}

export interface ComputedRef<T> {
  readonly value: T
}
export interface WritableComputedRef<T> {
  value: T
}

// 传入的是函数 → 返回 ComputedRef<T>
export function computed<T>(getter: ComputedGetter<T>): ComputedRef<T>
// 传入的是 { get, set } 对象 → 返回 WritableComputedRef<T>
export function computed<T>(options: WritableComputedOptions<T>): WritableComputedRef<T>
export function computed<T>(getterOrOptions: ComputedGetter<T> | WritableComputedOptions<T>) {
  let getter: ComputedGetter<T>
  let setter: ComputedSetter<T>

  // 判断传入参数是函数还是对象
  const onlyGetter = isFunction(getterOrOptions)
  if (onlyGetter) {
    getter = getterOrOptions
    setter = () => console.warn('Write operation failed: computed value is readonly')
  } else {
    getter = getterOrOptions.get
    setter = getterOrOptions.set
  }

  return new ComputedRefImpl(getter, setter)
}

class ComputedRefImpl<T> {
  readonly __v_isRef = true // 标识这是一个 ref
  _value!: T // 缓存计算结果
  effect: ReactiveEffect<T> // 该 effect 不立即执行，只有在 .value 被访问且 dirty 为 true 时才运行
  getter: ComputedGetter<T> // 传入的 getter 函数，用于获取计算结果
  setter: ComputedSetter<T> // 传入的 setter 函数
  dep?: Dep = undefined // 依赖（effect 集合）

  constructor(getter: ComputedGetter<T>, setter: ComputedSetter<T>) {
    this.getter = getter
    this.setter = setter
    this.effect = new ReactiveEffect(
      () => getter(), // effect 的 fn，run() 时会调用 fn
      () => triggerRefValue(this) // 触发当前 ComputedRef 的依赖
    )
  }

  get value() {
    if (this.effect.dirty) {
      this._value = this.effect.run() // 获取最新值
      trackRefValue(this) // 将当前正在运行的 effect 收集为该 ComputedRef 的依赖
    }
    return this._value
  }

  set value(newValue: T) {
    this.setter(newValue)
  }
}
