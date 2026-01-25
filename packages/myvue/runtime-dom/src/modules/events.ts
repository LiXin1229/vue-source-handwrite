import { isArray } from '@myvue/shared'

interface Invoker extends EventListener {
  callback: EventValue
}
type EventValue = Function | Function[]
const veiKey = Symbol('_vei')

export function patchEvent(
  el: Element & { [veiKey]?: Record<string, Invoker | undefined> },
  rawName: string,
  prevValue: EventValue | null,
  nextValue: EventValue
) {
  const eventName = rawName.slice(2).toLowerCase()
  const invokers = el[veiKey] || (el[veiKey] = {})

  const existingInvoker = invokers![eventName]
  if (nextValue) {
    if (existingInvoker) {
      existingInvoker.callback = nextValue
    } else {
      const invoker = createInvoker(nextValue)
      invokers![eventName] = invoker
      el.addEventListener(eventName, invoker)
    }
  } else if (existingInvoker) {
    el.removeEventListener(eventName, existingInvoker)
    invokers![eventName] = undefined
  }
}

function createInvoker(fn: EventValue) {
  const invoker: Invoker = (e: Event) => {
    // 通过闭包捕获了对自身对象的引用，从而能动态调用传入的新的 fn
    if (isArray(invoker.callback)) {
      invoker.callback.forEach((cb) => cb(e))
    } else {
      invoker.callback(e)
    }
  }

  invoker.callback = fn
  return invoker
}
