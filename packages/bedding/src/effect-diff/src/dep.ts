import { activeEffect, ReactiveEffect } from './effect'

export type Dep = Map<ReactiveEffect, number> & { cleanup(): void }
export type DepsMap = Map<string | symbol, Dep>
export type TargetMap = WeakMap<object, DepsMap>

export const targetMap: TargetMap = new WeakMap()

export const track = (target: object, key: string | symbol) => {
  let depsMap = targetMap.get(target)
  if (!depsMap) {
    targetMap.set(target, (depsMap = new Map()))
  }

  let dep = depsMap.get(key)
  if (!dep) {
    depsMap.set(key, (dep = createDep(() => depsMap.delete(key))))
  }

  trackEffect(dep, activeEffect)
}

export const createDep = (cleanup: () => void) => {
  const dep = new Map() as Dep
  dep.cleanup = cleanup
  return dep
}

export const trackEffect = (dep: Dep, effect: ReactiveEffect) => {
  const oldDep = effect.deps[effect._depsLength]

  if (oldDep !== dep) {
    if (oldDep !== undefined) {
      // 清除旧依赖
      cleanupDepEffect(oldDep, effect)
    }
    effect.deps[effect._depsLength++] = dep
  } else {
    effect._depsLength++
  }

  dep.set(effect, effect._trackId)
}

export const cleanupDepEffect = (dep: Dep, effect: ReactiveEffect) => {
  const currTrackId = effect._trackId

  // trackId 与 effect._trackId 相等说明是这轮添加的依赖，不应该清除
  if (dep.get(effect) !== undefined && dep.get(effect) !== currTrackId) {
    dep.delete(effect)
    if (dep.size <= 0) dep.cleanup()
  }
}

export const trigger = (target: object, key: string | symbol) => {
  const depsMap = targetMap.get(target)
  if (depsMap) {
    const dep = depsMap.get(key)
    if (dep) triggerEffects(dep)
  }
}

export const triggerEffects = (dep: Dep) => {
  for (const effect of dep.keys()) {
    effect.run()
  }
}
