// import { ref, effect, reactive, toRef, toRefs, isRef, proxyRefs } from '../src'
import { ref } from '../src'
import { effect, reactive } from '@bedding/reactivity-demo-ii'
import { test, expect, describe, vi } from 'vitest'

describe('bedding/ref', () => {
  // ref 可以存储值
  test('should hold a value', () => {
    const a = ref(1)
    expect(a.value).toBe(1)
    a.value = 2
    expect(a.value).toBe(2)
  })

  // ref 是响应式的
  test('should be reactive', () => {
    const a = ref(1)
    let dummy
    const fn = vi.fn(() => {
      dummy = a.value
    })
    effect(fn)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(dummy).toBe(1)

    a.value = 2
    expect(fn).toHaveBeenCalledTimes(2)
    expect(dummy).toBe(2)

    // same value should not trigger
    a.value = 2
    expect(fn).toHaveBeenCalledTimes(2)
  })

  // ref 支持嵌套响应式对象
  test('should make nested properties reactive', () => {
    const a = ref({
      count: 1,
    })
    let dummy
    effect(() => {
      dummy = a.value.count
    })
    expect(dummy).toBe(1)
    a.value.count = 2
    expect(dummy).toBe(2)
  })

  // ref 支持无初始值
  test('should work without initial value', () => {
    const a = ref()
    let dummy
    effect(() => {
      dummy = a.value
    })
    expect(dummy).toBe(undefined)
    a.value = 2
    expect(dummy).toBe(2)
  })

  // test('should work like a normal property when nested in a reactive object', () => {
  //   const a = ref(1)
  //   const obj = reactive({
  //     a,
  //     b: {
  //       c: a,
  //     },
  //   })

  //   let dummy1: number
  //   let dummy2: number

  //   effect(() => {
  //     dummy1 = obj.a
  //     dummy2 = obj.b.c
  //   })

  //   const assertDummiesEqualTo = (val: number) =>
  //     [dummy1, dummy2].forEach((dummy) => expect(dummy).toBe(val))

  //   assertDummiesEqualTo(1)
  //   a.value++
  //   assertDummiesEqualTo(2)
  //   obj.a++
  //   assertDummiesEqualTo(3)
  //   obj.b.c++
  //   assertDummiesEqualTo(4)
  // })

  // test('toRef', () => {
  //   const a = reactive({
  //     x: 1,
  //   })
  //   const x = toRef(a, 'x')
  //   // expect(isRef(x)).toBe(true)
  //   expect(x.value).toBe(1)

  //   // source -> proxy
  //   a.x = 2
  //   expect(x.value).toBe(2)

  //   // proxy -> source
  //   x.value = 3
  //   expect(a.x).toBe(3)

  //   // reactivity
  //   let dummyX
  //   effect(() => {
  //     dummyX = x.value
  //   })
  //   expect(dummyX).toBe(x.value)

  //   // mutating source should trigger effect using the proxy refs
  //   a.x = 4
  //   expect(dummyX).toBe(4)

  //   // should keep ref
  //   const r = { x: ref(1) }
  //   expect(toRef(r, 'x')).toBe(r.x)
  // })

  // test('toRefs', () => {
  //   const a = reactive({
  //     x: 1,
  //     y: 2,
  //   })

  //   const { x, y } = toRefs(a)

  //   expect(isRef(x)).toBe(true)
  //   expect(isRef(y)).toBe(true)
  //   expect(x.value).toBe(1)
  //   expect(y.value).toBe(2)

  //   // source -> proxy
  //   a.x = 2
  //   a.y = 3
  //   expect(x.value).toBe(2)
  //   expect(y.value).toBe(3)

  //   // proxy -> source
  //   x.value = 3
  //   y.value = 4
  //   expect(a.x).toBe(3)
  //   expect(a.y).toBe(4)

  //   // reactivity
  //   let dummyX, dummyY
  //   effect(() => {
  //     dummyX = x.value
  //     dummyY = y.value
  //   })
  //   expect(dummyX).toBe(x.value)
  //   expect(dummyY).toBe(y.value)

  //   // mutating source should trigger effect using the proxy refs
  //   a.x = 4
  //   a.y = 5
  //   expect(dummyX).toBe(4)
  //   expect(dummyY).toBe(5)
  // })

  // test('proxyRefs', () => {
  //   const data = reactive({
  //     a: 'A',
  //     b: 'B',
  //   })
  //   const refs = {
  //     ...toRefs(data),
  //   }
  //   const proxy = proxyRefs(refs)
  //   expect(proxy.a).toBe('A')
  //   expect(proxy.b).toBe('B')
  // })
})
