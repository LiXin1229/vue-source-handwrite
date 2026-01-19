import { cleanupDepEffect, Dep } from './dep'

export let activeEffect: ReactiveEffect

export class ReactiveEffect {
  fn: () => any
  deps: Dep[] = []
  _trackId: number = 0
  _depsLength: number = 0

  constructor(fn: () => any) {
    this.fn = fn
  }

  run() {
    const lastEffect = activeEffect

    try {
      activeEffect = this
      preCleanEffect(activeEffect)
      this.fn()
    } finally {
      postCleanEffect(activeEffect)
      activeEffect = lastEffect
    }
  }
}

const preCleanEffect = (effect: ReactiveEffect) => {
  effect._depsLength = 0
  effect._trackId++
}

const postCleanEffect = (effect: ReactiveEffect) => {
  if (effect._depsLength < effect.deps.length) {
    for (let i = effect._depsLength; i < effect.deps.length; i++) {
      cleanupDepEffect(effect.deps[i], effect)
    }
    effect.deps.length = effect._depsLength
  }
}

export function effect(fn: () => any) {
  const _effect = new ReactiveEffect(fn)
  _effect.run()
  return _effect
}
