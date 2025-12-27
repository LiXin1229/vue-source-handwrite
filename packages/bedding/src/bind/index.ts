export const main = () => {
  class ReactiveEffect<T = any> {
    constructor(public fn: () => T) {}

    run() {
      console.log('[this]: ', this)

      try {
        return this.fn()
      } catch (err) {
        console.log(err)
      }
    }
  }

  const effect = <T>(fn: () => T) => {
    const _effect = new ReactiveEffect(fn)

    _effect.run()

    // return _effect.run  -> 调用 e() 会丢失 run 方法的 this
    return _effect.run.bind(_effect) // run.bind(_effect) 确保 this 始终是 _effect
  }

  const e = effect(() => {
    console.log('[effect] 回调执行')
  })

  e() // -> _effect.run()
}
