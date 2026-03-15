export type ReactiveEffectOptions = {
  scheduler?: () => void
  lazy?: boolean
}

export function effect<T>(fn: () => T, options?: ReactiveEffectOptions) {
  const _effect = new ReactiveEffect(fn, () => {
    _effect.run() // 默认 scheduler 为同步执行 run 方法
  })
  if (options) {
    Object.assign(_effect, options)
  }
  if (!options || !options.lazy) {
    _effect.run()
  }
  // _effect.run()
  const runner = _effect.run.bind(_effect)
  return runner
}

// 记录正在执行的 effect
export let activeEffect: ReactiveEffect | undefined

export class ReactiveEffect<T = any> {
  deps: Dep[] = []
  depsLength = 0
  trackId = 0 // 记录该 effect 执行次数, 收集依赖时避免重复收集
  runnings = 0
  dirty = true

  constructor(
    public fn: () => T,
    public scheduler?: () => void
  ) {}

  run() {
    this.dirty = false
    let lastEffect = activeEffect
    try {
      activeEffect = this
      preCleanupEffect(this)
      this.runnings++
      return this.fn()
    } finally {
      postCleanupEffect(this)
      activeEffect = lastEffect
      this.runnings--
    }
  }
}

function preCleanupEffect(effect: ReactiveEffect) {
  effect.trackId++
  effect.depsLength = 0
}

function postCleanupEffect(effect: ReactiveEffect) {
  if (effect.deps.length > effect.depsLength) {
    for (let i = effect.depsLength; i < effect.deps.length; i++) {
      cleanupDepEffect(effect.deps[i], effect)
    }
    effect.deps.length = effect.depsLength
  }
}

export type Dep = Map<ReactiveEffect, number> & { cleanup(): void }
export type DepsMap = Map<string | symbol, Dep>
export const targetMap = new WeakMap<object, DepsMap>()

export function track(target: object, key: string | symbol) {
  if (activeEffect) {
    let depsMap = targetMap.get(target)
    if (depsMap === undefined) {
      targetMap.set(target, (depsMap = new Map()))
    }
    let dep = depsMap.get(key)
    if (dep === undefined) {
      depsMap.set(key, (dep = createDep(() => depsMap.delete(key))))
    }

    trackEffect(activeEffect, dep)
  }
}

// 收集依赖
export function trackEffect(effect: ReactiveEffect, dep: Dep) {
  if (dep.get(effect) !== effect.trackId) {
    dep.set(effect, effect.trackId)

    // 获取上一次 effect 执行后的依赖, 进行比较, 清理这次 effect 执行后不再依赖的 dep
    const oldDep = effect.deps[effect.depsLength]
    if (oldDep !== dep) {
      if (oldDep) {
        cleanupDepEffect(oldDep, effect)
      }
      effect.deps[effect.depsLength++] = dep
    } else {
      effect.depsLength++
    }
  }
}

export function trigger(target: object, key: string | symbol) {
  const depsMap = targetMap.get(target)
  if (depsMap) {
    const dep = depsMap.get(key)
    if (dep) {
      triggerEffects(dep)
    }
  }
}

// 触发依赖
export function triggerEffects(dep: Dep) {
  const effects = dep.keys()
  for (const effect of effects) {
    if (effect.dirty === false) {
      effect.dirty = true
    }

    if (effect.scheduler) {
      if (effect.runnings === 0) {
        effect.scheduler()
      }
    }
  }
}

export function createDep(cleanup: () => void) {
  const dep = new Map() as Dep
  dep.cleanup = cleanup
  return dep
}

// 清理依赖
function cleanupDepEffect(dep: Dep, effect: ReactiveEffect) {
  const trackId = dep.get(effect)
  if (trackId !== undefined && effect.trackId !== trackId) {
    dep.delete(effect)
    if (dep.size === 0) {
      dep.cleanup()
    }
  }
}
