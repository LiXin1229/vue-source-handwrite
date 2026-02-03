import { reactive, ref, watchEffect } from '@myvue/reactivity'
import { Fragment, h, nodeOps, render } from '@myvue/runtime-dom'
import { describe, expect, test, vi } from 'vitest'

describe('api: setup context', () => {
  test('should expose return values to template render context', () => {
    const root = nodeOps.createElement('div')
    const Comp: any = {
      setup() {
        return {
          // ref should auto-unwrap
          ref: ref('foo'),
          // object exposed as-is
          object: reactive({ msg: 'bar' }),
          // primitive value exposed as-is
          value: 'baz',
        }
      },
      render() {
        return h('div', `${this.ref} ${this.object.msg} ${this.value}`)
      },
    }
    render(h(Comp), root)
    expect(root.innerHTML).toBe('<div>foo bar baz</div>')
  })

  test('should support returning render function', () => {
    const root = nodeOps.createElement('div')
    const Comp = {
      setup() {
        return () => {
          return h('div', 'hello')
        }
      },
    }
    render(h(Comp), root)
    expect(root.innerHTML).toBe('<div>hello</div>')
  })

  test('props', async () => {
    const count = ref(0)
    let dummy

    const Parent = {
      render: () => h(Child, { count: count.value }),
    }

    const Child: any = {
      props: { count: Number },
      setup(props: any) {
        watchEffect(() => {
          dummy = props.count
        })
        return () => h('div', props.count)
      },
    }

    const root = nodeOps.createElement('div')
    render(h(Parent), root)
    expect(root.innerHTML).toMatch(`<div>0</div>`)
    expect(dummy).toBe(0)

    // props should be reactive
    count.value++
    await Promise.resolve()
    expect(root.innerHTML).toMatch(`<div>1</div>`)
    expect(dummy).toBe(1)
  })

  test.skip('context.attrs', async () => {
    const toggle = ref(true)

    const Parent = {
      render: () => h(Child, toggle.value ? { id: 'foo' } : { class: 'baz' }),
    }

    const Child = {
      // explicit empty props declaration
      // puts everything received in attrs
      // disable implicit fallthrough
      inheritAttrs: false,
      setup(props: any, { attrs }: any) {
        return () => {
          return h('div', attrs)
        }
      },
    }

    const root = nodeOps.createElement('div')
    render(h(Parent), root)
    expect(root.innerHTML).toMatch(`<div id="foo"></div>`)

    // should update even though it's not reactive
    toggle.value = false
    await Promise.resolve()
    expect(root.innerHTML).toMatch(`<div class="baz"></div>`)
  })

  test('context.slots', async () => {
    const id = ref('foo')

    const Parent = {
      render: () =>
        h(Child, null, {
          // foo: () => id.value,
          // bar: () => 'bar',
          foo: () => [h('div', id.value)],
          bar: () => h('div', 'bar'),
        }),
    }

    const Child = {
      setup(props: any, { slots }: any) {
        return () => h(Fragment, [...slots.foo(), ...slots.bar()])
      },
    }

    const root = nodeOps.createElement('div')
    render(h(Parent), root)
    expect(root.innerHTML).toMatch(`<div>foo</div><div>bar</div>`)

    // should update even though it's not reactive
    id.value = 'baz'
    await Promise.resolve()
    expect(root.innerHTML).toMatch(`<div>baz</div><div>bar</div>`)
  })

  test('context.emit', async () => {
    const count = ref(0)
    const spy = vi.fn()

    const Parent = {
      render: () =>
        h(Child, {
          count: count.value,
          onInc: (newVal: number) => {
            spy()
            count.value = newVal
          },
        }),
    }

    const Child: any = {
      props: {
        count: {
          type: Number,
          default: 1,
        },
      },
      setup(props: any, { emit }: any) {
        return () =>
          h(
            'div',
            {
              onClick: () => {
                emit('inc', props.count + 1)
              },
            },
            props.count
          )
      },
    }

    const root = nodeOps.createElement('div')
    render(h(Parent), root)
    expect(root.innerHTML).toMatch(`<div>0</div>`)

    // emit should trigger parent handler
    // triggerEvent(root.children[0] as Element, 'click')
    const div = root.querySelector('div')
    console.log(div)
    div?.click()
    expect(spy).toHaveBeenCalled()
    await Promise.resolve()
    expect(root.innerHTML).toMatch(`<div>1</div>`)
  })
})
