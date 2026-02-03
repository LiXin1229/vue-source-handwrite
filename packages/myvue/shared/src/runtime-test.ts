import { isArray, isOn } from './general'

export enum TestNodeTypes {
  TEXT = 'text',
  ELEMENT = 'element',
  COMMENT = 'comment',
}

export enum NodeOpTypes {
  CREATE = 'create',
  INSERT = 'insert',
  REMOVE = 'remove',
  SET_TEXT = 'setText',
  SET_ELEMENT_TEXT = 'setElementText',
  PATCH = 'patch',
}

export interface TestElement {
  id: number
  type: TestNodeTypes.ELEMENT
  parentNode: TestElement | null
  tag: string
  children: TestNode[]
  props: Record<string, any>
  eventListeners: Record<string, Function | Function[]> | null
}

export type TestNode = TestElement | TestText | TestComment

export interface TestText {
  id: number
  type: TestNodeTypes.TEXT
  parentNode: TestElement | null
  text: string
}

export interface TestComment {
  id: number
  type: TestNodeTypes.COMMENT
  parentNode: TestElement | null
  text: string
}

export function serialize(node: TestNode, indent: number = 0, depth: number = 0): string {
  if (node.type === TestNodeTypes.ELEMENT) {
    return serializeElement(node, indent, depth)
  } else {
    return serializeText(node, indent, depth)
  }
}

export function serializeInner(node: TestElement, indent: number = 0, depth: number = 0) {
  const newLine = indent ? `\n` : ``
  return node.children.length
    ? newLine + node.children.map((c) => serialize(c, indent, depth + 1)).join(newLine) + newLine
    : ``
}

function serializeElement(node: TestElement, indent: number, depth: number): string {
  const props = Object.keys(node.props)
    .map((key) => {
      const value = node.props[key]
      return isOn(key) || value == null
        ? ``
        : value === ``
          ? key
          : `${key}=${JSON.stringify(value)}`
    })
    .filter(Boolean)
    .join(' ')
  const padding = indent ? ` `.repeat(indent).repeat(depth) : ``
  return (
    `${padding}<${node.tag}${props ? ` ${props}` : ``}>` +
    `${serializeInner(node, indent, depth)}` +
    `${padding}</${node.tag}>`
  )
}

function serializeText(node: TestText | TestComment, indent: number, depth: number): string {
  const padding = indent ? ` `.repeat(indent).repeat(depth) : ``
  return padding + (node.type === TestNodeTypes.COMMENT ? `<!--${node.text}-->` : node.text)
}

export function triggerEvent(el: TestElement, event: string, payload: any[] = []) {
  const { eventListeners } = el
  if (eventListeners) {
    const listener = eventListeners[event]
    if (listener) {
      if (isArray(listener)) {
        for (let i = 0; i < listener.length; i++) {
          listener[i](...payload)
        }
      } else {
        listener(...payload)
      }
    }
  }
}
