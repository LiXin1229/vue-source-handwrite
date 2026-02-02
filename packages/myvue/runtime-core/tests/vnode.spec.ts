import { createVNode, Text } from '@myvue/runtime-core'
import { ShapeFlags } from '@myvue/shared'
import { describe, expect, test, vi } from 'vitest'

describe('vnode', () => {
  test('create with just tag', () => {
    const vnode = createVNode('p')
    expect(vnode.type).toBe('p')
    expect(vnode.props).toBe(null)
  })

  test('create with tag and props', () => {
    const vnode = createVNode('p', {})
    expect(vnode.type).toBe('p')
    expect(vnode.props).toMatchObject({})
  })

  test('create with tag, props and children', () => {
    const vnode = createVNode('p', {}, ['foo'])
    expect(vnode.type).toBe('p')
    expect(vnode.props).toMatchObject({})
    expect(vnode.children).toMatchObject(['foo'])
  })

  test('create with 0 as props', () => {
    const vnode = createVNode('p', null)
    expect(vnode.type).toBe('p')
    expect(vnode.props).toBe(null)
  })

  test('string', () => {
    const vnode = createVNode('p', null, 'foo')
    expect(vnode.children).toBe('foo')
    expect(vnode.shapeFlag).toBe(ShapeFlags.ELEMENT | ShapeFlags.TEXT_CHILDREN)
  })

  describe('children normalization', () => {
    const nop = vi.fn

    test('null', () => {
      const vnode = createVNode('p', null, null)
      expect(vnode.children).toBe(null)
      expect(vnode.shapeFlag).toBe(ShapeFlags.ELEMENT)
    })

    test('array', () => {
      const vnode = createVNode('p', null, ['foo'])
      // console.log(vnode)
      expect(vnode.children).toMatchObject(['foo'])
      expect(vnode.shapeFlag).toBe(ShapeFlags.ELEMENT | ShapeFlags.ARRAY_CHILDREN)
    })

    test.skip('object', () => {
      const vnode = createVNode({}, null, { foo: 'foo' })
      expect(vnode.children).toMatchObject({ foo: 'foo' })
      expect(vnode.shapeFlag).toBe(ShapeFlags.STATEFUL_COMPONENT | ShapeFlags.SLOTS_CHILDREN)
    })

    test('function', () => {
      const vnode = createVNode('p', null, nop)
      expect(vnode.children).toMatchObject({ default: nop })
      expect(vnode.shapeFlag).toBe(ShapeFlags.ELEMENT | ShapeFlags.SLOTS_CHILDREN)
    })

    test('string', () => {
      const vnode = createVNode('p', null, 'foo')
      // console.log(vnode)
      expect(vnode.children).toBe('foo')
      expect(vnode.shapeFlag).toBe(ShapeFlags.ELEMENT | ShapeFlags.TEXT_CHILDREN)
    })

    test('text', () => {
      const vnode = createVNode(Text, null, 'foo')
      expect(vnode.children).toBe('foo')
      expect(vnode.shapeFlag).toBe(ShapeFlags.TEXT_CHILDREN)
    })

    test.skip('element with slots', () => {
      const children = [createVNode('span', null, 'hello')]
      const vnode = createVNode('div', null, {
        default: () => children,
      })

      expect(vnode.children).toBe(children)
      expect(vnode.shapeFlag).toBe(ShapeFlags.ELEMENT | ShapeFlags.ARRAY_CHILDREN)
    })
  })

  test.skip('create from an existing vnode', () => {
    const vnode1 = createVNode('p', { id: 'foo' })
    // @ts-ignore
    const vnode2 = createVNode(vnode1, { class: 'bar' }, 'baz')
    console.log(vnode2)
    expect(vnode2).toMatchObject({
      type: 'p',
      props: {
        id: 'foo',
        class: 'bar',
      },
      children: 'baz',
      shapeFlag: ShapeFlags.ELEMENT | ShapeFlags.TEXT_CHILDREN,
    })
  })
})
