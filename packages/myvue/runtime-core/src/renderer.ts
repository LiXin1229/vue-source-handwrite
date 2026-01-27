import { EMPTY_OBJ, isString, ShapeFlags } from '@myvue/shared'
import { isSameVNodeType, VNode, VNodeArrayChildren } from './vnode'
import { Data } from './components'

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

// 根据新旧 VNode 的类型和差异，执行最小化的 DOM 操作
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

  // n1 == null → 执行 挂载（mount）
  // n1 != null 且 n1.type === n2.type → 执行 更新（update）
  // n1.type !== n2.type → 卸载旧节点 + 挂载新节点
  const patch: PatchFn = (n1, n2, container) => {
    if (n1 === n2) return

    if (n1 && !isSameVNodeType(n1, n2)) {
      unmount(n1)
      n1 = null
    }

    processElement(n1, n2, container) // 处理 Element 类型
  }

  const processElement = (n1: VNode | null, n2: VNode, container: RendererElement) => {
    if (n1 === null) {
      mountElement(n2, container) // 挂载
    } else {
      patchElement(n1, n2, container) // 更新
    }
  }

  const mountElement = (vnode: VNode, container: RendererElement) => {
    const { type, children, props, shapeFlag } = vnode
    const el: RendererElement = (vnode.el = hostCreateElement(type as string))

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

  // render(h('p', { style: { color: 'red' } }, 'hello'), root) -> render(h('p', { a: 1 }, 'hello'), root)
  const patchElement = (n1: VNode, n2: VNode, container: RendererElement) => {
    const el = (n2.el = n1.el)
    const oldProps = n1.props ?? EMPTY_OBJ
    const newProps = n2.props ?? EMPTY_OBJ
    // 更新属性: { style: { color: 'red' } -> { a: 1 }
    patchProps(el!, oldProps, newProps)
    // 更新 children
    patchChildren(n1, n2, el!)
  }

  const patchProps = (el: RendererElement, oldProps: Data, newProps: Data) => {
    for (const key in newProps) {
      hostPatchProp(el, key, oldProps[key], newProps[key])
    }
    for (const key in oldProps) {
      if (!(key in newProps)) {
        hostPatchProp(el, key, oldProps[key], null)
      }
    }
  }

  const patchChildren = (n1: VNode, n2: VNode, container: RendererElement) => {
    const c1 = n1.children
    const c2 = n2.children

    const prevShapeFlag = n1.shapeFlag
    const shapeFlag = n2.shapeFlag

    // 1.老的是数组，新的是文本 -> 移除老的
    // 2.老的是文本，新的是文本 -> 替换
    // 3.老的是数组，新的是数组 -> 全量 diff 算法
    // 4.老的是数组，新的不是数组 -> 移除老的
    // 5.老的是文本，新的是空
    // 6.老的是文本，新的是数组

    if (shapeFlag & ShapeFlags.TEXT_CHILDREN) {
      if (prevShapeFlag & ShapeFlags.ARRAY_CHILDREN) {
        // 老的是数组，新的是文本
        unmountChildren(c1 as VNode[], container)
        hostSetElementText(container, c2 as string)
      }
    } else {
      if (prevShapeFlag & ShapeFlags.ARRAY_CHILDREN) {
        if (shapeFlag & ShapeFlags.ARRAY_CHILDREN) {
          // 新旧数组间的 Diff
        } else {
          // 老的是数组，新的是空
          unmountChildren(c1 as VNode[], container)
        }
      } else {
        if (prevShapeFlag & ShapeFlags.TEXT_CHILDREN) {
          // 老的是文本 -> 清空
          hostSetElementText(container, '')
        }
        // 新的是数组 -> 挂载
        mountChildren(c2 as VNodeArrayChildren, container)
      }
    }
  }

  const mountChildren = (children: VNodeArrayChildren, container: RendererElement) => {
    for (const vnode of children) {
      patch(null, vnode as unknown as VNode, container)
    }
  }

  const unmountChildren = (children: VNodeArrayChildren, container: RendererElement) => {
    for (let i = 0; i < children.length; i++) {
      unmount(children[i] as VNode)
    }
  }

  const unmount = (vnode: VNode) => {
    if (vnode.el) hostRemove(vnode.el)
  }

  const render: RootRenderFunction = (vnode, container) => {
    if (vnode === null) {
      //卸载（unmount）该容器中已存在的 Vue 应用
      if (container._vnode) {
        unmount(container._vnode)
      }
    } else {
      patch(container._vnode ?? null, vnode, container) // 挂载、更新 vnode 的真实 DOM
    }
    container._vnode = vnode
  }

  return {
    render,
  }
}
