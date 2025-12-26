import { activeEffect, effect, ReactiveEffect } from './effect'
import { Target } from './reactive'

// WeakMap: {
//   data1: {
//     count: { effect1, effect2, ... },
//     name: { effect1, ... }
//   },
//   data2: {
//     id: { effect1 }
//   }
// }

// 依赖 (包含该依赖的回调函数 Map)
export type Dep = Map<ReactiveEffect, number> & {
  cleanup(): void // 用于存放清理该 Dep 的回调函数
  depName: string | symbol // Dep 名称
}
export type KeyToDepMap = Map<string | symbol, Dep>

export const targetMap = new WeakMap<Target, KeyToDepMap>()

// 创建依赖
export const createDep = (cleanup: () => void, depName: string | symbol): Dep => {
  const dep = new Map() as Dep
  dep.cleanup = cleanup
  dep.depName = depName
  return dep
}

// 收集依赖
export function track(target: Target, key: string | symbol) {
  let depsMap = targetMap.get(target)

  if (!depsMap) {
    targetMap.set(target, (depsMap = new Map())) // depsMap: { count: deps, name: deps }
  }

  let dep = depsMap.get(key)

  if (!dep) {
    depsMap.set(key, (dep = createDep(() => {}, key))) // deps: { effect1, effect2 }
  }

  trackEffect(activeEffect, dep)
}

// 设置 targetMap 对应 depsMap 依赖的回调
export function trackEffect(effect: ReactiveEffect, dep: Dep) {
  dep.set(effect, effect._trackId)

  // ReactiveEffect 中也记录关联它的依赖
  effect.deps[effect._depsLength++] = dep
}

// 触发依赖
export function trigger(target: Target, key: string | symbol, newVal: any, oldVal: any) {
  const depsMap = targetMap.get(target)

  if (depsMap) {
    const dep = depsMap.get(key)

    if (dep) {
      triggerEffects(dep, newVal)
    }
  }
}

// 触发依赖的副作用函数
export function triggerEffects(dep: Dep, value: any) {
  for (const effect of dep.keys()) {
    console.log(
      `triggerEffects: 所属依赖[${dep.depName.toString()}] effect名称[${
        effect.fn.name || '箭头函数'
      }]`
    )
    effect.fn(value)
  }
}
