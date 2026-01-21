import { DirtyLevels } from './constants'
import { createDep, Dep, trackEffect, triggerEffects } from './dep'
import { activeEffect } from './effect'
import { toReactive } from './reactive'

export type Ref<T = any> = { value: T }

export function ref<T>(value: T): Ref<T>
export function ref<T = any>(): Ref<T | undefined>
export function ref(value?: unknown) {
  return createRef(value)
}

function createRef(rawValue: unknown) {
  return new RefImpl(rawValue)
}

class RefImpl<T> {
  readonly __v_isRef = true
  _value: T // 存储当前 ref 的响应式值
  _rawValue: T //  ref 的原始值
  dep?: Dep = undefined // 存储该 ref 的依赖集合（Dep）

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
  _rawValue?: T
}

// 收集依赖
export function trackRefValue(ref: RefBase<any>) {
  if (activeEffect) {
    trackEffect(
      activeEffect,
      (ref.dep ??= createDep(() => (ref.dep = undefined), ref._rawValue ?? 'undefined'))
    ) // ref 下没有依赖才创建新依赖
  }
}

// 触发依赖
export function triggerRefValue(ref: RefBase<any>, dirtyLevel: DirtyLevels = DirtyLevels.Dirty) {
  const dep = ref.dep

  if (dep) {
    triggerEffects(dep, dirtyLevel)
  }
}

// 没有类型守卫（type guard）能力：调用 isRef(x) 后，TS 不知道 x 是 Ref<T>，无法缩小类型
// export const isRef = (ref: unknown) => {
//   return !!(ref as RefImpl<any>).__v_isRef
// }
export function isRef<T>(r: Ref<T> | unknown): r is Ref<T> // 类型谓词：自动将 x 的类型收窄为 Ref<T>
export function isRef(r: any): r is Ref {
  // 如果这个函数返回 true，那么参数 r 的类型就是 Ref<T>
  return !!(r && r.__v_isRef === true)
}

// 将 reactive 对象的某个属性值解包为 ref
export function toRef<T extends object, K extends keyof T>(object: T, key: K): Ref<T[K]>
export function toRef<T extends object, K extends keyof T>(reactiveObj: T, key: K) {
  if (isRef(reactiveObj[key])) {
    reactiveObj[key].value
    return reactiveObj[key]
  } else {
    return new ObjectRefImpl(reactiveObj, key)
  }
}

class ObjectRefImpl<T extends object, K extends keyof T> {
  readonly __v_isRef = true

  constructor(
    private _reactiveObj: T,
    private _key: K
  ) {}

  get value() {
    return this._reactiveObj[this._key]
  }

  set value(value) {
    this._reactiveObj[this._key] = value
  }
}

export function toRefs<T extends object>(reactiveObj: T) {
  const reft: Record<string, any> = {}
  for (const key in reactiveObj) {
    reft[key] = toRef(reactiveObj, key)
  }
  return reft
}

export function proxyRefs(target: any) {
  return new Proxy(target, shallowUnwrapHandlers)
}

const shallowUnwrapHandlers: ProxyHandler<any> = {
  get: (target, key, receiver) => {
    const ref = Reflect.get(target, key, receiver)
    return isRef(ref) ? ref.value : ref
  },
  set(target, key, newValue, receiver) {
    const oldValue = target[key]
    if (isRef(oldValue)) {
      oldValue.value = newValue
      return true
    } else {
      return Reflect.set(target, key, newValue, receiver)
    }
  },
}
