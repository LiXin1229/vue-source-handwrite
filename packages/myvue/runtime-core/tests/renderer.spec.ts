import { h, nodeOps, render, Text, Fragment } from '@myvue/runtime-dom'
import { describe, expect, test } from 'vitest'

describe('render', () => {
  test('Text', () => {
    const root = nodeOps.createElement('div')
    render(h(Text, 'hello'), root)
    expect(root.innerHTML).toBe('hello')

    render(h(Text, 'world'), root)
    expect(root.innerHTML).toBe('world')

    render(null, root)
    expect(root.innerHTML).toBe('')
  })

  test('Fragment', () => {
    const root = nodeOps.createElement('div')
    render(h(Fragment, [h('div', '1'), h('div', '2')]), root)
    expect(root.innerHTML).toBe('<div>1</div><div>2</div>')

    render(null, root)
    expect(root.innerHTML).toBe('')
  })

  test('Fragment with text', () => {
    const root = nodeOps.createElement('div')
    render(h(Fragment, [h(Text, '1'), h(Text, '2')]), root)
    expect(root.innerHTML).toBe('12')

    render(h(Fragment, ['1', '2']), root)
    expect(root.innerHTML).toBe('12')
  })
})
