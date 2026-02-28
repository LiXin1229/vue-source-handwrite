import { isString } from '@myvue/shared'
import {
  AttributeNode,
  ConstantTypes,
  ElementNode,
  ElementTypes,
  ExpressionNode,
  InterpolationNode,
  Namespaces,
  NodeTypes,
  Position,
  RootNode,
  TemplateChildNode,
  TextNode,
} from './ast'

type Context = {
  line: number
  column: number
  offset: number
  source: string
  originalSource: string
}

export function baseParse(template: string) {
  const context = createParserContext(template)
  const start = getCursor(context)
  const children = parseChildren(context)
  const root = createRoot(children, context.originalSource)
  root.loc = getSelection(context, start)
  return root
}

function createParserContext(content: string): Context {
  return {
    line: 1, // 当前行号（从1开始）
    column: 1, // 当前列号（从1开始）
    offset: 0, // 当前字符在整个原始字符串中的偏移量（从0开始） -> 光标处
    source: content, // source会不停的被截取
    originalSource: content, // 原始内容
  }
}

function createRoot(children: TemplateChildNode[], source = ''): RootNode {
  return {
    type: NodeTypes.ROOT,
    source: source,
    children: children,
    loc: undefined!,
  }
}

function isEnd(context: Context) {
  const source = context.source
  if (context.source.startsWith('</')) {
    // 如果遇到结束标签说明没有子节点
    return true
  }
  return source === ''
}

function parseChildren(context: Context) {
  const children: TemplateChildNode[] = []
  while (!isEnd(context)) {
    let node!: TemplateChildNode
    const s = context.source

    if (s.startsWith('{{')) {
      // interpolation
      node = parseInterpolation(context)
    } else if (s[0] === '<') {
      // element
      node = parseElement(context)
    } else {
      // text
      node = parseText(context)
    }

    children.push(node)
  }
  return children
}

function parseInterpolation(context: Context) {
  const start = getCursor(context) // start: '{{  message  }}' 左侧开头位置
  const closeIndex = context.source.indexOf('}}', 2) // closeIndex: '{{  message  }}' 左边闭合大括号的下标
  const preTrimLength = closeIndex - 2 // '  message  ' 的长度: 11
  advanceContext(context, '{{') // context.source: '  message  }}'

  const preTrimContent = context.source.slice(0, preTrimLength) // preTrimContent: '  message  '
  const content = preTrimContent.trim() // content: 'message'

  const startOffest = preTrimContent.indexOf(content)
  if (startOffest > 0) {
    // 有空格，跳过空格
    advanceContext(context, startOffest)
  }
  const innerStart = getCursor(context)
  advanceContext(context, content.length)

  const contentNode: ExpressionNode = {
    type: NodeTypes.SIMPLE_EXPRESSION,
    isStatic: false,
    constType: ConstantTypes.NOT_CONSTANT,
    content,
    loc: getSelection(context, innerStart),
  }

  advanceContext(context, preTrimLength - content.length - startOffest)
  advanceContext(context, '}}')

  const node: InterpolationNode = {
    type: NodeTypes.INTERPOLATION,
    content: contentNode,
    loc: getSelection(context, start),
  }
  advanceSpaces(context)
  return node
}

function parseElement(context: Context) {
  const element = parseTag(context)
  const children = element?.isSelfClosing === true ? [] : parseChildren(context) // 只剩下 '</p></div>' 时 parseChildren 返回 []

  const startTag = element?.tag
  if (context.source.startsWith('</')) {
    // 处理结束标签 '</p></div>'
    const endTag = parseTag(context)?.tag
    if (startTag !== endTag) {
      console.error(`Missing end tag for <${startTag}>`)
    }
  }

  if (element) {
    element.children = children
    element.loc = getSelection(context, element.loc.start) // 更新标签结束位置
  }

  return element
}

function parseTag(context: Context) {
  const start = getCursor(context)
  const match = /^<\/?([a-z][^ \t\r\n/>]*)/.exec(context.source) // 1: <div>  2: <div >  3: <div />  4: <svg:circle />  5: </div>
  if (match) {
    // console.log(match) // ['<div', 'div']
    const tag = match[1]
    advanceContext(context, match[0].length)
    advanceSpaces(context)

    const props = parseAttributes(context)

    const isSelfClosing = context.source.startsWith('/>')
    if (isSelfClosing) {
      advanceContext(context, '/>')
      return createSelfClosingElement(context, tag, start)
    } else {
      advanceContext(context, '>')
    }
    advanceSpaces(context)

    const node: ElementNode = {
      type: NodeTypes.ELEMENT,
      tagType: ElementTypes.ELEMENT,
      tag: tag,
      props: props,
      children: [],
      loc: getSelection(context, start),
      codegenNode: undefined,
      ns: Namespaces.HTML,
    }
    return node
  } else {
    console.error('Invalid tag syntax')
    advanceContext(context, '<')
    return null
  }
}

function createSelfClosingElement(context: Context, tag: string, start: Position) {
  const node: ElementNode = {
    type: NodeTypes.ELEMENT,
    tagType: ElementTypes.ELEMENT,
    tag: tag,
    props: [],
    children: [],
    loc: getSelection(context, start),
    codegenNode: undefined,
    isSelfClosing: true,
    ns: Namespaces.HTML,
  }
  return node
}

function parseAttributes(context: Context) {
  const props: AttributeNode[] = []
  if (context.source.startsWith('/')) {
    return props
  }
  while (context.source.length > 0 && !context.source.startsWith('>')) {
    const attr = parseAttribute(context) // source: 'class = "c"></div>'
    if (attr) props.push(attr)
    advanceSpaces(context)
  }
  return props
}

function parseAttribute(context: Context) {
  const start = getCursor(context) // source: 'class = "c"></div>'
  const match = /^[^\t\r\n\f />][^\t\r\n\f />=]*/.exec(context.source)
  if (match) {
    const name = match[0]
    advanceContext(context, name.length)

    // source:  = "c"></div>
    let value
    if (/^[\t\r\n\f ]*=/.test(context.source)) {
      // 删除空格 等号
      advanceSpaces(context) // 删空格
      advanceContext(context, 1) // 删等号
      advanceSpaces(context) // 删空格
      value = parseAttributeValue(context) // "c"></div>
    }

    const node: AttributeNode = {
      type: NodeTypes.ATTRIBUTE,
      name: name,
      value: value,
      loc: getSelection(context, start),
    }
    advanceSpaces(context)
    return node
  } else {
    return null
  }
}

function parseAttributeValue(context: Context) {
  const start = getCursor(context)
  let content: string = ''

  const quote = context.source[0]
  const isQuoteed = quote === '"' || quote === "'"
  if (isQuoteed) {
    advanceContext(context, 1) // source: 'c"></div>'
    const endQuoteIndex = context.source.indexOf(quote)
    if (endQuoteIndex === -1) {
      console.error(`Missing closing quote for attribute value`)
      content = context.source
      advanceContext(context, context.source.length)
    } else {
      content = context.source.slice(0, endQuoteIndex)
      advanceContext(context, endQuoteIndex + 1) // 跳过内容 + 结尾引号
    }
  } else {
    // 无引号：读取直到遇到空格、>, =, /, 或字符串结束
    let i = 0
    while (i < context.source.length) {
      const char = context.source[i]
      if (/[\s/>=]/.test(char)) {
        break
      }
      content += char
      i++
    }
    advanceContext(context, content.length)
  }

  const value: TextNode = {
    type: NodeTypes.TEXT,
    content: content,
    loc: getSelection(context, start),
  }
  return value
}

function parseText(context: Context) {
  const tokens = ['<', '{{']
  let endIndex = context.source.length

  for (const token of tokens) {
    const index = context.source.indexOf(token, 1) // 找到最近的 特殊字符(tokens) 的下标
    if (index !== -1 && index < endIndex) {
      endIndex = index
    }
  } // text<div></div> -> [0,4) 是 text

  const content = context.source.slice(0, endIndex)
  const start = getCursor(context)
  advanceContext(context, endIndex)

  const node: TextNode = {
    type: NodeTypes.TEXT,
    content: content,
    loc: getSelection(context, start),
  }
  return node
}

function advanceContext(context: Context, lengthOrString: number | string) {
  const endIndex = isString(lengthOrString) ? lengthOrString.length : lengthOrString
  let linesCount = 0
  let linePos = -1 // 起始行开始位置
  for (let i = 0; i < endIndex; i++) {
    if (context.source.charCodeAt(i) === 10) {
      // 遇到\n就增加一行
      linesCount++
      linePos = i // 记录换行后的位置
    }
  }
  context.offset += endIndex
  context.line += linesCount
  // 计算列数，如果无换行,则直接在原列基础 + 文本末尾位置，否则 总位置减去换行后的位置
  context.column = linePos == -1 ? context.column + endIndex : endIndex - linePos
  context.source = context.source.slice(endIndex)
}

function advanceSpaces(context: Context) {
  const match = /^[ \t\r\n]+/.exec(context.source)
  if (match) {
    advanceContext(context, match[0].length)
  }
}

// 获取当前位置
function getCursor(context: Context) {
  let { line, column, offset } = context
  return { line, column, offset }
}

// 获取元素位置
function getSelection(context: Context, start: Position) {
  const end = getCursor(context)
  return {
    start: start,
    end: end,
    source: context.originalSource.slice(start.offset, end.offset),
  }
}
