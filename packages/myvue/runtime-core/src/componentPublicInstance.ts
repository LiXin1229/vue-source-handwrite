import { hasOwn } from '@myvue/shared'
import { ComponentInternalInstance } from './components'

type PublicPropertiesMap = Record<string, (i: ComponentInternalInstance) => any>

const publicPropertiesMap = Object.assign(Object.create(null), {
  $props: (i) => i.props,
  $attrs: (i) => i.attrs,
  $slots: (i) => i.slots,
} as PublicPropertiesMap)

export function createProxy(instance: ComponentInternalInstance) {
  return new Proxy(instance, {
    get(target, key) {
      const { data, props, setupState } = target
      if (data && hasOwn(data, key)) {
        return data[key]
      } else if (hasOwn(props, key)) {
        return props[key]
      } else if (hasOwn(setupState, key)) {
        return setupState[key]
      }
      const publicGetter = publicPropertiesMap[key]
      if (publicGetter) {
        return publicGetter(target)
      }
    },
    set(target, key, value) {
      const { data, props } = target
      if (data && hasOwn(data, key)) {
        data[key] = value
        return true
      } else if (hasOwn(props, key)) {
        console.warn(`Attempting to mutate prop "${key}". Props are readonly.`)
        return false
      }
      return false
    },
  })
}
