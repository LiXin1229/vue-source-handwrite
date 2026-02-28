import { EMPTY_OBJ, invokeArrayFns, PatchFlags, ShapeFlags } from '@myvue/shared'
import { isSameVNodeType, VNode, VNodeArrayChildren, Text, Fragment, createVNode } from './vnode'
import {
  ComponentInternalInstance,
  createComponentInstance,
  Data,
  setupComponent,
} from './components'
import { getSequence } from './getSequence'
import { updateProps } from './componentProps'
import { ReactiveEffect } from '@myvue/reactivity'
import { queueJob } from './scheduler'
import { setRef } from './rendererTemplateRef'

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
export type PatchFn = (
  n1: VNode | null,
  n2: VNode,
  container: RendererElement,
  anchor?: RendererNode | null
) => void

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
  const patch: PatchFn = (n1, n2, container, anchor = null) => {
    if (n1 === n2) return

    if (n1 && !isSameVNodeType(n1, n2)) {
      unmount(n1)
      n1 = null
    }

    const { type, ref, shapeFlag } = n2
    switch (type) {
      case Text:
        processText(n1, n2, container, anchor)
        break
      case Fragment:
        processFragment(n1, n2, container, anchor)
        break
      default:
        if (shapeFlag & ShapeFlags.ELEMENT) {
          // 处理 Element 类型
          processElement(n1, n2, container, anchor)
        } else if (shapeFlag & ShapeFlags.COMPONENT) {
          // 处理组件类型
          processComponent(n1, n2, container, anchor)
        }
    }

    if (ref) {
      setRef(ref, n2)
    }
  }

  const processElement = (
    n1: VNode | null,
    n2: VNode,
    container: RendererElement,
    anchor: RendererNode | null
  ) => {
    if (n1 === null) {
      mountElement(n2, container, anchor) // 挂载
    } else {
      patchElement(n1, n2, container) // 更新
    }
  }

  const mountElement = (vnode: VNode, container: RendererElement, anchor: RendererNode | null) => {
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

    hostInsert(el, container, anchor)
  }

  // render(h('p', { style: { color: 'red' } }, 'hello'), root) -> render(h('p', { a: 1 }, 'hello'), root)
  const patchElement = (n1: VNode, n2: VNode, container: RendererElement) => {
    const el = (n2.el = n1.el!)
    const oldProps = n1.props ?? EMPTY_OBJ
    const newProps = n2.props ?? EMPTY_OBJ

    const { patchFlag, dynamicChildren } = n2

    if (dynamicChildren) {
      // 比较动态节点
      patchBlockChildren(n1.dynamicChildren!, dynamicChildren, el)
    } else {
      // 更新 children
      patchChildren(n1, n2, el, null)
    }

    if (patchFlag) {
      if (patchFlag & PatchFlags.CLASS) {
        if (oldProps.class !== newProps.class) {
          hostPatchProp(el, 'class', null, newProps.class)
        }
      }
      if (patchFlag & PatchFlags.STYLE) {
        hostPatchProp(el, 'style', oldProps.style, newProps.style)
      }
      if (patchFlag & PatchFlags.TEXT) {
        if (n1.children !== n2.children) {
          hostSetElementText(el, n2.children as string)
        }
      }
    } else {
      // 更新属性: { style: { color: 'red' } -> { a: 1 }
      patchProps(el, oldProps, newProps)
    }
  }

  const patchBlockChildren = (
    oldChildren: VNode[],
    newChildren: VNode[],
    fallbackContainer: RendererElement
  ) => {
    for (let i = 0; i < newChildren.length; i++) {
      const oldVNode = oldChildren[i]
      const newVNode = newChildren[i]
      patch(oldVNode, newVNode, fallbackContainer, null)
    }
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

  const processText = (
    n1: VNode | null,
    n2: VNode,
    container: RendererElement,
    anchor: RendererNode | null
  ) => {
    if (n1 === null) {
      n2.el = hostCreateText(n2.children as string)
      hostInsert(n2.el, container, anchor)
    } else {
      n2.el = n1.el
      if (n2.children !== n1.children) {
        hostSetElementText(n2.el!, n2.children as string)
      }
    }
  }

  const processFragment = (
    n1: VNode | null,
    n2: VNode,
    container: RendererElement,
    anchor: RendererNode | null
  ) => {
    if (n1 === null) {
      mountChildren(n2.children as VNodeArrayChildren, container)
    } else {
      patchChildren(n1, n2, container, anchor)
    }
  }

  const processComponent = (
    n1: VNode | null,
    n2: VNode,
    container: RendererElement,
    anchor: RendererNode | null
  ) => {
    if (n1 === null) {
      // 挂载组件
      mountComponent(n2, container, anchor)
    } else {
      // 更新组件
      updateComponent(n1, n2, container, anchor)
    }
  }

  const mountComponent = (
    vnode: VNode,
    container: RendererElement,
    anchor: RendererNode | null
  ) => {
    const instance = (vnode.component = createComponentInstance(vnode))
    setupComponent(instance)
    setupRenderEffect(instance, container, anchor, patch)
  }

  const unmountComponent = (instance: ComponentInternalInstance | null) => {
    if (instance) {
      const { bum, um } = instance
      if (bum) {
        invokeArrayFns(bum)
      }
      unmount(instance.subTree as VNode)
      instance.isMounted = false
      if (um) {
        invokeArrayFns(um)
      }
    }
  }

  const setupRenderEffect = (
    instance: ComponentInternalInstance,
    container: RendererElement,
    anchor: RendererNode | null,
    patch: PatchFn
  ) => {
    const { render = () => createVNode({}) } = instance

    const componentFn = () => {
      if (!instance.isMounted) {
        // 首次挂载
        const { bm, m } = instance
        if (bm) {
          invokeArrayFns(bm) // beforeMount
        }

        const subTree = render.call(instance.proxy, instance.proxy)
        if (subTree) {
          if (Object.keys(instance.attrs).length > 0) {
            // 将组件的 attrs 透传给 subTree
            subTree.props = { ...subTree.props, ...instance.attrs }
          }
          patch(null, subTree, container, anchor)
          instance.subTree = subTree
          instance.isMounted = true

          if (m) {
            invokeArrayFns(m)
          }
        }
      } else {
        // 更新
        const { bu, u } = instance
        if (bu) {
          invokeArrayFns(bu)
        }

        const subTree = render.call(instance.proxy, instance.proxy)
        if (subTree !== null) {
          if (Object.keys(instance.attrs).length > 0) {
            subTree.props = { ...subTree.props, ...instance.attrs }
          }
          patch(instance.subTree, subTree, container, anchor)
          instance.subTree = subTree

          if (u) {
            invokeArrayFns(u)
          }
        } else {
          if (instance.subTree) {
            unmount(instance.subTree)
            instance.subTree = null
          }
        }
      }
    }
    const update = () => {
      effect.run()
    }
    instance.update = update

    const effect = new ReactiveEffect(componentFn, () => queueJob(update))
    update()
  }

  const updateComponent = (
    n1: VNode,
    n2: VNode,
    container: RendererElement,
    anchor: RendererNode | null
  ) => {
    const instance = (n2.component = n1.component) as ComponentInternalInstance
    const { props: prevProps } = n1
    const { props: nextProps } = n2
    const shouldUpdateComp = updateProps(instance, prevProps, nextProps)
    if (shouldUpdateComp || !instance.isMounted) {
      instance.update?.()
    }
  }

  const patchChildren = (
    n1: VNode,
    n2: VNode,
    container: RendererElement,
    anchor: RendererNode | null
  ) => {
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
      }
      if (c2 !== c1) {
        hostSetElementText(container, c2 as string)
      }
    } else {
      if (prevShapeFlag & ShapeFlags.ARRAY_CHILDREN) {
        if (shapeFlag & ShapeFlags.ARRAY_CHILDREN) {
          // 新旧数组间的 Diff
          patchKeyedChildren(c1 as VNode[], c2 as VNode[], container, anchor)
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
        mountChildren((c2 ?? []) as VNodeArrayChildren, container)
      }
    }
  }

  const patchKeyedChildren = (
    c1: VNode[],
    c2: VNode[],
    container: RendererElement,
    parentAnchor: RendererNode | null
  ) => {
    let i = 0
    let e1 = c1.length - 1 // 旧子数组尾下标
    let e2 = c2.length - 1 // 新子数组尾下标

    // 从头开始比较
    while (i <= e1 && i <= e2) {
      if (isSameVNodeType(c1[i], c2[i])) {
        patch(c1[i], c2[i], container)
      } else {
        break
      }
      i++
    }

    // 比较头部中断后再从尾开始比较
    while (i <= e1 && i <= e2) {
      if (isSameVNodeType(c1[e1], c2[e2])) {
        patch(c1[e1], c2[e2], container)
      } else {
        break
      }
      e1--
      e2--
    }

    // append                 prepend
    // 老  [a, b, c]          老  [a, b]
    // 新  [a, b, d, e]       新  [c, a, b]
    //           i                i
    //        e1 e2            e1 e2
    if (i > e1) {
      if (i <= e2) {
        let nextPos = e2 + 1
        let anchor = c2[nextPos]?.el // anchor 存在则为 prepend
        // console.log(anchor)
        while (i <= e2) {
          patch(null, c2[i], container, anchor)
          i++
        }
      }
    }
    // remove from beginning   remove from end
    // 老  [1, 2, 3, 4, 5]     老  [1, 2, 3, 4, 5]
    // 新  [3, 4, 5]           新  [1, 2, 3]
    //     i                                i
    //  e2    e1                         e2    e1
    else if (i > e2) {
      while (i <= e1) {
        unmount(c1[i])
        i++
      }
    }
    // 剩下乱序数组
    // [i ... e1 + 1]: a b [c d e] f g
    // [i ... e2 + 1]: a b [e d c h] f g
    // i = 2, e1 = 4, e2 = 5
    else {
      const s1 = i // 旧数组开始下标
      const s2 = i // 新数组开始下标

      const keyToNewIndexMap = new Map<PropertyKey, number>() // 新节点 key 到其索引位置的 Map
      for (let i = s2; i <= e2; i++) {
        keyToNewIndexMap.set(c2[i].key, i)
      }

      let toBePatched = e2 - s2 + 1 // 待插入的元素

      // 旧乱序区间 [C, D, E]
      // 新乱序区间 [E, C, D, H]
      // newIndexToOldIndexMap = [3, 1, 2, 0]  最长递增子序列对应的下标 [1, 2] 为 [C, D]
      const newIndexToOldIndexMap = new Array(toBePatched) // 记录「新乱序区中每个节点」在「旧乱序区」中的原始索引位置（+1）
      for (i = 0; i < toBePatched; i++) newIndexToOldIndexMap[i] = 0 // Array().fill 可能触发旧版本V8引擎陷阱

      // 卸载只在旧数组中出现的节点，若在新数组中出现则递归更新
      for (let i = s1; i <= e1; i++) {
        const prevChild = c1[i]
        const newIndex = keyToNewIndexMap.get(prevChild.key)
        if (newIndex === undefined) {
          unmount(prevChild)
        } else {
          newIndexToOldIndexMap[newIndex - s2] = i + 1 // 0 代表新节点
          patch(prevChild, c2[newIndex], container)
        }
      }

      const increasingNewIndexSequence = getSequence(newIndexToOldIndexMap) // [1, 2]
      let j = increasingNewIndexSequence.length - 1

      // 在新数组中调整已有DOM的位置，并且创建新的节点
      for (let i = toBePatched - 1; i >= 0; i--) {
        const nextIndex = s2 + i
        const nextChild = c2[nextIndex]
        const anchor = c2[nextIndex + 1]?.el

        if (nextChild?.el === null) {
          // 没有对应真实DOM，需要创建再插入
          patch(null, nextChild, container, anchor)
        } else {
          if (j >= 0 && i === increasingNewIndexSequence[j]) {
            // i 在递增子序列下标中直接跳过
            j--
          } else {
            // 继续倒序插入已有DOM元素 （移动已有节点）
            hostInsert(nextChild.el, container, anchor)
          }
        }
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
    const { type, shapeFlag } = vnode
    if (type === Fragment) {
      unmountChildren(vnode.children as VNode[], vnode.el!)
    } else if (shapeFlag & ShapeFlags.COMPONENT) {
      unmountComponent(vnode.component)
    }
    if (vnode.el) hostRemove(vnode.el)
  }

  const render: RootRenderFunction = (vnode, container) => {
    if (vnode === null) {
      //卸载（unmount）该容器中已存在的 Vue 应用
      if (container._vnode) {
        unmount(container._vnode)
      }
    } else {
      // 挂载、更新 vnode 的真实 DOM
      patch(container._vnode ?? null, vnode, container)
    }
    container._vnode = vnode
  }

  return {
    render,
  }
}
