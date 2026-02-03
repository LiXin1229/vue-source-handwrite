import { ComponentInternalInstance } from './components'

export type EmitFn = (event: string) => void

export function emit(instance: ComponentInternalInstance, event: string, ...args: any[]) {
  const eventName = 'on' + event[0].toLocaleUpperCase() + event.slice(1)
  const handler = instance.vnode.props?.[eventName]
  if (handler) {
    handler.apply(null, args)
  }
}
