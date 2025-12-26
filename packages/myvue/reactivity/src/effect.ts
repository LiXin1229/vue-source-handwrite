import { Dep } from './dep'

export type Callback = (...agrs: any[]) => any

export let activeEffect: ReactiveEffect | undefined // 记录当前需要被收集的 fn

// ReactiveEffect: 将一段函数（fn）包装成一个“副作用”（effect），使其在访问响应式数据时自动收集依赖，并在依赖变更时重新执行该函数
export class ReactiveEffect {
  active = true // 表示该 effect 是否处于激活状态
  deps: Dep[] = [] // 当前 effect 所依赖的所有 Dep

  _trackId = 0 // 每次 track 阶段递增，确保 dep 只被收集一次: 用于配合 trackOpBit 优化（位运算标记），避免重复收集同一个 dep
  _depsLength = 0 // 当前 deps 数组的有效长度

  constructor(public fn: Callback) {}

  run() {
    let lastEffect = activeEffect

    try {
      activeEffect = this
      return this.fn()
    } finally {
      activeEffect = lastEffect
    }

    // try {
    //   activeEffect = this
    //   return this.fn()
    // } finally {
    //   activeEffect = undefined
    // }
  }
}

export function effect<T = any>(fn: () => T) {
  const effectFn = new ReactiveEffect(fn)
  return effectFn.run()
}
