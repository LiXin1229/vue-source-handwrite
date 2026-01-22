import { ReactiveEffect } from '@bedding/reactivity-demo-ii'
import { isFunction } from '@myvue/shared'
import { trackRefValue, triggerRefValue } from './ref'

type ComputedGetter<T> = () => T
type ComputedSetter<T> = (newValue: T) => void
type ComputedOptions<T> = {
  get: ComputedGetter<T>
  set: ComputedSetter<T>
}
export type Computed<T> = {
  value: T
}

export class ComputedImpl<T> {
  private _value!: T
  private effect: ReactiveEffect<T>

  constructor(
    private getter: ComputedGetter<T>,
    private setter: ComputedSetter<T>
  ) {
    this.effect = new ReactiveEffect(
      () => this.getter(),
      () => triggerRefValue(this)
    )
  }

  get value() {
    if (this.effect.dirty) {
      this._value = this.effect.run()
      trackRefValue(this)
    }
    return this._value
  }

  set value(newValue) {
    this.setter(newValue)
  }
}

export function computed<T>(getterOrOptions: ComputedGetter<T> | ComputedOptions<T>): Computed<T> {
  let getter: ComputedGetter<T>
  let setter: ComputedSetter<T>
  if (isFunction(getterOrOptions)) {
    getter = getterOrOptions
    setter = () => {}
  } else {
    getter = getterOrOptions.get
    setter = getterOrOptions.set
  }
  return new ComputedImpl(getter, setter)
}
