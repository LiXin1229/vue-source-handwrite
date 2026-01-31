import { h, nodeOps, render } from '@myvue/runtime-dom'
import { describe, expect, test } from 'vitest'

describe('renderer: component', () => {
  test('should update an Component tag which is already mounted', () => {
    const root = nodeOps.createElement('div')
    const Comp1 = {
      render: () => {
        return h('div', 'foo')
      },
    }
    render(h(Comp1), root)
    expect(root.innerHTML).toBe('<div>foo</div>')

    const Comp2 = {
      render: () => {
        return h('span', 'foo')
      },
    }
    render(h(Comp2), root)
    // expect(root.innerHTML).toBe('<span>foo</span>')
  })
})
