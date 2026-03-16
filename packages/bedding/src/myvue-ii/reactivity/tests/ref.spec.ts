import { describe, test, expect, vi } from 'vitest'
import { effect, reactive, ref } from '../index'

describe('reactivity/ref', () => {
  test('ref 返回一个具有 .value 属性的对象', () => {
    const a = ref(1)
    expect(a.value).toBe(1)
    a.value = 2
    expect(a.value).toBe(2)
  })

  test('ref 可被 effect 收集为依赖并触发 effect', () => {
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
    // 赋相同值不触发更新
    a.value = 2
    expect(fn).toHaveBeenCalledTimes(2)
  })

  test('ref 包裹对象，属性保持深层响应式', () => {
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

  test('ref 可以没有初始值', () => {
    const a = ref<number>()
    let dummy
    effect(() => {
      dummy = a.value
    })
    expect(dummy).toBe(undefined)
    a.value = 2
    expect(dummy).toBe(2)
  })

  test('当 ref 作为 reactive 对象的属性时，两者的更改都能触发响应式', () => {
    const a = ref(1)
    const obj = reactive({
      a,
      b: {
        c: a,
      },
    })

    let dummy1: number
    let dummy2: number

    effect(() => {
      dummy1 = obj.a as unknown as number // 未实现完整类型推断，这里只能暂时这样处理
      dummy2 = obj.b.c as unknown as number
    })

    const assertDummiesEqualTo = (val: number) =>
      [dummy1, dummy2].forEach((dummy) => expect(dummy).toBe(val))

    assertDummiesEqualTo(1)
    a.value++
    assertDummiesEqualTo(2)
    ;(obj.a as unknown as number)++
    assertDummiesEqualTo(3)
    ;(obj.b.c as unknown as number)++
    assertDummiesEqualTo(4)
  })

  test('should unwrap nested ref in types', () => {
    const a = ref(0)
    const b = ref(a)

    expect(b.value).toBe(0)
    expect(typeof ((b.value as unknown as number) + 1)).toBe('number')
  })

  test('should unwrap nested values in types', () => {
    const a = {
      b: ref(0),
    }
    const c = ref(a)
    expect(typeof ((c.value.b as unknown as number) + 1)).toBe('number')
  })

  test('should trigger effect when array element is modified', () => {
    const arr = ref([1, 2, 3])
    let dummy: number[] = []
    effect(() => {
      dummy = arr.value.slice()
    })
    expect(dummy).toEqual([1, 2, 3])
    arr.value[0] = 4
    expect(dummy).toEqual([4, 2, 3])
  })

  test('should trigger effect when array element property is modified', () => {
    const arr = ref([
      {
        id: 1,
        name: 'test',
      },
    ])
    let dummy: { id: number; name: string }[] = []
    effect(() => {
      dummy = arr.value.slice()
    })
    expect(dummy).toEqual([{ id: 1, name: 'test' }])
    arr.value[0].name = 'updated'
    expect(dummy).toEqual([{ id: 1, name: 'updated' }])
  })

  // test('', () => {
  //   const num = ref(10)

  //   effect(() => {
  //     console.log(num.value)
  //   })

  //   num.value = 20 // 执行 effect
  //   num.value = 20 // 不执行 effect
  //   num.value = 20 // 不执行 effect
  // })
})
