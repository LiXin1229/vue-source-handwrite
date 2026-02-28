import { isArray, PatchFlags } from '@myvue/shared'
import {
  AttributeNode,
  CompoundExpressionNode,
  createCallExpression,
  createCompoundExpression,
  createObjectExpression,
  createObjectProperty,
  createSimpleExpression,
  createVNodeCall,
  ExpressionNode,
  InterpolationNode,
  NodeTypes,
  Property,
  RootNode,
  SimpleExpressionNode,
  TemplateChildNode,
  TemplateTextChildNode,
  TextCallNode,
  VNodeCall,
} from './ast'
import { isText } from './utils'
import { CREATE_TEXT, TO_DISPLAY_STRING } from './runtimeHelpers'

export interface TransformContext {
  currentNode: RootNode | TemplateChildNode // 当前转化节点
  parent: RootNode | TemplateChildNode // 当前转化节点的父节点
  nodeTransforms: Array<
    (
      node: RootNode | TemplateChildNode,
      context: TransformContext
    ) => void | (() => void) | (() => void)[]
  > // 转化方法
  helpers: Map<symbol, number>
  helper: (name: symbol) => symbol
  removeHelper: (name: symbol) => void
}

export function transform(root: RootNode) {
  const context = createTransformContext(root)
  traverseNode(root, context)
  root.helpers = new Set([...context.helpers.keys()])
  console.log(root)
}

function createTransformContext(root: RootNode) {
  const context: TransformContext = {
    currentNode: root,
    parent: null,
    nodeTransforms: [transformElement, transformText, transformExpression],
    helpers: new Map(), // 创建帮助映射表，记录调用方法次数
    helper(name) {
      const count = context.helpers.get(name) || 0
      context.helpers.set(name, count + 1)
      return name
    },
    removeHelper(name) {
      const count = context.helpers.get(name)
      if (count) {
        const currentCount = count - 1
        if (!currentCount) {
          context.helpers.delete(name)
        } else {
          context.helpers.set(name, currentCount)
        }
      }
    },
  }
  return context
}

// function createRootCodegen(root: RootNode, context: TransformContext) {
//   let { children } = root
//   if (children.length == 1) {
//     const child = children[0]
//     if (child === null) return
//     if (child.type === NodeTypes.ELEMENT && child.codegenNode) {
//       const codegenNode = child.codegenNode
//       root.codegenNode = codegenNode
//       context.removeHelper(CREATE_ELEMENT_VNODE) // 不要创建元素
//       context.helper(OPEN_BLOCK)
//       context.helper(CREATE_ELEMENT_BLOCK) // 创建元素block就好了
//       root.codegenNode.isBlock = true // 只有一个元素节点，那么他就是block节点
//     } else {
//       root.codegenNode = child // 直接用里面的节点换掉
//     }
//   } else {
//     root.codegenNode = createVNodeCall(context, context.helper(FRAGMENT), undefined, root.children)
//     context.helper(OPEN_BLOCK)
//     context.helper(CREATE_ELEMENT_BLOCK)
//     root.codegenNode.isBlock = true // 增加block fragment
//   }
// }

function traverseNode(node: RootNode | TemplateChildNode, context: TransformContext) {
  if (node === null) return

  context.currentNode = node
  const exitFns = []
  const { nodeTransforms } = context
  for (let i = 0; i < nodeTransforms.length; i++) {
    const onExit = nodeTransforms[i](node, context) // 调用转化方法进行转化
    if (onExit) {
      if (isArray(onExit)) {
        exitFns.push(...onExit)
      } else {
        exitFns.push(onExit)
      }
    }
  }

  switch (node.type) {
    case NodeTypes.ELEMENT:
    case NodeTypes.ROOT:
      for (let i = 0; i < node.children.length; i++) {
        context.parent = node
        traverseNode(node.children[i], context)
      }
      break
    case NodeTypes.INTERPOLATION:
      context.helper(TO_DISPLAY_STRING)
  }

  context.currentNode = node
  let i = exitFns.length
  while (i--) {
    exitFns[i]()
  }
}

function transformElement(node: RootNode | TemplateChildNode, context: TransformContext) {
  if (node === null || node.type !== NodeTypes.ELEMENT) return

  return function postTransformElement() {
    let vnodeTag = `'${node.tag}'`
    let properties = []
    let props = node.props

    for (let i = 0; i < props.length; i++) {
      properties.push({
        key: props[i].name,
        value: props[i].value?.content,
      } as unknown as Property)
      // properties.push(createObjectProperty(props[i].name, createSimpleExpression('true')))
    }

    const propsExpression = props.length > 0 ? createObjectExpression(properties) : undefined

    let vnodeChildren: TemplateChildNode[] | TemplateTextChildNode | undefined = undefined
    if (node.children.length === 1) {
      const child = node.children[0]
      vnodeChildren = child as InterpolationNode
    } else {
      if (node.children.length > 0) {
        // 处理儿子节点
        vnodeChildren = node.children
      }
    }

    node.codegenNode = createVNodeCall(
      context,
      vnodeTag,
      propsExpression as VNodeCall['props'],
      vnodeChildren
    )
  }
}

function transformText(node: RootNode | TemplateChildNode, context: TransformContext) {
  if (node === null || !(node.type === NodeTypes.ELEMENT || node.type === NodeTypes.ROOT)) return

  return () => {
    const children = node.children
    let currentContainer: CompoundExpressionNode | undefined = undefined
    let hasText = false
    for (let i = 0; i < children.length; i++) {
      const child = children[i]
      if (isText(child)) {
        hasText = true
        for (let j = i + 1; j < children.length; j++) {
          const next = children[j]
          if (isText(next)) {
            if (!currentContainer) {
              // 合并表达式
              currentContainer = children[i] = createCompoundExpression([child], child.loc)
            }
            currentContainer.children.push(` + `, next)
            children.splice(j, 1)
            j--
          } else {
            currentContainer = undefined
            break
          }
        }
      }
    }

    if (hasText && children.length !== 1) {
      for (let i = 0; i < children.length; i++) {
        const child = children[i]
        if (child === null) continue
        if (isText(child) || child.type === NodeTypes.COMPOUND_EXPRESSION) {
          const callArgs = []
          callArgs.push(child)
          if (child.type !== NodeTypes.TEXT) {
            callArgs.push(PatchFlags.TEXT + '')
          }
          children[i] = {
            type: NodeTypes.TEXT_CALL,
            content: child,
            loc: child.loc,
            codegenNode: createCallExpression(context.helper(CREATE_TEXT), callArgs), // 创建表达式调用
          }
        }
      }
    }
  }
}

function transformExpression(node: RootNode | TemplateChildNode, context: TransformContext) {
  if (node === null || node.type !== NodeTypes.INTERPOLATION) return

  node.content = processExpression(node.content as SimpleExpressionNode)
}

function processExpression(node: SimpleExpressionNode): ExpressionNode {
  node.content = `_ctx.${node.content}`
  return node
}
