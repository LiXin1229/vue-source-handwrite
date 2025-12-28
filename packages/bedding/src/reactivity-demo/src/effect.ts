import { cleanupDepEffect, Dep } from './dep'

export type EffectScheduler = (...args: any[]) => any
export type ReactiveEffectOptions = {
  scheduler: EffectScheduler
}

export function effect<T>(fn: () => T, options?: ReactiveEffectOptions) {
  const _effect = new ReactiveEffect(fn, () => {
    _effect.run()
  })

  if (options) {
    Object.assign(_effect, options)
  }

  _effect.run()

  const runner = _effect.run.bind(_effect)
  runner.effect = _effect
  return runner
}

// 关键变量: 记录正在执行的 effect
export let activeEffect: ReactiveEffect | undefined

// 副作用类
export class ReactiveEffect<T = any> {
  _trackId = 0 // 执行计数器 (每次 run 都自增)
  _depsLength = 0 // 关联的 deps 数组长度
  _runnings = 0 // effect 嵌套执行层数

  deps: Dep[] = []

  constructor(public fn: () => T, public scheduler: EffectScheduler) {}

  run() {
    let lastEffect = activeEffect
    try {
      activeEffect = this
      preCleanEffect(this)
      this._runnings++

      console.log('[ReactiveEffect] 开始执行 fn', activeEffect.fn.name)
      return this.fn()
    } finally {
      console.log('[ReactiveEffect] 结束执行 fn', activeEffect.fn.name)

      postCleanEffect(this)
      this._runnings--
      activeEffect = lastEffect
    }
  }
}

export const preCleanEffect = (effect: ReactiveEffect) => {
  effect._trackId++
  effect._depsLength = 0
}

export const postCleanEffect = (effect: ReactiveEffect) => {
  if (effect._depsLength < effect.deps.length) {
    for (let i = effect._depsLength; i < effect.deps.length; i++) {
      cleanupDepEffect(effect.deps[i], effect)
    }
    effect.deps.length = effect._depsLength
  }
}
