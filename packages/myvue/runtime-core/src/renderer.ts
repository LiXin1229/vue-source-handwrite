import { isString, ShapeFlags } from '@myvue/shared'
import { VNode, VNodeArrayChildren } from './vnode'

export interface RendererNode {
  [key: string]: any
}
export interface RendererElement extends RendererNode {}

// hostConfig: 包含一系列平台特定的操作方法
export interface RendererOptions<HostNode = RendererNode, HostElement = RendererElement> {
  patchProp(el: HostElement, key: string, prevValue: any, nextValue: any): void
  insert(el: HostNode, parent: HostElement, anchor?: HostNode | null): void
  remove(el: HostNode): void
  createElement(type: string): HostElement
  createText(text: string): HostNode
  setText(node: HostNode, text: string): void
  setElementText(node: HostElement, text: string): void
  parentNode(node: HostNode): HostElement | null
}

export type RootRenderFunction<HostElement = RendererElement> = (
  vnode: VNode | null,
  container: HostElement
) => void

export interface Renderer<HostElement = RendererElement> {
  render: RootRenderFunction<HostElement> // 将虚拟节点（VNode）渲染到指定容器中，这是应用挂载和更新的入口
}

// 根据新旧虚拟节点（VNode）的差异，高效地更新真实 DOM
type PatchFn = (n1: VNode | null, n2: VNode, container: RendererElement) => void

// 重载（HostNode 与 HostElement 为具体平台的真实类型）
export function createRenderer<HostNode = RendererNode, HostElement = RendererElement>(
  options: RendererOptions<HostNode, HostElement>
): Renderer<HostElement>

// 实现（这里将平台无关的、最简化的节点类型 RendererNode, RendererElement 作为默认占位类型）
export function createRenderer(
  options: RendererOptions<RendererNode, RendererElement>
): Renderer<RendererElement> {
  const {
    insert: hostInsert,
    remove: hostRemove,
    patchProp: hostPatchProp,
    createElement: hostCreateElement,
    createText: hostCreateText,
    setText: hostSetText,
    setElementText: hostSetElementText,
    parentNode: hostParentNode,
  } = options

  const patch: PatchFn = (n1, n2, container) => {
    if (n1 === n2) return

    if (n1 === null) {
      // 首次挂载
      mountElement(n2, container)
    } else {
      // 更新：需要对比新旧 VNode
    }
  }

  const mountElement = (vnode: VNode, container: RendererElement) => {
    const { type, children, props, shapeFlag } = vnode
    let el: RendererElement = hostCreateElement(type as string)

    if (props) {
      for (const key in props) {
        hostPatchProp(el, key, null, props[key])
      }
    }

    // console.log(shapeFlag)
    if (shapeFlag & ShapeFlags.TEXT_CHILDREN) {
      // 是文本
      hostSetElementText(el, children as string)
    } else if (shapeFlag & ShapeFlags.ARRAY_CHILDREN) {
      // 是数组
      mountChildren(children as VNodeArrayChildren, el)
    }

    hostInsert(el, container)
  }

  const mountChildren = (children: VNodeArrayChildren, container: RendererElement) => {
    for (const vnode of children) {
      patch(null, vnode as unknown as VNode, container)
    }
  }

  const render: RootRenderFunction = (vnode, container) => {
    if (vnode) {
      patch(container._vnode ?? null, vnode, container)
      container._vnode = vnode
    }
  }

  return {
    render,
  }
}
