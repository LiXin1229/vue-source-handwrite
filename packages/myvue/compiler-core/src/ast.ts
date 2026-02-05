export type Namespace = number

export enum Namespaces {
  HTML,
  SVG,
  MATH_ML,
}

export enum NodeTypes {
  ROOT, // 根节点
  ELEMENT, // 元素节点
  TEXT, // 元素节点
  COMMENT, // 注释节点
  SIMPLE_EXPRESSION, // 简单表达式: count + 1
  INTERPOLATION, // 插值节点: {{ xxx }}
  ATTRIBUTE, // 静态属性
  DIRECTIVE, // 指令节点

  // containers
  COMPOUND_EXPRESSION, // 复合表达式
  IF, // v-if 容器
  IF_BRANCH, // v-if 分支
  FOR, // v-for 循环
  TEXT_CALL, // 文本调用优化

  // codegen
  VNODE_CALL, // 虚拟节点调用: 几乎所有元素/组件最终都会转为此类型
  JS_CALL_EXPRESSION, // JS 函数调用
  JS_OBJECT_EXPRESSION,
  JS_PROPERTY,
  JS_ARRAY_EXPRESSION,
  JS_FUNCTION_EXPRESSION,
  JS_CONDITIONAL_EXPRESSION,
  JS_CACHE_EXPRESSION,
}

export enum ConstantTypes {
  NOT_CONSTANT = 0,
  CAN_SKIP_PATCH,
  CAN_HOIST,
  CAN_STRINGIFY,
}

export enum ElementTypes {
  ELEMENT,
  COMPONENT,
  SLOT,
  TEMPLATE,
}

export interface Node {
  type: NodeTypes
  loc: SourceLocation
}

export interface SourceLocation {
  start: Position
  end: Position
  source: string
}

export interface Position {
  offset: number // from start of file
  line: number
  column: number
}

export type TemplateChildNode =
  | TextNode
  | InterpolationNode
  | CompoundExpressionNode
  | ElementNode
  | null

export interface RootNode extends Node {
  type: NodeTypes.ROOT
  source: string
  children: TemplateChildNode[]
}

export interface TextNode extends Node {
  type: NodeTypes.TEXT
  content: string
}

export interface AttributeNode extends Node {
  type: NodeTypes.ATTRIBUTE
  name: string
  // nameLoc: SourceLocation
  value: TextNode | undefined
}

export interface SimpleExpressionNode extends Node {
  type: NodeTypes.SIMPLE_EXPRESSION
  content: string
  isStatic: boolean
  constType: ConstantTypes
}

export interface CompoundExpressionNode extends Node {
  type: NodeTypes.COMPOUND_EXPRESSION
  content: string
}

export type ExpressionNode = SimpleExpressionNode | CompoundExpressionNode

export interface InterpolationNode extends Node {
  type: NodeTypes.INTERPOLATION
  content: ExpressionNode
}

export interface BaseElementNode extends Node {
  type: NodeTypes.ELEMENT
  ns: Namespace
  tag: string
  tagType: ElementTypes
  props: Array<AttributeNode>
  children: TemplateChildNode[]
  isSelfClosing?: boolean
}

export type ElementNode = PlainElementNode

export interface PlainElementNode extends BaseElementNode {
  tagType: ElementTypes.ELEMENT
  codegenNode: undefined
}
