import { h, nodeOps, render } from '@myvue/runtime-dom'
import { describe, expect, test } from 'vitest'
// import { serializeInner, TestElement } from '@myvue/shared'
// const inner = (c: TestElement) => serializeInner(c)

describe('renderer: children', () => {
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
})
