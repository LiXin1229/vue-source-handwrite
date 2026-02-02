import { ShapeFlags } from '@myvue/shared'
import { ComponentInternalInstance } from './components'
import { VNodeTypes, VNodeChildren } from './vnode'

export type SlotFn<T = any> = (...args: T[]) => VNodeTypes | VNodeTypes[]
export type Slots = Record<string, SlotFn<any>>

export function initSlots(instance: ComponentInternalInstance, children: VNodeChildren) {
  if (instance.vnode.shapeFlag & ShapeFlags.SLOTS_CHILDREN) {
    if (children) {
      instance.slots = children as Slots
    }
  }
}
