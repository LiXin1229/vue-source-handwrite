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

// 依赖 (包含该依赖的回调函数 Map)
export type Dep = Map<ReactiveEffect, number> & {
  cleanup(): void // 用于存放清理该 Dep 的回调函数
  depName: string | symbol // Dep 名称
}
export type KeyToDepMap = Map<string | symbol, Dep>
export type TargetMap = WeakMap<Target, KeyToDepMap>
export const targetMap: TargetMap = new WeakMap()

// 创建依赖
export const createDep = (cleanup: () => void, depName: string | symbol): Dep => {
  const dep = new Map() as Dep
  dep.cleanup = cleanup
  dep.depName = `dep[${depName.toString()}]`
  return dep
}

// 收集依赖
export function track(target: Target, key: string | symbol) {
  if (activeEffect !== undefined) {
    let depsMap = targetMap.get(target)

    if (!depsMap) {
      targetMap.set(target, (depsMap = new Map())) // depsMap: { count: deps, name: deps }
    }

    let dep = depsMap.get(key)

    if (!dep) {
      depsMap.set(
        key,
        (dep = createDep(() => {
          depsMap.delete(key)
        }, key))
      ) // deps: { effect1, effect2 }
    }

    trackEffect(activeEffect, dep)
  }
}

// 设置 targetMap 对应 depsMap 依赖的回调
export function trackEffect(effect: ReactiveEffect, dep: Dep) {
  // 当前 effect 的 trackId
  const currTrackId = effect._trackId

  // 如果是同一轮 effect 触发则只会收集第一次出现的依赖 （比如 state.left + state.left 只会收集第一个）
  if (currTrackId !== dep.get(effect)) {
    const oldDep = effect.deps[effect._depsLength]

    if (oldDep !== dep) {
      if (oldDep) {
        // 清理上次被收集但这次没有被收集的依赖
        cleanupDepEffect(oldDep, effect)
      }
      // ReactiveEffect 中记录关联它的依赖
      effect.deps[effect._depsLength++] = dep
    } else {
      // 上次被收集 这次也需要收集，不需要再次添加到effect的deps中
      effect._depsLength++
    }

    // 设置 effect / 更新 effect._trackId
    dep.set(effect, effect._trackId)
  }
}

// 触发依赖
export function trigger(target: Target, key: string | symbol, newVal: unknown, oldVal: unknown) {
  const depsMap = targetMap.get(target)

  if (depsMap) {
    const dep = depsMap.get(key)

    if (dep) {
      triggerEffects(dep, DirtyLevels.Dirty)
    }
  }
}

// 触发依赖的副作用函数
export function triggerEffects(dep: Dep, dirtyLevel: DirtyLevels) {
  for (const effect of dep.keys()) {
    // 如果 effect 脏值小于 dirtyLevel 则设置为 dirtyLevel
    if (effect._dirtyLevel < dirtyLevel) {
      effect._dirtyLevel = dirtyLevel
    }

    if (effect._runnings === 0) {
      // effect 回调正在执行时不再触发 trigger
      // console.log(`triggerEffects: 所属依赖[${dep.depName.toString()}] effect名称[${ effect.fn.name || '箭头函数' }]`)
      if (effect.scheduler) effect.scheduler()
    }
  }
}

// 清理 dep 对应的 effect
export function cleanupDepEffect(dep: Dep, effect: ReactiveEffect) {
  const currTrackId = effect._trackId

  // trackId 与 effect._trackId 相等说明是这轮添加的依赖，不应该清除
  if (dep.get(effect) !== undefined && dep.get(effect) !== currTrackId) {
    dep.delete(effect)
    if (dep.size === 0) {
      // 该依赖已经没有关联的 effect 了，则清理 targetMap 的该 target 对应的 DepsMap 下的 dep 集合 (depsMap.delete(key))
      dep.cleanup()
    }
  }
}
