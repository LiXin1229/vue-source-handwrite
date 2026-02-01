import { reactive, ReactiveEffect } from '@myvue/reactivity'
import { createVNode, VNode } from './vnode'
import { initProps } from './componentProps'
import { createProxy } from './componentPublicInstance'
import { isFunction } from '@myvue/shared'
import { PatchFn, RendererElement, RendererNode } from './renderer'
import { queueJob } from './scheduler'

export type Component = FunctionalComponent | ComponentOptions

type FunctionalComponent = (props: any, ctx: any) => any

export interface ComponentOptions {
  setup?: (props: any, ctx: any) => (() => any) | void
  render?: (data: Data) => VNode
  data?: () => Data
  props?: Data
  attrs?: Data
}

// 组件实例对象
export type ComponentInternalInstance = {
  data: Data | null
  vnode: VNode
  subTree: VNode | null
  isMounted: boolean
  update: (() => void) | null
  propsOptions: Data
  props: Data
  attrs: Data
  proxy: Data
}

export type Data = Record<string, unknown>

export function createComponentInstance(vnode: VNode) {
  const { props: propsOptions = {} } = vnode.type as ComponentOptions
  const instance: ComponentInternalInstance = {
    data: null, // 组件自己的响应式数据
    vnode,
    subTree: null, // 保存该组件 render 函数返回的 VNode 树
    isMounted: false,
    update: null,
    propsOptions, // 组件的 props 选项
    props: {}, // 保存响应式的属性
    attrs: {}, // 保存普通的属性
    proxy: {}, // 作为代理对象供外界访问
  }
  return instance
}

export function setupComponent(instance: ComponentInternalInstance) {
  const { props, type } = instance.vnode

  initProps(instance, props)
  instance.proxy = createProxy(instance)

  const data = (type as ComponentOptions).data
  if (data) {
    if (isFunction(data)) {
      instance.data = reactive(data.call(instance.proxy)) // 让 data 函数的 this 绑定代理对象
    } else {
      console.warn('The data option must be a function.')
    }
  }
}

export function setupRenderEffect(
  instance: ComponentInternalInstance,
  container: RendererElement,
  anchor: RendererNode | null,
  patch: PatchFn
) {
  const { render = () => createVNode({}) } = instance.vnode.type as ComponentOptions

  const componentFn = () => {
    if (!instance.isMounted) {
      // 首次挂载
      const subTree = render.call(instance.proxy, instance.proxy)

      if (Object.keys(instance.attrs).length > 0) {
        // 将组件的 attrs 透传给 subTree
        subTree.props = { ...subTree.props, ...instance.attrs }
      }

      patch(null, subTree, container, anchor)
      instance.subTree = subTree
      instance.isMounted = true
    } else {
      // 更新
      const subTree = render.call(instance.proxy, instance.proxy)

      if (Object.keys(instance.attrs).length > 0) {
        subTree.props = { ...subTree.props, ...instance.attrs }
      }

      patch(instance.subTree, subTree, container, anchor)
      instance.subTree = subTree
    }
  }
  const update = () => {
    effect.run()
  }
  instance.update = update
  // instance.render = render

  const effect = new ReactiveEffect(componentFn, () => queueJob(update))
  update()
}
