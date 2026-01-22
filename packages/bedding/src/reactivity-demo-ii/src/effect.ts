import { DirtyLevels } from './constants'
import { cleanupDepEffect, Dep } from './dep'

type EffectScheduler = (...args: any[]) => any
type EffectRunner<T> = {
  (): T
  effect: ReactiveEffect
}

export class ReactiveEffect<T = any> {
  fn: () => T
  scheduler: EffectScheduler
  deps: Dep[] = [] // 当前 effect 所依赖的所有 Dep

  _trackId = 0 // 每次 track 阶段递增，确保 dep 只被收集一次: 用于配合 trackOpBit 优化（位运算标记），避免重复收集同一个 dep
  _depsLength = 0 // 当前 deps 数组的有效长度
  _runnings = 0 // 记录 effect 当前嵌套执行的层数（用于检测递归）
  _dirtyLevel = DirtyLevels.Dirty

  constructor(fn: () => T, scheduler?: EffectScheduler) {
    this.fn = fn
    this.scheduler = scheduler ?? (() => this.run())
  }

  run() {
    this._dirtyLevel = DirtyLevels.NotDirty // 运行 effect 更新脏值 = 0
    const lastEffect = activeEffect

    try {
      activeEffect = this
      preCleanEffect(activeEffect)
      activeEffect._runnings++
      return this.fn()
    } finally {
      postCleanEffect(activeEffect)
      activeEffect._runnings--
      activeEffect = lastEffect
    }
  }

  get dirty() {
    return this._dirtyLevel === DirtyLevels.Dirty
  }

  set dirty(d) {
    this._dirtyLevel = d ? DirtyLevels.Dirty : DirtyLevels.NotDirty
  }
}

export let activeEffect: ReactiveEffect

export function effect<T = any>(fn: () => T) {
  const _effect = new ReactiveEffect(fn)

  _effect.run()

  const runner = _effect.run.bind(_effect) as EffectRunner<T>
  runner.effect = _effect

  return runner
}

// 执行 effect 时清理旧依赖
export const preCleanEffect = (effect: ReactiveEffect) => {
  effect._depsLength = 0 // 依赖数组长度清零
  effect._trackId++ // 计数器累加
}

// 执行 effect 后清理旧依赖
export function postCleanEffect(effect: ReactiveEffect) {
  if (effect._depsLength < effect.deps.length) {
    for (let i = effect._depsLength; i < effect.deps.length; i++) {
      cleanupDepEffect(effect.deps[i], effect)
    }
    effect.deps.length = effect._depsLength
  }
}
