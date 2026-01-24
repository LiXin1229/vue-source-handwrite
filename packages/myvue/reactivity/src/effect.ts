import { DirtyLevels } from './constants'
import { cleanupDepEffect, Dep } from './dep'

export type EffectScheduler = (...args: any[]) => any

export let activeEffect: ReactiveEffect // 记录当前需要被收集的 fn

export type ReactiveEffectOptions = {
  scheduler?: EffectScheduler
}

export interface ReactiveEffectRunner<T = any> {
  (): T
  effect: ReactiveEffect
}

// ReactiveEffect: 将一段函数（fn）包装成一个“副作用”（effect），使其在访问响应式数据时自动收集依赖，并在依赖变更时重新执行该函数
export class ReactiveEffect<T = any> {
  active = true // 表示该 effect 是否处于激活状态
  deps: Dep[] = [] // 当前 effect 所依赖的所有 Dep（每次 run 都会更新为激活分支的 Dep）

  _trackId = 0 // 每次 track 阶段递增，确保 dep 只被收集一次: 用于配合 trackOpBit 优化（位运算标记），避免重复收集同一个 dep
  _depsLength = 0 // 当前 deps 数组的有效长度
  _runnings = 0 // 记录 effect 当前嵌套执行的层数（用于检测递归）
  _dirtyLevel = DirtyLevels.Dirty

  constructor(
    public fn: () => T,
    public scheduler?: EffectScheduler
  ) {}

  run() {
    if (!this.active) {
      return this.fn()
    }

    this._dirtyLevel = DirtyLevels.NotDirty // 执行时更新脏值

    let lastEffect = activeEffect

    try {
      activeEffect = this
      preCleanEffect(this)
      this._runnings++
      return this.fn()
    } finally {
      postCleanEffect(this)
      activeEffect = lastEffect
      this._runnings--
    }
  }

  stop() {
    if (this.active) {
      this.active = false
      preCleanEffect(this)
      postCleanEffect(this)
    }
  }

  get dirty() {
    return this._dirtyLevel === DirtyLevels.Dirty
  }

  set dirty(d) {
    this._dirtyLevel = d ? DirtyLevels.Dirty : DirtyLevels.NotDirty
  }
}

export function effect<T = any>(fn: () => T, options?: ReactiveEffectOptions) {
  const _effect = new ReactiveEffect(fn, () => {
    _effect.run()
  }) // scheduler 默认为重新调用 effect run 方法

  if (options) {
    // 有 options 则设置 options, 否则还是默认配置
    Object.assign(_effect, options)
  }

  _effect.run()

  const runner = _effect.run.bind(_effect) as ReactiveEffectRunner
  runner.effect = _effect

  return runner // 返回一个 绑定了 _effect 上下文的 run 函数
}

// 执行 effect 时清理旧依赖
export function preCleanEffect(effect: ReactiveEffect) {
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
