import { ShapeFlags } from '@myvue/shared'
import { VNode, VNodeRef } from './vnode'

export function setRef(rawRef: VNodeRef, vnode: VNode) {
  if (vnode.shapeFlag & ShapeFlags.COMPONENT) {
    rawRef.value = vnode.component?.exposed
  } else {
    rawRef.value = vnode.el
  }
}
