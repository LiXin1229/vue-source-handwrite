import { isArray, isFunction, isObject, isString, ShapeFlags } from '@myvue/shared'
import { RendererElement, RendererNode } from './renderer'
import { Component, ComponentInternalInstance } from './components'
import { Slots } from './componentSlots'

export const Text = Symbol.for('v-txt')
export const Fragment = Symbol.for('v-fgt')

export type VNodeProps = {
  key?: PropertyKey
  ref_for?: boolean
  ref_key?: string
}
export type VNodeChildAtom = VNode | string | number | null
export type VNodeArrayChildren = Array<VNodeArrayChildren | VNodeChildAtom>
export type VNodeChildren = VNodeArrayChildren | string | Slots | null
export type VNodeTypes = string | VNode | Component | typeof Text | typeof Fragment
export type VNodeRef = { value: any }

export interface VNode<
  HostNode = RendererNode,
  HostElement = RendererElement,
  ExtraProps = { [key: string]: any },
> {
  __v_isVNode: true
  type: VNodeTypes
  children: VNodeChildren
  props: (VNodeProps & ExtraProps) | null
  shapeFlag: number
  key: PropertyKey
  el: HostNode | null
  component: ComponentInternalInstance | null
  ref: VNodeRef | null
  dynamicChildren: VNode[] | null
  patchFlag: number
}

export function isVNode(value: any): value is VNode {
  return value ? value.__v_isVNode === true : false
}

export function isSameVNodeType(n1: VNode, n2: VNode) {
  return n1.type === n2.type && n1.key === n2.key
}

export function createVNode(
  type: VNodeTypes,
  props: (Record<string, unknown> & VNodeProps) | null = null,
  children: unknown = null,
  patchFlag: number = 0
): VNode {
  const vnode = {
    __v_isVNode: true,
    type,
    children,
    props,
    shapeFlag: 0,
    key: props?.key,
    el: null,
    component: null,
    ref: props?.ref ?? null,
    patchFlag,
  } as VNode

  if (isString(type)) vnode.shapeFlag |= ShapeFlags.ELEMENT
  else if (isObject(type)) vnode.shapeFlag |= ShapeFlags.STATEFUL_COMPONENT
  else if (isFunction(type)) vnode.shapeFlag |= ShapeFlags.FUNCTIONAL_COMPONENT

  if (children !== null) {
    if (isString(children)) vnode.shapeFlag |= ShapeFlags.TEXT_CHILDREN
    else if (isArray(children)) {
      vnode.shapeFlag |= ShapeFlags.ARRAY_CHILDREN
      if (type === Fragment) {
        vnode.children = normalizeChildren(children)
      }
    } else if (isObject(children)) {
      vnode.shapeFlag |= ShapeFlags.SLOTS_CHILDREN
      vnode.children = normalizeSlot(children as Slots)
    } else if (isFunction(children)) {
      vnode.shapeFlag |= ShapeFlags.SLOTS_CHILDREN
      ;(vnode.children as any) = { default: vnode.children }
    } else {
      vnode.shapeFlag |= ShapeFlags.TEXT_CHILDREN
      vnode.children = String(children)
    }
  }

  if (currentBlock && patchFlag > 0) {
    currentBlock.push(vnode)
  }

  return vnode
}

export const normalizeVNode = (vnode: VNodeTypes) => {
  if (isString(vnode)) {
    return createVNode(Text, null, String(vnode))
  }
  return vnode
}

export function normalizeChildren(children: unknown): VNode[] {
  if (children == null) {
    return []
  } else if (isArray(children)) {
    return children.map((c) => normalizeVNode(c)) as VNode[]
  } else if (isObject(children) && (children as VNode).__v_isVNode) {
    return [children as VNode]
  } else {
    // string / number / others
    return [createVNode(Text, null, String(children))]
  }
}

export const normalizeSlot = (rawSlots: Slots) => {
  const normalized: Slots = {}
  for (const key in rawSlots) {
    normalized[key] = (...args: any[]) => {
      const rawResult = rawSlots[key].apply(null, args)
      return normalizeChildren(rawResult)
    }
  }
  return normalized
}

export const blockStack: (VNode[] | null)[] = []
export let currentBlock: VNode[] | null = null

export function openBlock(disableTracking = false) {
  blockStack.push((currentBlock = disableTracking ? null : []))
}

export function closeBlock() {
  blockStack.pop()
  currentBlock = blockStack[blockStack.length - 1] || null
}

export function createElementBlock(
  type: string | typeof Fragment,
  props?: Record<string, any> | null,
  children?: any,
  patchFlag?: number
) {
  return setupBlock(createVNode(type, props, children, patchFlag))
}

export function setupBlock(vnode: VNode) {
  vnode.dynamicChildren = currentBlock
  closeBlock()
  return vnode
}
