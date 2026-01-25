import { nodeOps } from './nodeOps'
import { patchProp } from './patchProp'
// import { createRenderer } from '@vue/runtime-core' // 展示使用 vue源码 的 createRenderer

const rendererOptions = Object.assign({ patchProp }, nodeOps)

export { rendererOptions, patchProp }

export function render() {
  // createRenderer(rendererOptions as any)
}
