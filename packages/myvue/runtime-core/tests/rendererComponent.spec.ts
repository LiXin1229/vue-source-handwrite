import { Fragment, h, nodeOps, render } from '@myvue/runtime-dom'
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
    expect(root.innerHTML).toBe('<span>foo</span>')
  })

  test('data is not used should not render component', async () => {
    const root = nodeOps.createElement('div')
    let renderCount = 0
    const Comp: any = {
      data() {
        return {
          count: 1,
        }
      },
      render() {
        renderCount++
        return h(Fragment, [h('button', { onClick: () => this.count++ }, 'update')])
      },
    }

    render(h(Comp), root)
    expect(renderCount).toBe(1)

    const button = root.querySelector('button')!
    button.dispatchEvent(new Event('click'))
    await Promise.resolve()
    expect(renderCount).toBe(1)
  })

  test('should create an Component with props', () => {
    const root = nodeOps.createElement('div')
    const Comp = {
      render: () => {
        return h('div')
      },
    }
    render(h(Comp, { id: 'foo', class: 'bar' }), root)

    expect(root.innerHTML).toBe(`<div id="foo" class="bar"></div>`)
  })

  test('should create an Component with direct text children', () => {
    const Comp = {
      render: () => {
        return h('div', 'test')
      },
    }
    const root = nodeOps.createElement('div')
    render(h(Comp, { id: 'foo', class: 'bar' }), root)
    expect(root.innerHTML).toBe(`<div id="foo" class="bar">test</div>`)
  })
})
