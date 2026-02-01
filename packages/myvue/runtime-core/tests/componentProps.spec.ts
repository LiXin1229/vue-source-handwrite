import { ComponentOptions, h, nodeOps, render } from '@myvue/runtime-dom'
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
})
