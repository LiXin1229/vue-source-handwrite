import {
  baseParse,
  ConstantTypes,
  ElementNode,
  ElementTypes,
  InterpolationNode,
  Namespaces,
  NodeTypes,
  TextNode,
} from '@myvue/compiler-core'
import { describe, expect, test } from 'vitest'

describe('compiler: parse', () => {
  describe('Text', () => {
    test('simple text', () => {
      const ast = baseParse('simple text')
      const text = ast.children[0] as TextNode

      expect(text).toStrictEqual({
        type: NodeTypes.TEXT,
        content: 'simple text',
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 11, line: 1, column: 12 },
          source: 'simple text',
        },
      })
    })

    test('text <div>inner</div>', () => {
      const ast = baseParse('text <div>inner</div>')
      const text = ast.children[0] as TextNode

      expect(text).toStrictEqual({
        type: NodeTypes.TEXT,
        content: 'text ',
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 5, line: 1, column: 6 },
          source: 'text ',
        },
      })
    })

    test('line1\nline2', () => {
      const ast = baseParse('line1\nline2')
      const text = ast.children[0] as TextNode

      expect(text).toStrictEqual({
        type: NodeTypes.TEXT,
        content: 'line1\nline2',
        loc: {
          start: { line: 1, column: 1, offset: 0 },
          end: { line: 2, column: 6, offset: 11 },
          source: 'line1\nline2',
        },
      })
    })
  })

  describe('Interpolation', () => {
    test('{{message}}', () => {
      const ast = baseParse('{{message}}')
      const interpolation = ast.children[0] as InterpolationNode

      expect(interpolation).toStrictEqual({
        type: NodeTypes.INTERPOLATION,
        content: {
          type: NodeTypes.SIMPLE_EXPRESSION,
          content: `message`,
          isStatic: false,
          constType: ConstantTypes.NOT_CONSTANT,
          loc: {
            start: { offset: 2, line: 1, column: 3 },
            end: { offset: 9, line: 1, column: 10 },
            source: 'message',
          },
        },
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 11, line: 1, column: 12 },
          source: '{{message}}',
        },
      })
    })

    test('{{message  }}', () => {
      const ast = baseParse('{{message  }}')
      const interpolation = ast.children[0] as InterpolationNode

      expect(interpolation).toStrictEqual({
        type: NodeTypes.INTERPOLATION,
        content: {
          type: NodeTypes.SIMPLE_EXPRESSION,
          content: `message`,
          isStatic: false,
          constType: ConstantTypes.NOT_CONSTANT,
          loc: {
            start: { offset: 2, line: 1, column: 3 },
            end: { offset: 9, line: 1, column: 10 },
            source: 'message',
          },
        },
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 13, line: 1, column: 14 },
          source: '{{message  }}',
        },
      })
    })

    test('it can have tag-like notation', () => {
      const ast = baseParse('{{ a<b }}')
      const interpolation = ast.children[0] as InterpolationNode

      expect(interpolation).toStrictEqual({
        type: NodeTypes.INTERPOLATION,
        content: {
          type: NodeTypes.SIMPLE_EXPRESSION,
          content: `a<b`,
          isStatic: false,
          constType: ConstantTypes.NOT_CONSTANT,
          loc: {
            start: { offset: 3, line: 1, column: 4 },
            end: { offset: 6, line: 1, column: 7 },
            source: 'a<b',
          },
        },
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 9, line: 1, column: 10 },
          source: '{{ a<b }}',
        },
      })
    })
  })

  describe('Element', () => {
    test('<div>hello</div>', () => {
      const ast = baseParse('<div>hello</div>')
      const element = ast.children[0] as ElementNode

      expect(element).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [],
        children: [
          {
            type: NodeTypes.TEXT,
            content: 'hello',
            loc: {
              start: { offset: 5, line: 1, column: 6 },
              end: { offset: 10, line: 1, column: 11 },
              source: 'hello',
            },
          },
        ],
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 16, line: 1, column: 17 },
          source: '<div>hello</div>',
        },
      })
    })

    test('left<div>hello</div>right', () => {
      const ast = baseParse('left<div>hello</div>right')
      const left = ast.children[0] as ElementNode
      const mid = ast.children[1] as ElementNode
      const right = ast.children[2] as ElementNode

      expect(left).toStrictEqual({
        type: NodeTypes.TEXT,
        content: 'left',
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 4, line: 1, column: 5 },
          source: 'left',
        },
      })
      expect(mid).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [],
        children: [
          {
            type: NodeTypes.TEXT,
            content: 'hello',
            loc: {
              start: { offset: 9, line: 1, column: 10 },
              end: { offset: 14, line: 1, column: 15 },
              source: 'hello',
            },
          },
        ],
        loc: {
          start: { offset: 4, line: 1, column: 5 },
          end: { offset: 20, line: 1, column: 21 },
          source: '<div>hello</div>',
        },
      })
      expect(right).toStrictEqual({
        type: NodeTypes.TEXT,
        content: 'right',
        loc: {
          start: { offset: 20, line: 1, column: 21 },
          end: { offset: 25, line: 1, column: 26 },
          source: 'right',
        },
      })
    })

    test('<div></div >', () => {
      const ast = baseParse('<div></div >')
      const element = ast.children[0] as ElementNode

      expect(element).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [],
        children: [],
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 12, line: 1, column: 13 },
          source: '<div></div >',
        },
      })
    })

    test('<div><p>hello</p></div>', () => {
      const ast = baseParse('<div><p>hello</p></div>')
      const element = ast.children[0] as ElementNode

      expect(element).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [],
        children: [
          {
            type: NodeTypes.ELEMENT,
            ns: Namespaces.HTML,
            tag: 'p',
            tagType: ElementTypes.ELEMENT,
            codegenNode: undefined,
            props: [],
            children: [
              {
                type: NodeTypes.TEXT,
                content: 'hello',
                loc: {
                  start: { offset: 8, line: 1, column: 9 },
                  end: { offset: 13, line: 1, column: 14 },
                  source: 'hello',
                },
              },
            ],
            loc: {
              start: { offset: 5, line: 1, column: 6 },
              end: { offset: 17, line: 1, column: 18 },
              source: '<p>hello</p>',
            },
          },
        ],
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 23, line: 1, column: 24 },
          source: '<div><p>hello</p></div>',
        },
      })
    })

    test('<div/>after', () => {
      const ast = baseParse('<div/>after')
      const element = ast.children[0] as ElementNode

      expect(element).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [],
        children: [],
        isSelfClosing: true,
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 6, line: 1, column: 7 },
          source: '<div/>',
        },
      })
    })

    test('<div>{{ name }}</div>', () => {
      const ast = baseParse('<div>{{ name }}</div>')
      const element = ast.children[0] as ElementNode

      expect(element).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [],
        children: [
          {
            type: NodeTypes.INTERPOLATION,
            content: {
              type: NodeTypes.SIMPLE_EXPRESSION,
              content: 'name',
              isStatic: false,
              constType: ConstantTypes.NOT_CONSTANT,
              loc: {
                start: { offset: 8, line: 1, column: 9 },
                end: { offset: 12, line: 1, column: 13 },
                source: 'name',
              },
            },
            loc: {
              start: { offset: 5, line: 1, column: 6 },
              end: { offset: 15, line: 1, column: 16 },
              source: '{{ name }}',
            },
          },
        ],
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 21, line: 1, column: 22 },
          source: '<div>{{ name }}</div>',
        },
      })
    })

    test('<div>{{ name }}</div>', () => {
      const ast = baseParse('<div> {{ name }} </div>')
      const element = ast.children[0] as ElementNode

      expect(element).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [],
        children: [
          {
            type: NodeTypes.INTERPOLATION,
            content: {
              type: NodeTypes.SIMPLE_EXPRESSION,
              content: 'name',
              isStatic: false,
              constType: ConstantTypes.NOT_CONSTANT,
              loc: {
                start: { offset: 9, line: 1, column: 10 },
                end: { offset: 13, line: 1, column: 14 },
                source: 'name',
              },
            },
            loc: {
              start: { offset: 6, line: 1, column: 7 },
              end: { offset: 16, line: 1, column: 17 },
              source: '{{ name }}',
            },
          },
        ],
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 23, line: 1, column: 24 },
          source: '<div> {{ name }} </div>',
        },
      })
    })

    test('<div><p>p1</p><p>p2</p></div>', () => {
      const ast = baseParse('<div><p>p1</p><p>p2</p></div>')
      const element = ast.children[0] as ElementNode

      expect(element).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [],
        children: [
          {
            type: NodeTypes.ELEMENT,
            ns: Namespaces.HTML,
            tag: 'p',
            tagType: ElementTypes.ELEMENT,
            codegenNode: undefined,
            props: [],
            children: [
              {
                type: NodeTypes.TEXT,
                content: 'p1',
                loc: {
                  start: { offset: 8, line: 1, column: 9 },
                  end: { offset: 10, line: 1, column: 11 },
                  source: 'p1',
                },
              },
            ],
            loc: {
              start: { offset: 5, line: 1, column: 6 },
              end: { offset: 14, line: 1, column: 15 },
              source: '<p>p1</p>',
            },
          },
          {
            type: NodeTypes.ELEMENT,
            ns: Namespaces.HTML,
            tag: 'p',
            tagType: ElementTypes.ELEMENT,
            codegenNode: undefined,
            props: [],
            children: [
              {
                type: NodeTypes.TEXT,
                content: 'p2',
                loc: {
                  start: { offset: 17, line: 1, column: 18 },
                  end: { offset: 19, line: 1, column: 20 },
                  source: 'p2',
                },
              },
            ],
            loc: {
              start: { offset: 14, line: 1, column: 15 },
              end: { offset: 23, line: 1, column: 24 },
              source: '<p>p2</p>',
            },
          },
        ],
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 29, line: 1, column: 30 },
          source: '<div><p>p1</p><p>p2</p></div>',
        },
      })
    })
  })

  describe('Attribute', () => {
    test('<div class="c"></div>', () => {
      const ast = baseParse('<div class="c"></div>')
      const element = ast.children[0] as ElementNode

      expect(element).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [
          {
            type: NodeTypes.ATTRIBUTE,
            name: 'class',
            value: {
              type: NodeTypes.TEXT,
              content: 'c',
              loc: {
                start: { offset: 11, line: 1, column: 12 },
                end: { offset: 14, line: 1, column: 15 },
                source: '"c"',
              },
            },
            loc: {
              start: { offset: 5, line: 1, column: 6 },
              end: { offset: 14, line: 1, column: 15 },
              source: 'class="c"',
            },
          },
        ],
        children: [],
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 21, line: 1, column: 22 },
          source: '<div class="c"></div>',
        },
      })
    })

    test('<div class="c" id=a></div>', () => {
      const ast = baseParse('<div class="c" id=a></div>')
      const element = ast.children[0] as ElementNode

      expect(element).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [
          {
            type: NodeTypes.ATTRIBUTE,
            name: 'class',
            value: {
              type: NodeTypes.TEXT,
              content: 'c',
              loc: {
                start: { offset: 11, line: 1, column: 12 },
                end: { offset: 14, line: 1, column: 15 },
                source: '"c"',
              },
            },
            loc: {
              start: { offset: 5, line: 1, column: 6 },
              end: { offset: 14, line: 1, column: 15 },
              source: 'class="c"',
            },
          },
          {
            type: NodeTypes.ATTRIBUTE,
            name: 'id',
            value: {
              type: NodeTypes.TEXT,
              content: 'a',
              loc: {
                start: { offset: 18, line: 1, column: 19 },
                end: { offset: 19, line: 1, column: 20 },
                source: 'a',
              },
            },
            loc: {
              start: { offset: 15, line: 1, column: 16 },
              end: { offset: 19, line: 1, column: 20 },
              source: 'id=a',
            },
          },
        ],
        children: [],
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 26, line: 1, column: 27 },
          source: '<div class="c" id=a></div>',
        },
      })
    })

    test('<div able></div>', () => {
      const ast = baseParse('<div able></div>')
      const element = ast.children[0] as ElementNode

      expect(element).toStrictEqual({
        type: NodeTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'div',
        tagType: ElementTypes.ELEMENT,
        codegenNode: undefined,
        props: [
          {
            type: NodeTypes.ATTRIBUTE,
            name: 'able',
            value: undefined,
            loc: {
              start: { offset: 5, line: 1, column: 6 },
              end: { offset: 9, line: 1, column: 10 },
              source: 'able',
            },
          },
        ],
        children: [],
        loc: {
          start: { offset: 0, line: 1, column: 1 },
          end: { offset: 16, line: 1, column: 17 },
          source: '<div able></div>',
        },
      })
    })
  })
})
