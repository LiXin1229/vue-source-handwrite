import { ref } from '@myvue/reactivity'
import { h, nodeOps, render } from '@myvue/runtime-dom'
import { describe, expect, test, vi } from 'vitest'

describe('api: expose', () => {
  test('via setup context', () => {
    const Child = {
      render() {
        return null
      },
      setup(_: any, { expose }: any) {
        expose({
          foo: 1,
          bar: ref(2),
        })
        return {
          bar: ref(3),
          baz: ref(4),
        }
      },
    }

    const childRef = ref()
    const Parent = {
      setup() {
        return () => h(Child, { ref: childRef })
      },
    }
    const root = nodeOps.createElement('div')
    render(h(Parent), root)
    expect(childRef.value).toBeTruthy()
    expect(childRef.value.foo).toBe(1)
    expect(childRef.value.bar).toEqual(ref(2))
    expect(childRef.value.baz).toBeUndefined()
  })
})
