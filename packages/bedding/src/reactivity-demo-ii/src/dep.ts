import { DirtyLevels } from './constants'
import { activeEffect, ReactiveEffect } from './effect'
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

export type Dep = Map<ReactiveEffect, number> & {
  depName: string
  cleanup(): void
}

export const createDep = (depName: string, cleanup: () => void) => {
  const dep = new Map() as Dep
  dep.depName = `dep[${depName.toString()}]`
  dep.cleanup = cleanup
  return dep
}

type DepsMap = Map<string | symbol, Dep>
export type TargetMap = WeakMap<Target, DepsMap>

export const targetMap: TargetMap = new WeakMap()

export const track = (target: Target, key: string | symbol) => {
  if (activeEffect !== undefined) {
    let depsMap = targetMap.get(target)
    if (!depsMap) {
      targetMap.set(target, (depsMap = new Map()))
    }

    let dep = depsMap.get(key)
    if (!dep) {
      depsMap.set(key, (dep = createDep(key.toString(), () => depsMap.delete(key))))
    }

    trackEffect(dep, activeEffect)
  }
}

export const trackEffect = (dep: Dep, effect: ReactiveEffect) => {
  if (dep.get(effect) !== effect._trackId) {
    const oldDep = effect.deps[effect._depsLength]

    if (oldDep !== dep) {
      // 上一轮被收集的依赖，这轮没有被收集
      if (oldDep) cleanupDepEffect(oldDep, effect)
      effect.deps[effect._depsLength++] = dep
    } else {
      // 上次被收集 这次也需要收集，不需要再次添加到effect的deps中
      effect._depsLength++
    }

    dep.set(effect, effect._trackId)
  }
}

export const trigger = (target: Target, key: string | symbol) => {
  const depsMap = targetMap.get(target)
  if (depsMap) {
    const deps = depsMap.get(key)
    if (deps) triggerEffects(deps, DirtyLevels.Dirty)
  }
}

export const triggerEffects = (deps: Dep, dirtyLevel: DirtyLevels) => {
  for (const effect of deps.keys()) {
    if (effect._dirtyLevel < dirtyLevel) {
      // "不脏" 改为 "脏"
      effect._dirtyLevel = dirtyLevel
    }

    if (effect._runnings === 0) {
      effect.scheduler()
    }
  }
}

export const cleanupDepEffect = (dep: Dep, effect: ReactiveEffect) => {
  const trackId = effect._trackId // 当前 effect 触发轮次的 trackId
  if (trackId === dep.get(effect)) return

  dep.delete(effect)
  if (dep.size <= 0) dep.cleanup()
}
