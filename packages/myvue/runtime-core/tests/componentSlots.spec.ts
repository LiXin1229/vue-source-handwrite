import { getCurrentInstance, h, nodeOps, render, Text } from '@myvue/runtime-dom'
import { describe, expect, test, vi } from 'vitest'

describe('component: slots', () => {
  function renderWithSlots(slots: any): any {
    let instance: any
    // const Comp = {
    //   render() {
    //     instance = getCurrentInstance()
    //     return h('div')
    //   },
    // }

    const Comp = {
      setup() {
        instance = getCurrentInstance()
        return () => {
          return h('div')
        }
      },
    }

    render(h(Comp, null, slots), nodeOps.createElement('div'))
    return instance
  }

  test.skip('initSlots: instance.slots should be set correctly', () => {
    const { slots } = renderWithSlots({ _: 1 })
    expect(slots).toMatchObject({ _: 1 })
  })

  test('initSlots: should normalize object slots (when value is function)', () => {
    let proxy: any
    const Comp = {
      setup() {
        proxy = getCurrentInstance()
        return () => {
          return h('div')
        }
      },
    }

    render(
      h(Comp, null, {
        header: () => 'header',
      }),
      nodeOps.createElement('div')
    )

    expect(proxy.slots.header()).toEqual([h(Text, 'header')])
  })
})
