import { h, nodeOps, render } from '@myvue/runtime-dom'
import { beforeEach, describe, expect, test } from 'vitest'
// import { serializeInner, TestElement } from '@myvue/shared'
// const inner = (c: TestElement) => serializeInner(c)

function toSpan(content: any) {
  if (typeof content === 'string') {
    return h('span', content.toString())
  } else {
    return h('span', { key: content }, content.toString())
  }
}

describe('renderer: children', () => {
  test('old text -> new text', () => {
    const root = nodeOps.createElement('div')
    render(h('div', 'one'), root)
    expect(root.innerHTML).toBe('<div>one</div>')

    render(h('div', 'two'), root)
    expect(root.innerHTML).toBe('<div>two</div>')

    render(h('div', null), root)
    expect(root.innerHTML).toBe('<div></div>')

    render(null, root)
    expect(root.innerHTML).toBe('')
  })

  test('array children -> text children', () => {
    const root = nodeOps.createElement('div')
    render(h('div', [h('div')]), root)
    expect(root.innerHTML).toBe('<div><div></div></div>')

    render(h('div', 'hello'), root)
    expect(root.innerHTML).toBe('<div>hello</div>')
  })

  test('array children -> undefined', () => {
    const root = nodeOps.createElement('div')
    render(h('div', [h('div')]), root)
    expect(root.innerHTML).toBe('<div><div></div></div>')

    render(h('div', undefined), root)
    expect(root.innerHTML).toBe('<div></div>')
  })

  test('text children -> array children', () => {
    const root = nodeOps.createElement('div')
    render(h('div', 'hello'), root)
    expect(root.innerHTML).toBe('<div>hello</div>')

    render(h('div', [h('div')]), root)
    expect(root.innerHTML).toBe('<div><div></div></div>')
  })

  describe('renderer: keyed children', () => {
    let root: Element
    let elm
    const renderChildren = (arr: number[]) => {
      render(h('div', arr.map(toSpan)), root)
      return root.children[0] as Element
    }

    beforeEach(() => {
      root = nodeOps.createElement('div')
      render(h('div', { id: 1 }, 'hello'), root)
    })

    test('append', () => {
      elm = renderChildren([1])
      expect(elm.children.length).toBe(1)
      expect(elm.children[0].innerHTML).toBe('1')

      elm = renderChildren([1, 2, 3])
      expect(elm.children.length).toBe(3)
      expect(elm.children[0].innerHTML).toBe('1')
      expect(elm.children[1].innerHTML).toBe('2')
      expect(elm.children[2].innerHTML).toBe('3')
    })

    test('prepend', () => {
      elm = renderChildren([4, 5])
      expect(elm.children.length).toBe(2)

      elm = renderChildren([1, 2, 3, 4, 5])
      expect(elm.children.length).toBe(5)
      expect(elm.children[0].innerHTML).toBe('1')
      expect(elm.children[1].innerHTML).toBe('2')
      expect(elm.children[2].innerHTML).toBe('3')
    })

    test('remove from beginning', () => {
      elm = renderChildren([1, 2, 3, 4, 5])
      expect(elm.children.length).toBe(5)

      elm = renderChildren([3, 4, 5])
      expect(elm.children.length).toBe(3)
      expect(elm.children[0].innerHTML).toBe('3')
      expect(elm.children[1].innerHTML).toBe('4')
      expect(elm.children[2].innerHTML).toBe('5')
    })

    test('remove from end', () => {
      elm = renderChildren([1, 2, 3, 4, 5])
      expect(elm.children.length).toBe(5)

      elm = renderChildren([1, 2, 3])
      expect(elm.children.length).toBe(3)
      expect(elm.children[0].innerHTML).toBe('1')
      expect(elm.children[1].innerHTML).toBe('2')
      expect(elm.children[2].innerHTML).toBe('3')
    })

    test('remove from middle', () => {
      elm = renderChildren([1, 2, 3, 4, 5])
      expect(elm.children.length).toBe(5)

      elm = renderChildren([1, 2, 4, 5])
      expect(elm.children.length).toBe(4)
      expect(elm.children[0].innerHTML).toBe('1')
      expect(elm.children[1].innerHTML).toBe('2')
      expect(elm.children[2].innerHTML).toBe('4')
      expect(elm.children[3].innerHTML).toBe('5')
    })

    test('insert in middle', () => {
      elm = renderChildren([1, 2, 4, 5, 6])
      expect(elm.children.length).toBe(5)

      elm = renderChildren([1, 2, 3, 4, 5, 6])
      expect(elm.children.length).toBe(6)
      expect(elm.children[0].innerHTML).toBe('1')
      expect(elm.children[1].innerHTML).toBe('2')
      expect(elm.children[2].innerHTML).toBe('3')
      expect(elm.children[3].innerHTML).toBe('4')
      expect(elm.children[4].innerHTML).toBe('5')
      expect(elm.children[5].innerHTML).toBe('6')
    })

    test('insert at beginning and end', () => {
      elm = renderChildren([2, 3, 4])
      expect(elm.children.length).toBe(3)

      elm = renderChildren([1, 2, 3, 4, 5])
      expect(elm.children.length).toBe(5)
      expect(elm.children[0].innerHTML).toBe('1')
      expect(elm.children[1].innerHTML).toBe('2')
      expect(elm.children[2].innerHTML).toBe('3')
      expect(elm.children[3].innerHTML).toBe('4')
      expect(elm.children[4].innerHTML).toBe('5')
    })

    test('insert to empty parent', () => {
      elm = renderChildren([])
      expect(elm.children.length).toBe(0)

      elm = renderChildren([1, 2, 3, 4, 5])
      expect(elm.children.length).toBe(5)
      expect(elm.children[0].innerHTML).toBe('1')
      expect(elm.children[1].innerHTML).toBe('2')
      expect(elm.children[2].innerHTML).toBe('3')
      expect(elm.children[3].innerHTML).toBe('4')
      expect(elm.children[4].innerHTML).toBe('5')
    })

    test('remove all children from parent', () => {
      elm = renderChildren([1, 2, 3, 4, 5])
      expect(elm.children.length).toBe(5)

      render(h('div'), root)
      expect(elm.children.length).toBe(0)
    })

    test('moving single child forward', () => {
      elm = renderChildren([1, 2, 3, 4])
      expect(elm.children.length).toBe(4)

      elm = renderChildren([2, 3, 1, 4])
      expect(elm.children.length).toBe(4)
      expect(elm.children[0].innerHTML).toBe('2')
      expect(elm.children[1].innerHTML).toBe('3')
      expect(elm.children[2].innerHTML).toBe('1')
      expect(elm.children[3].innerHTML).toBe('4')

      // expect(elm.children[0].innerHTML).toBe('1')
      // expect(elm.children[1].innerHTML).toBe('2')
      // expect(elm.children[2].innerHTML).toBe('3')
      // expect(elm.children[3].innerHTML).toBe('4')
    })
  })
})
