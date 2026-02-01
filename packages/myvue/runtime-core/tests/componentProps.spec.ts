import { ComponentOptions, Fragment, h, nodeOps, render } from '@myvue/runtime-dom'
import { describe, expect, test } from 'vitest'

describe('component props', () => {
  test('componentPublicInstance', async () => {
    const root = nodeOps.createElement('div')
    let count: any
    let props: any
    let attrs: any
    let proxy: any
    const Comp: any = {
      data() {
        return {
          count: 20,
        }
      },
      props: {
        id: Number,
      },
      render() {
        count = this.count
        props = this.$props
        attrs = this.$attrs
        proxy = this
        return h('div', 'foo')
      },
    }
    render(h(Comp, { id: 10, username: 'isomer', date: '2026-1-31' }), root)

    expect(count).toBe(20)
    expect(props).toEqual({
      id: 10,
    })
    expect(attrs).toEqual({
      username: 'isomer',
      date: '2026-1-31',
    })
    expect(proxy.id).toBe(10)

    proxy.count = 21
    await Promise.resolve()
    expect(count).toBe(21)
  })

  test('data can get props and attrs', () => {
    const root = nodeOps.createElement('div')
    let props: any
    let attrs: any
    const Comp: any = {
      data() {
        props = this.$props
        attrs = this.$attrs
        return {
          count: 20,
        }
      },
      props: {
        id: Number,
      },
      render() {
        return h('div', 'foo')
      },
    }
    render(h(Comp, { id: 10, username: 'isomer', date: '2026-1-31' }), root)

    expect(props).toEqual({ id: 10 })
    expect(attrs).toEqual({ username: 'isomer', date: '2026-1-31' })
  })

  test('props are reactivity', async () => {
    const root = nodeOps.createElement('div')

    const parent: any = {
      data() {
        return {
          count: 1,
        }
      },
      render() {
        return h(Fragment, [
          h(
            'button',
            {
              onClick: () => {
                this.count++
              },
            },
            'count++'
          ),
          h(child, { count: this.count }),
        ])
      },
    }

    let count: any
    const child: any = {
      props: {
        count: Number,
      },
      render() {
        count = this.count
        return h('div', this.count)
      },
    }

    render(h(parent), root)
    expect(count).toBe(1)

    const button = root.querySelector('button')!
    button.dispatchEvent(new Event('click')) // 触发 onClick
    await Promise.resolve()
    expect(count).toBe(2)

    button.dispatchEvent(new Event('click')) // 触发 onClick
    await Promise.resolve()
    expect(count).toBe(3)
  })

  test('mount component with data and render', () => {
    const root = nodeOps.createElement('div')
    let renderCount = 0

    const Comp: any = {
      data() {
        return { msg: 'Hello' }
      },
      render() {
        renderCount++
        return h('div', this.msg)
      },
    }

    render(h(Comp), root)

    expect(renderCount).toBe(1)
    expect(root.children[0].textContent).toBe('Hello')
  })

  test('child should not re-render if props unchanged', async () => {
    const root = nodeOps.createElement('div')
    let parentRenderCount = 0
    let childRenderCount = 0

    const Parent: any = {
      data() {
        return { count: 1, other: 0 }
      },
      render() {
        parentRenderCount++
        return h(Fragment, [
          h('button', { onClick: () => this.other++ }, 'update' + this.other),
          h(Child, { value: this.count }), // count 始终为 1
        ])
      },
    }

    const Child: any = {
      props: { value: Number },
      render() {
        childRenderCount++
        return h('div', this.value)
      },
    }

    render(h(Parent), root)
    expect(parentRenderCount).toBe(1)
    expect(childRenderCount).toBe(1)

    const button = root.querySelector('button')!
    button.dispatchEvent(new Event('click'))
    await Promise.resolve()

    expect(parentRenderCount).toBe(2)
    expect(childRenderCount).toBe(1) // ✅ 未重新渲染
  })
})
