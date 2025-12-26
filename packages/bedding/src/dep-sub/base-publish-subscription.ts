type CallBack = (...args: any[]) => any

export class EventBus {
  private events: Map<string, CallBack[]> = new Map()

  on(key: string, fn: CallBack) {
    const fns = this.events.get(key)

    if (fns) {
      this.events.set(key, [...fns, fn])
    } else {
      this.events.set(key, [fn])
    }
  }

  emit(key: string, ...args: any[]) {
    const fns = this.events.get(key)

    if (fns) {
      console.log('fns: ', fns)
      fns.forEach((fn) => fn(...args))
    }
  }

  off(key: string, fn: CallBack) {
    const fns = this.events.get(key)

    if (fns) {
      fns.splice(fns.indexOf(fn), 1)
    }
  }
}
