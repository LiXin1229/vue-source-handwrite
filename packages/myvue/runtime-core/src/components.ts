import { proxyRefs, reactive, ReactiveEffect } from '@myvue/reactivity'
import { createVNode, VNode } from './vnode'
import { initProps } from './componentProps'
import { createProxy } from './componentPublicInstance'
import { isFunction, isObject } from '@myvue/shared'
import { PatchFn, RendererElement, RendererNode } from './renderer'
import { queueJob } from './scheduler'
import { initSlots, Slots } from './componentSlots'
import { EmitFn, emit } from './componentEmits'

export type Data = Record<string, unknown>

export type Component = FunctionalComponent | ComponentOptions
type FunctionalComponent = (props: Data, ctx: Data) => VNode
export interface ComponentOptions {
  setup?: (props: Data, ctx: Data) => ((data: Data) => VNode) | Data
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
  update?: () => void
  render?: (data: Data) => VNode
  propsOptions: Data
  props: Data
  attrs: Data
  proxy: Data
  setupState: Data
  slots: Slots
  emit?: EmitFn
}

export type SetupContext = {
  attrs: Data
  slots: Slots
  emit: EmitFn
}

let currentInstance: ComponentInternalInstance | null = null
const setCurrentInstance = (i: ComponentInternalInstance) => {
  currentInstance = i
}
export const getCurrentInstance = () => currentInstance
const unsetCurrentInstance = () => (currentInstance = null)

export function createComponentInstance(vnode: VNode) {
  const { props: propsOptions = {} } = vnode.type as ComponentOptions
  const instance: ComponentInternalInstance = {
    data: null, // 组件自己的响应式数据
    vnode,
    subTree: null, // 保存该组件 render 函数返回的 VNode 树
    isMounted: false,
    propsOptions, // 组件的 props 选项
    props: {}, // 保存响应式的属性
    attrs: {}, // 保存普通的属性
    proxy: {}, // 作为代理对象供外界访问
    setupState: {}, // setup 函数返回的响应式数据
    slots: {}, // 插槽
  }
  return instance
}

export function setupComponent(instance: ComponentInternalInstance) {
  const { props, type, children } = instance.vnode

  initProps(instance, props)
  initSlots(instance, children)
  instance.proxy = createProxy(instance)
  instance.emit = emit.bind(null, instance) // 等价于 instance.emit = (...args) => emit(instance, ...args)

  const { setup, data, render = () => createVNode({}) } = type as ComponentOptions

  if (setup) {
    setCurrentInstance(instance)
    const setupContext: SetupContext = {
      attrs: instance.attrs,
      slots: instance.slots,
      emit: instance.emit,
    }
    const setupResult = setup(instance.props, setupContext)
    unsetCurrentInstance()
    if (isFunction(setupResult)) {
      instance.render = setupResult
    } else if (isObject(setupResult)) {
      instance.setupState = proxyRefs(setupResult)
    }
  }
  if (!instance.render) {
    instance.render = render
  }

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
  const { render = () => createVNode({}) } = instance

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

  const effect = new ReactiveEffect(componentFn, () => queueJob(update))
  update()
}
