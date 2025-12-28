import { ReactiveEffect, activeEffect } from './effect'
import { Target } from './reactive'

// targetMap: {
//   target1: {
//     name: { effect1 => 1, effect2 => 1, ... },
//     count: { effect1 => 3 }
//   },
//   target2: {
//     flag: { effect1 => 1 }
//   }
// }

export type Dep = Map<ReactiveEffect, number> & { cleanup(): void; depName: string | symbol } // 依赖 : Map<副作用函数, effect 计数器>
export type keytoDepsMap = Map<string | symbol, Dep> // 记录 target 所有依赖

export const targetMap = new WeakMap<Target, keytoDepsMap>()

// 创建依赖
export const createDep = (cleanup: () => void, depName: string | symbol) => {
  const dep = new Map() as Dep
  dep.cleanup = cleanup
  dep.depName = depName
  return dep
}

export const track = (target: Target, key: string | symbol) => {
  let depsMap = targetMap.get(target)

  if (!depsMap) {
    targetMap.set(target, (depsMap = new Map()))
  }

  let dep = depsMap.get(key)

  if (!dep) {
    depsMap.set(key, (dep = createDep(() => depsMap.delete(key), key)))
  }

  trackEffect(activeEffect, dep)
}

export const trackEffect = (effect: ReactiveEffect, dep: Dep) => {
  if (dep.get(effect) === effect._trackId) return

  const oldDep = effect.deps[effect._depsLength]
  // console.log(`[trackEffect] oldDep:`, oldDep)

  if (oldDep !== dep) {
    if (oldDep) {
      // 清理 targetMap 对应 dep 上的旧依赖
      cleanupDepEffect(oldDep, effect)
    }
    effect.deps[effect._depsLength++] = dep
  } else {
    effect._depsLength++
  }

  dep.set(effect, effect._trackId)
}

export const trigger = (target: Target, key: string | symbol) => {
  const depsMap = targetMap.get(target)

  if (depsMap) {
    const dep = depsMap.get(key)

    if (dep) {
      triggerEffects(dep)
    }
  }
}

export const triggerEffects = (dep: Dep) => {
  for (const effect of dep.keys()) {
    if (effect._runnings === 0) {
      // effect 嵌套执行层数为 0 才触发 scheduler
      effect.scheduler()
    }
  }
}

export const cleanupDepEffect = (dep: Dep, effect: ReactiveEffect) => {
  const trackId = dep.get(effect)
  if (trackId === undefined || trackId === effect._trackId) return // trackId 与 effect._trackId 相等说明是这轮添加的依赖，不应该清除

  dep.delete(effect)
  if (dep.size === 0) {
    // 该依赖已经没有关联的 effect 了，则清理 targetMap 的该 target 对应的 DepsMap 下的 dep 集合 (depsMap.delete(key))
    dep.cleanup()
  }
}
