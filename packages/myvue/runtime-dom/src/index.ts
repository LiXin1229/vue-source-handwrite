import { nodeOps } from './nodeOps'
import { patchProp } from './patchProp'
// import { createRenderer } from '@vue/runtime-core' // 展示使用 vue源码 的 createRenderer
import {
  Component,
  createRenderer,
  Renderer,
  RendererElement,
  RendererNode,
  RendererOptions,
  VNode,
} from '@myvue/runtime-core'

const rendererOptions: RendererOptions<Node, Element> = Object.assign({ patchProp }, nodeOps)

export { rendererOptions, patchProp, nodeOps }
export * from '@myvue/runtime-core'

let renderer: Renderer<Element>

function ensureRenderer() {
  return renderer || (renderer = createRenderer<Node, Element>(rendererOptions))
}

export function render(vnode: VNode | null, container: Element) {
  return ensureRenderer().render(vnode, container)
}
