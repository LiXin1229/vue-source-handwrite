import { getCurrentInstance, setCurrentInstance } from './components'

export const enum LifecycleHooks {
  BEFORE_MOUNT = 'bm',
  MOUNTED = 'm',
  BEFORE_UPDATE = 'bu',
  UPDATED = 'u',
  BEFORE_UNMOUNT = 'bum',
  UNMOUNTED = 'um',
}

export type LifecycleHook = Hook[]
export type Hook = () => void

function createHook(type: LifecycleHooks) {
  return (hook: Hook) => {
    const target = getCurrentInstance()
    if (target) {
      const hooks = target[type] ?? (target[type] = [])
      const wrappedHook = () => {
        setCurrentInstance(target) // 当生命周期调用时 保证currentInstance是正确的
        hook.call(target)
        setCurrentInstance(null)
      }
      hooks.push(wrappedHook)
    }
  }
}

export const onBeforeMount = createHook(LifecycleHooks.BEFORE_MOUNT)
export const onMounted = createHook(LifecycleHooks.MOUNTED)
export const onBeforeUpdate = createHook(LifecycleHooks.BEFORE_UPDATE)
export const onUpdated = createHook(LifecycleHooks.UPDATED)
export const onBeforeUnmount = createHook(LifecycleHooks.BEFORE_UNMOUNT)
export const onUnmounted = createHook(LifecycleHooks.UNMOUNTED)
