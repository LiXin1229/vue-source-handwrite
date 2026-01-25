// if (typeof document === 'undefined') {
//   const { JSDOM } = await import('jsdom')
//   const dom = new JSDOM('')
//   globalThis.document = dom.window.document
//   globalThis.window = dom.window
//   globalThis.Event = window.Event
// }

const el = document.createElement('div')
const fn = () => {
  console.log('fn 执行')
}
patchEvent(el, 'click', fn)
el.dispatchEvent(new Event('click'))

patchEvent(el, 'click', () => {
  console.log('() => {}')
})
el.dispatchEvent(new Event('click'))

interface Invoker extends EventListener {
  callback: Function
}

function patchEvent(el: Element & { _vei?: Invoker }, rawName: string, callback: Function) {
  const existingInvoker = el._vei
  if (callback) {
    if (existingInvoker) {
      existingInvoker.callback = callback
    } else {
      // 创建了一个闭包
      const invoker: Invoker = (e: Event) => {
        return invoker.callback(e)
      }
      invoker.callback = callback
      el._vei = invoker
      el.addEventListener(rawName, invoker)
    }
  } else if (existingInvoker) {
    el.removeEventListener(rawName, existingInvoker)
    el._vei = undefined
  }
}

interface Invoker extends EventListener {
  callback: Function
}

function patchEvent2(
  el: Element & { _vei?: (e: Event) => void },
  rawName: string,
  callback: Function
) {
  const existingInvoker = el._vei

  if (callback) {
    el._vei = (e: Event) => callback(e)
    el.addEventListener(rawName, el._vei)
  }
  if (existingInvoker) {
    el.removeEventListener(rawName, existingInvoker)
    el._vei = undefined
  }
}

export {}
