import { isArray, isObject } from '@myvue/shared'
import {
  createVNode,
  isVNode,
  VNode,
  VNodeArrayChildren,
  VNodeChildren,
  VNodeProps,
  VNodeTypes,
} from './vnode'
import { Slot } from './componentSlots'

export function h(
  type: VNodeTypes,
  propsOrChildren?: (VNodeProps & Record<string, unknown>) | VNodeChildren | VNode | null,
  children?: string | VNodeChildren | VNode
) {
  const l = arguments.length
  if (l === 2) {
    if (isObject(propsOrChildren) && !Array.isArray(propsOrChildren)) {
      if (isVNode(propsOrChildren)) {
        // h('div',h('span'))
        return createVNode(type, null, [propsOrChildren])
      }
      return createVNode(type, propsOrChildren) // h('div', { style: { color: 'red' }});
    } else {
      // 传递儿子列表的情况
      return createVNode(type, null, propsOrChildren) // h('div', null, [h('span') ,h('span')])
    }
  } else {
    if (l > 3) {
      children = Array.prototype.slice.call(arguments, 2)
    } else if (l === 3 && isVNode(children)) {
      children = [children] // 儿子是元素将其包装成 h('div', null, [h('span')])
    }
    return createVNode(type, propsOrChildren as Record<string, unknown>, children) // h('div', null, 'erxiao')
  }
}
