import { createVNode, h } from '@myvue/runtime-core'
import { describe, expect, test, vi } from 'vitest'

describe('renderer: h', () => {
  test('type only', () => {
    expect(h('div')).toMatchObject(createVNode('div'))
  })

  test('type + props', () => {
    expect(h('div', { id: 'foo' })).toMatchObject(createVNode('div', { id: 'foo' }))
  })

  test('type + omit props', () => {
    // array
    expect(h('div', ['foo'])).toMatchObject(createVNode('div', null, ['foo']))

    // default slot
    // const Component = { template: '<br />' }
    // const slot = () => {}
    // expect(h(Component, slot)).toMatchObject(createVNode(Component, null, slot))

    // single vnode
    const vnode = h('div')
    expect(h('div', vnode)).toMatchObject(createVNode('div', null, [vnode]))

    // text
    expect(h('div', 'foo')).toMatchObject(createVNode('div', null, 'foo'))
  })

  test('type + props + children', () => {
    // array
    expect(h('div', {}, ['foo'])).toMatchObject(createVNode('div', {}, ['foo']))

    // slots
    // const slots = {} as RawSlots
    // expect(h('div', {}, slots)).toMatchObject(createVNode('div', {}, slots))
    // const Component = { template: '<br />' }
    // expect(h(Component, {}, slots)).toMatchObject(
    //   createVNode(Component, {}, slots),
    // )

    // default slot
    // const slot = () => {}
    // expect(h(Component, {}, slot)).toMatchObject(
    //   createVNode(Component, {}, slot),
    // )

    // single vnode
    const vnode = h('div')
    expect(h('div', {}, vnode)).toMatchObject(createVNode('div', {}, [vnode]))
    // text
    expect(h('div', {}, 'foo')).toMatchObject(createVNode('div', {}, 'foo'))
  })

  test('support variadic children', () => {
    // @ts-expect-error
    const vnode = h('div', null, h('span'), h('span'))
    expect(vnode.children).toMatchObject([
      {
        type: 'span',
      },
      {
        type: 'span',
      },
    ])
  })
})
