import { RendererOptions } from '@myvue/runtime-core'

const doc = (typeof document !== 'undefined' ? document : null) as Document

export const nodeOps: Omit<RendererOptions, 'patchProp'> = {
  // 将一个子节点插入到父节点中，可选地在某个“锚点”（anchor）之前插入
  // anchor：可选的参考节点。如果提供，则 child 会插入到 anchor 之前；否则插到末尾（因为 insertBefore(..., null) 等价于 appendChild）
  insert: (child, parent, anchor) => {
    parent.insertBefore(child, anchor || null)
  },

  // 移除一个子节点
  remove: (child) => {
    const parent = child.parentNode
    if (parent) parent.removeChild()
  },

  // 创建一个 DOM 元素节点
  createElement(type) {
    return document.createElement(type)
  },

  // 创建一个文本节点
  createText: (text) => doc.createTextNode(text),

  // 更新文本节点内容
  setText: (node, text) => {
    node.nodeValue = text
  },

  // 设置元素节点的全部文本内容
  setElementText(el, text) {
    el.textContent = text
  },

  // 获取父节点
  parentNode: (node) => node.parentNode as Element | null,
}
