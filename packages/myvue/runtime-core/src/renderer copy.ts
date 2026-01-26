import { VNode } from './vnode'

export interface RendererNode {
  [key: string]: any
}
export interface RendererElement extends RendererNode {
  // _vnode?: VNode
}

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

export interface Renderer {
  render: RootRenderFunction // 将虚拟节点（VNode）渲染到指定容器中，这是应用挂载和更新的入口
}

// 根据新旧虚拟节点（VNode）的差异，高效地更新真实 DOM
type PatchFn = (n1: VNode | null, n2: VNode, container: RendererElement) => void

export function createRenderer<HostNode, HostElement = RendererElement>(
  options: RendererOptions<HostNode, HostElement>
): Renderer {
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
    const { type, children, props } = vnode
    const el = hostCreateElement(type)

    if (props) {
      for (const key in props) {
        hostPatchProp(el, key, null, props[key])
      }
    }

    hostSetElementText(el, children)
    hostInsert(el, container)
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
